import { HttpStatus, Injectable } from '@nestjs/common';
import type { MaintenanceTicket, Prisma } from '@prisma/client';
import type {
  CloseTicketRequest,
  CreateTicketRequest,
  ListTicketsQuery,
  PaginatedResponse,
  ReasonRequest,
  SubmitTicketReviewRequest,
  TicketCitation,
  TicketDto,
  UserRole
} from '@physiotwin/shared';
import { AppException } from '../../common/app-exception';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { assertCanTransitionTicket } from './ticket-fsm';

function toTicketDto(row: MaintenanceTicket): TicketDto {
  return {
    id: row.id,
    machineId: row.machineId,
    componentId: row.componentId,
    sourceAlertId: row.sourceAlertId,
    assignedToUserId: row.assignedToUserId,
    approvedByUserId: row.approvedByUserId,
    rootCauseKey: row.rootCauseKey,
    severity: row.severity,
    status: row.status,
    title: row.title,
    rootCauseAi: row.rootCauseAi,
    checklistMarkdown: row.checklistMarkdown,
    citationsJson: row.citationsJson as unknown as TicketCitation[],
    technicianFeedback: row.technicianFeedback,
    feedbackNotes: row.feedbackNotes,
    engineerNotes: row.engineerNotes,
    cancelReason: row.cancelReason,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    closedAt: row.closedAt !== null ? row.closedAt.toISOString() : null
  };
}

@Injectable()
export class TicketsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService
  ) {}

  public async list(
    query: ListTicketsQuery,
    actorId: string,
    role: UserRole
  ): Promise<PaginatedResponse<TicketDto>> {
    const where: Prisma.MaintenanceTicketWhereInput = {
      ...(query.status !== undefined ? { status: query.status } : {}),
      ...(query.severity !== undefined ? { severity: query.severity } : {}),
      ...(query.machineId !== undefined ? { machineId: query.machineId } : {}),
      ...(role === 'FIELD_TECHNICIAN'
        ? { OR: [{ assignedToUserId: actorId }, { status: 'OPEN' }] }
        : {})
    };
    const skip = (query.page - 1) * query.limit;
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.maintenanceTicket.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit
      }),
      this.prisma.maintenanceTicket.count({ where })
    ]);
    return { items: rows.map(toTicketDto), page: query.page, limit: query.limit, total };
  }

  public async getById(id: string, actorId: string, role: UserRole): Promise<TicketDto> {
    const ticket = await this.prisma.maintenanceTicket.findUnique({ where: { id } });
    if (ticket === null) {
      throw new AppException({
        code: 'TICKET_NOT_FOUND',
        message: 'Maintenance ticket not found.',
        httpStatus: HttpStatus.NOT_FOUND
      });
    }
    if (
      role === 'FIELD_TECHNICIAN' &&
      ticket.status !== 'OPEN' &&
      ticket.assignedToUserId !== actorId
    ) {
      throw new AppException({
        code: 'RBAC_FORBIDDEN',
        message: 'You do not have permission to view this ticket.',
        httpStatus: HttpStatus.FORBIDDEN
      });
    }
    return toTicketDto(ticket);
  }

  public async create(
    input: CreateTicketRequest,
    actorId: string,
    ipAddress: string | null
  ): Promise<TicketDto> {
    const created = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.maintenanceTicket.findFirst({
        where: {
          machineId: input.machineId,
          componentId: input.componentId ?? null,
          rootCauseKey: input.rootCauseKey,
          status: { in: ['OPEN', 'IN_PROGRESS'] }
        }
      });
      if (existing !== null) {
        return existing;
      }
      const ticket = await tx.maintenanceTicket.create({
        data: {
          machineId: input.machineId,
          componentId: input.componentId ?? null,
          severity: input.severity,
          title: input.title,
          rootCauseKey: input.rootCauseKey,
          status: 'OPEN',
          citationsJson: []
        }
      });
      await this.auditService.record(
        { actorUserId: actorId, action: 'TICKET_CREATED', entityType: 'ticket', entityId: ticket.id, ipAddress },
        tx
      );
      return ticket;
    });
    return toTicketDto(created);
  }

  public async claim(id: string, actorId: string, role: UserRole): Promise<TicketDto> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const ticket = await tx.maintenanceTicket.findUnique({ where: { id } });
      if (ticket === null) {
        throw new AppException({ code: 'TICKET_NOT_FOUND', message: 'Ticket not found.', httpStatus: HttpStatus.NOT_FOUND });
      }
      assertCanTransitionTicket({
        from: ticket.status,
        to: 'IN_PROGRESS',
        role,
        assignedToUserId: ticket.assignedToUserId,
        actorUserId: actorId
      });
      const res = await tx.maintenanceTicket.updateMany({
        where: { id, status: ticket.status },
        data: { status: 'IN_PROGRESS', assignedToUserId: actorId }
      });
      if (res.count === 0) {
        throw new AppException({ code: 'TICKET_INVALID_TRANSITION', message: 'Concurrent ticket update detected.', httpStatus: HttpStatus.CONFLICT });
      }
      return (await tx.maintenanceTicket.findUniqueOrThrow({ where: { id } }));
    });
    return toTicketDto(updated);
  }

  public async submitReview(
    id: string,
    input: SubmitTicketReviewRequest,
    actorId: string,
    role: UserRole
  ): Promise<TicketDto> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const ticket = await tx.maintenanceTicket.findUnique({ where: { id } });
      if (ticket === null) {
        throw new AppException({ code: 'TICKET_NOT_FOUND', message: 'Ticket not found.', httpStatus: HttpStatus.NOT_FOUND });
      }
      assertCanTransitionTicket({
        from: ticket.status,
        to: 'IN_REVIEW',
        role,
        assignedToUserId: ticket.assignedToUserId,
        actorUserId: actorId
      });
      const saved = await tx.maintenanceTicket.update({
        where: { id },
        data: {
          status: 'IN_REVIEW',
          technicianFeedback: input.technicianFeedback,
          feedbackNotes: input.feedbackNotes
        }
      });
      await this.auditService.record(
        { actorUserId: actorId, action: 'TICKET_SUBMITTED_FOR_REVIEW', entityType: 'ticket', entityId: id },
        tx
      );
      return saved;
    });
    return toTicketDto(updated);
  }

  public async close(
    id: string,
    input: CloseTicketRequest,
    actorId: string,
    role: UserRole
  ): Promise<TicketDto> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const ticket = await tx.maintenanceTicket.findUnique({ where: { id } });
      if (ticket === null) {
        throw new AppException({ code: 'TICKET_NOT_FOUND', message: 'Ticket not found.', httpStatus: HttpStatus.NOT_FOUND });
      }
      assertCanTransitionTicket({
        from: ticket.status,
        to: 'CLOSED',
        role,
        assignedToUserId: ticket.assignedToUserId,
        actorUserId: actorId
      });
      const saved = await tx.maintenanceTicket.update({
        where: { id },
        data: {
          status: 'CLOSED',
          approvedByUserId: actorId,
          engineerNotes: input.engineerNotes ?? null,
          closedAt: new Date()
        }
      });
      await this.auditService.record(
        { actorUserId: actorId, action: 'TICKET_CLOSED', entityType: 'ticket', entityId: id },
        tx
      );
      return saved;
    });
    return toTicketDto(updated);
  }

  public async rejectReview(
    id: string,
    input: ReasonRequest,
    actorId: string,
    role: UserRole
  ): Promise<TicketDto> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const ticket = await tx.maintenanceTicket.findUnique({ where: { id } });
      if (ticket === null) {
        throw new AppException({ code: 'TICKET_NOT_FOUND', message: 'Ticket not found.', httpStatus: HttpStatus.NOT_FOUND });
      }
      assertCanTransitionTicket({ from: ticket.status, to: 'IN_PROGRESS', role, assignedToUserId: ticket.assignedToUserId, actorUserId: actorId });
      return tx.maintenanceTicket.update({
        where: { id },
        data: { status: 'IN_PROGRESS', engineerNotes: input.reason }
      });
    });
    return toTicketDto(updated);
  }

  public async cancel(
    id: string,
    input: ReasonRequest,
    actorId: string,
    role: UserRole
  ): Promise<TicketDto> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const ticket = await tx.maintenanceTicket.findUnique({ where: { id } });
      if (ticket === null) {
        throw new AppException({ code: 'TICKET_NOT_FOUND', message: 'Ticket not found.', httpStatus: HttpStatus.NOT_FOUND });
      }
      assertCanTransitionTicket({ from: ticket.status, to: 'CANCELLED', role, assignedToUserId: ticket.assignedToUserId, actorUserId: actorId });
      return tx.maintenanceTicket.update({
        where: { id },
        data: { status: 'CANCELLED', cancelReason: input.reason }
      });
    });
    return toTicketDto(updated);
  }

  public async exportFeedbackJsonl(): Promise<string> {
    const rows = await this.prisma.maintenanceTicket.findMany({
      where: { status: 'CLOSED', technicianFeedback: { not: null } },
      orderBy: { closedAt: 'desc' },
      take: 5000
    });
    return rows
      .map((r) =>
        JSON.stringify({
          ticketId: r.id,
          machineId: r.machineId,
          rootCauseKey: r.rootCauseKey,
          technicianFeedback: r.technicianFeedback,
          feedbackNotes: r.feedbackNotes,
          closedAt: r.closedAt?.toISOString() ?? null
        })
      )
      .join('\n');
  }
}

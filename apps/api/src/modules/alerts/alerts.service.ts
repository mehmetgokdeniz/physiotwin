import { HttpStatus, Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { AlertDto, ListAlertsQuery, PaginatedResponse } from '@physiotwin/shared';
import { AppException } from '../../common/app-exception';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AlertsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService
  ) {}

  public async list(query: ListAlertsQuery): Promise<PaginatedResponse<AlertDto>> {
    const where: Prisma.AlertWhereInput = {
      ...(query.machineId !== undefined ? { machineId: query.machineId } : {}),
      ...(query.severity !== undefined ? { severity: query.severity } : {}),
      ...(query.acknowledged === 'true'
        ? { acknowledgedAt: { not: null } }
        : query.acknowledged === 'false'
          ? { acknowledgedAt: null }
          : {})
    };
    const skip = (query.page - 1) * query.limit;
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.alert.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: query.limit }),
      this.prisma.alert.count({ where })
    ]);
    return {
      items: rows.map((r) => ({
        id: r.id,
        machineId: r.machineId,
        componentId: r.componentId,
        predictionId: r.predictionId,
        severity: r.severity,
        alertType: r.alertType,
        rootCauseKey: r.rootCauseKey,
        message: r.message,
        acknowledgedAt: r.acknowledgedAt !== null ? r.acknowledgedAt.toISOString() : null,
        acknowledgedByUserId: r.acknowledgedByUserId,
        createdAt: r.createdAt.toISOString()
      })),
      page: query.page,
      limit: query.limit,
      total
    };
  }

  public async acknowledge(
    id: string,
    actorUserId: string,
    ipAddress: string | null
  ): Promise<AlertDto> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const alert = await tx.alert.findUnique({ where: { id } });
      if (alert === null) {
        throw new AppException({
          code: 'RESOURCE_NOT_FOUND',
          message: 'Alert not found.',
          httpStatus: HttpStatus.NOT_FOUND
        });
      }
      if (alert.acknowledgedAt !== null) {
        throw new AppException({
          code: 'ALERT_ALREADY_ACKNOWLEDGED',
          message: 'This alert has already been acknowledged.',
          httpStatus: HttpStatus.CONFLICT
        });
      }
      const saved = await tx.alert.update({
        where: { id },
        data: { acknowledgedAt: new Date(), acknowledgedByUserId: actorUserId }
      });
      await this.auditService.record(
        { actorUserId, action: 'ALERT_ACKNOWLEDGED', entityType: 'alert', entityId: id, ipAddress },
        tx
      );
      return saved;
    });

    return {
      id: updated.id,
      machineId: updated.machineId,
      componentId: updated.componentId,
      predictionId: updated.predictionId,
      severity: updated.severity,
      alertType: updated.alertType,
      rootCauseKey: updated.rootCauseKey,
      message: updated.message,
      acknowledgedAt: updated.acknowledgedAt !== null ? updated.acknowledgedAt.toISOString() : null,
      acknowledgedByUserId: updated.acknowledgedByUserId,
      createdAt: updated.createdAt.toISOString()
    };
  }
}

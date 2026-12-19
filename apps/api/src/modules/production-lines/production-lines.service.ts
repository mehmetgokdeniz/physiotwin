import { HttpStatus, Injectable } from '@nestjs/common';
import type {
  CreateProductionLineRequest,
  PaginatedResponse,
  PaginationQuery,
  ProductionLineDto
} from '@physiotwin/shared';
import { AppException } from '../../common/app-exception';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProductionLinesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService
  ) {}

  public async list(query: PaginationQuery): Promise<PaginatedResponse<ProductionLineDto>> {
    const skip = (query.page - 1) * query.limit;
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.productionLine.findMany({
        orderBy: { code: 'asc' },
        skip,
        take: query.limit,
        include: { _count: { select: { machines: { where: { isArchived: false } } } } }
      }),
      this.prisma.productionLine.count()
    ]);

    return {
      items: rows.map((r) => ({
        id: r.id,
        code: r.code,
        name: r.name,
        description: r.description,
        machineCount: r._count.machines,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString()
      })),
      page: query.page,
      limit: query.limit,
      total
    };
  }

  public async create(
    input: CreateProductionLineRequest,
    actorUserId: string,
    ipAddress: string | null
  ): Promise<ProductionLineDto> {
    const existing = await this.prisma.productionLine.findUnique({ where: { code: input.code } });
    if (existing !== null) {
      throw new AppException({
        code: 'CONFLICT_DUPLICATE',
        message: 'A production line with the same code already exists.',
        httpStatus: HttpStatus.CONFLICT
      });
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const line = await tx.productionLine.create({
        data: {
          code: input.code,
          name: input.name,
          description: input.description ?? null
        }
      });
      await this.auditService.record(
        {
          actorUserId,
          action: 'PRODUCTION_LINE_CREATED',
          entityType: 'production_line',
          entityId: line.id,
          metadata: { code: line.code },
          ipAddress
        },
        tx
      );
      return line;
    });

    return {
      id: created.id,
      code: created.code,
      name: created.name,
      description: created.description,
      machineCount: 0,
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString()
    };
  }

  public async delete(id: string, actorUserId: string, ipAddress: string | null): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const line = await tx.productionLine.findUnique({
        where: { id },
        include: { _count: { select: { machines: true } } }
      });
      if (line === null) {
        throw new AppException({
          code: 'RESOURCE_NOT_FOUND',
          message: 'Production line not found.',
          httpStatus: HttpStatus.NOT_FOUND
        });
      }
      if (line._count.machines > 0) {
        throw new AppException({
          code: 'PRODUCTION_LINE_HAS_MACHINES',
          message: 'Cannot delete a production line that still contains assigned machines.',
          httpStatus: HttpStatus.CONFLICT
        });
      }
      await tx.productionLine.delete({ where: { id } });
      await this.auditService.record(
        {
          actorUserId,
          action: 'PRODUCTION_LINE_DELETED',
          entityType: 'production_line',
          entityId: id,
          metadata: { code: line.code },
          ipAddress
        },
        tx
      );
    });
  }
}

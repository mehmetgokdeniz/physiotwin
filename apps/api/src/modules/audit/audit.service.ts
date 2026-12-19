import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type {
  AuditLogDto,
  ListAuditLogsQuery,
  PaginatedResponse
} from '@physiotwin/shared';
import { PrismaService } from '../prisma/prisma.service';

export interface RecordAuditParams {
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string | null;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  public async record(
    params: RecordAuditParams,
    tx?: Prisma.TransactionClient
  ): Promise<void> {
    const db = tx ?? this.prisma;
    await db.auditLog.create({
      data: {
        actorUserId: params.actorUserId,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        metadataJson: params.metadata ?? {},
        ipAddress: params.ipAddress ?? null
      }
    });
  }

  public async list(query: ListAuditLogsQuery): Promise<PaginatedResponse<AuditLogDto>> {
    const where: Prisma.AuditLogWhereInput = {
      ...(query.actorId !== undefined ? { actorUserId: query.actorId } : {}),
      ...(query.action !== undefined ? { action: query.action } : {}),
      ...(query.from !== undefined || query.to !== undefined
        ? {
            createdAt: {
              ...(query.from !== undefined ? { gte: new Date(query.from) } : {}),
              ...(query.to !== undefined ? { lte: new Date(query.to) } : {})
            }
          }
        : {})
    };

    const skip = (query.page - 1) * query.limit;
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit
      }),
      this.prisma.auditLog.count({ where })
    ]);

    return {
      items: rows.map((row) => ({
        id: row.id,
        actorUserId: row.actorUserId,
        action: row.action,
        entityType: row.entityType,
        entityId: row.entityId,
        metadataJson:
          row.metadataJson !== null &&
          typeof row.metadataJson === 'object' &&
          !Array.isArray(row.metadataJson)
            ? (row.metadataJson as Record<string, unknown>)
            : {},
        ipAddress: row.ipAddress,
        createdAt: row.createdAt.toISOString()
      })),
      page: query.page,
      limit: query.limit,
      total
    };
  }
}

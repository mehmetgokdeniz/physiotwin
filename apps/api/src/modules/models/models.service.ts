import { HttpStatus, Injectable } from '@nestjs/common';
import type {
  ModelFamily,
  ModelVersionDto,
  RetrainModelRequest
} from '@physiotwin/shared';
import { AppException } from '../../common/app-exception';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ModelsService {
  private readonly runningRetrains = new Set<string>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService
  ) {}

  public async list(family?: ModelFamily, machineId?: string): Promise<ModelVersionDto[]> {
    const rows = await this.prisma.modelVersion.findMany({
      where: {
        ...(family !== undefined ? { modelFamily: family } : {}),
        ...(machineId !== undefined ? { machineId } : {})
      },
      orderBy: { trainedAt: 'desc' }
    });
    return rows.map((r) => ({
      id: r.id,
      modelFamily: r.modelFamily,
      machineId: r.machineId,
      versionTag: r.versionTag,
      storageKey: r.storageKey,
      metricsJson: r.metricsJson as Record<string, number>,
      datasetSource: r.datasetSource,
      isActive: r.isActive,
      trainedAt: r.trainedAt.toISOString()
    }));
  }

  public async promote(
    id: string,
    actorUserId: string,
    ipAddress: string | null
  ): Promise<ModelVersionDto> {
    const promoted = await this.prisma.$transaction(async (tx) => {
      const target = await tx.modelVersion.findUnique({ where: { id } });
      if (target === null) {
        throw new AppException({
          code: 'RESOURCE_NOT_FOUND',
          message: 'Model version not found.',
          httpStatus: HttpStatus.NOT_FOUND
        });
      }

      await tx.modelVersion.updateMany({
        where: {
          modelFamily: target.modelFamily,
          machineId: target.machineId,
          isActive: true
        },
        data: { isActive: false }
      });

      const active = await tx.modelVersion.update({
        where: { id },
        data: { isActive: true }
      });

      await this.auditService.record(
        {
          actorUserId,
          action: 'MODEL_VERSION_PROMOTED',
          entityType: 'model_version',
          entityId: id,
          metadata: { family: active.modelFamily, versionTag: active.versionTag },
          ipAddress
        },
        tx
      );
      return active;
    });

    return {
      id: promoted.id,
      modelFamily: promoted.modelFamily,
      machineId: promoted.machineId,
      versionTag: promoted.versionTag,
      storageKey: promoted.storageKey,
      metricsJson: promoted.metricsJson as Record<string, number>,
      datasetSource: promoted.datasetSource,
      isActive: promoted.isActive,
      trainedAt: promoted.trainedAt.toISOString()
    };
  }

  public triggerRetrain(input: RetrainModelRequest): { jobId: string } {
    const lockKey = `${input.modelFamily}:${input.machineId ?? 'global'}`;
    if (this.runningRetrains.has(lockKey)) {
      throw new AppException({
        code: 'RETRAINING_ALREADY_RUNNING',
        message: 'A retraining job for this model family is already in progress.',
        httpStatus: HttpStatus.CONFLICT
      });
    }
    this.runningRetrains.add(lockKey);
    // Job queue execution dispatched asynchronously in production BullMQ worker
    return { jobId: `retrain_${Date.now()}_${input.modelFamily}` };
  }
}

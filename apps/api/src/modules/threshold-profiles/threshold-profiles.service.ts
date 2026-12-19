import { Injectable } from '@nestjs/common';
import type {
  MachineModelType,
  ThresholdProfileDto,
  UpsertThresholdProfileRequest
} from '@physiotwin/shared';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ThresholdProfilesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService
  ) {}

  public async list(modelType?: MachineModelType): Promise<ThresholdProfileDto[]> {
    const rows = await this.prisma.thresholdProfile.findMany({
      ...(modelType !== undefined ? { where: { modelType } } : {}),
      orderBy: { modelType: 'asc' }
    });
    return rows.map((r) => ({
      id: r.id,
      modelType: r.modelType,
      warningRul: r.warningRul,
      criticalRul: r.criticalRul,
      warningTempC: r.warningTempC,
      criticalTempC: r.criticalTempC,
      warningVibRmsG: r.warningVibRmsG,
      criticalVibRmsG: r.criticalVibRmsG,
      warningVisualScore: r.warningVisualScore,
      criticalVisualScore: r.criticalVisualScore,
      updatedAt: r.updatedAt.toISOString()
    }));
  }

  public async upsert(
    modelType: MachineModelType,
    input: UpsertThresholdProfileRequest,
    actorUserId: string,
    ipAddress: string | null
  ): Promise<ThresholdProfileDto> {
    const row = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.thresholdProfile.upsert({
        where: { modelType },
        update: input,
        create: { modelType, ...input }
      });
      await this.auditService.record(
        {
          actorUserId,
          action: 'THRESHOLD_PROFILE_UPDATED',
          entityType: 'threshold_profile',
          entityId: saved.id,
          metadata: { modelType },
          ipAddress
        },
        tx
      );
      return saved;
    });

    return {
      id: row.id,
      modelType: row.modelType,
      warningRul: row.warningRul,
      criticalRul: row.criticalRul,
      warningTempC: row.warningTempC,
      criticalTempC: row.criticalTempC,
      warningVibRmsG: row.warningVibRmsG,
      criticalVibRmsG: row.criticalVibRmsG,
      warningVisualScore: row.warningVisualScore,
      criticalVisualScore: row.criticalVisualScore,
      updatedAt: row.updatedAt.toISOString()
    };
  }
}

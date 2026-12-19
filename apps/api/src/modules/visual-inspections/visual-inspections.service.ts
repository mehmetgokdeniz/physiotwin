import { HttpStatus, Injectable } from '@nestjs/common';
import type {
  ListVisualInspectionsQuery,
  PaginatedResponse,
  PatchCoreInferenceResponse,
  VisualInspectionDto
} from '@physiotwin/shared';
import { AppException } from '../../common/app-exception';
import { AppConfigService } from '../../config/app-config.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class VisualInspectionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfigService,
    private readonly storage: StorageService
  ) {}

  private async callPatchCore(
    imageBytes: Buffer,
    warningThreshold: number
  ): Promise<PatchCoreInferenceResponse> {
    try {
      const res = await fetch(`${this.config.env.AI_ENGINE_URL}/internal/v1/visual/patchcore`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Internal-Service-Key': this.config.env.INTERNAL_SERVICE_KEY
        },
        body: JSON.stringify({
          image_base64: imageBytes.toString('base64'),
          anomaly_threshold: warningThreshold
        })
      });
      if (!res.ok) {
        throw new Error(`PatchCore status ${res.status}`);
      }
      return (await res.json()) as PatchCoreInferenceResponse;
    } catch {
      throw new AppException({
        code: 'VISUAL_INSPECTION_FAILED',
        message: 'Visual anomaly inference failed on the supplied frame.',
        httpStatus: HttpStatus.BAD_GATEWAY
      });
    }
  }

  public async inspect(
    machineId: string,
    buffer: Buffer,
    componentId?: string | null
  ): Promise<VisualInspectionDto> {
    const machine = await this.prisma.machine.findUnique({ where: { id: machineId } });
    if (machine === null) {
      throw new AppException({
        code: 'MACHINE_NOT_FOUND',
        message: 'Machine not found.',
        httpStatus: HttpStatus.NOT_FOUND
      });
    }

    const bucket = this.config.env.MINIO_BUCKET_HEATMAPS;
    const uploadedSrc = await this.storage.uploadValidated({
      bucket,
      prefix: `machines/${machineId}/raw`,
      buffer,
      kind: 'image'
    });

    const profile = await this.prisma.thresholdProfile.findUnique({
      where: { modelType: machine.modelType }
    });
    const warningScore = profile?.warningVisualScore ?? 0.5;
    const criticalScore = profile?.criticalVisualScore ?? 0.75;

    const ai = await this.callPatchCore(buffer, warningScore);
    const maskBuffer = Buffer.from(ai.heatmap_png_base64, 'base64');
    const uploadedMask = await this.storage.uploadValidated({
      bucket,
      prefix: `machines/${machineId}/masks`,
      buffer: maskBuffer,
      kind: 'image'
    });

    const now = new Date();
    const record = await this.prisma.$transaction(async (tx) => {
      const inspection = await tx.visualInspection.create({
        data: {
          machineId,
          componentId: componentId ?? null,
          sourceImageKey: uploadedSrc.storageKey,
          heatmapMaskKey: uploadedMask.storageKey,
          visualAnomalyScore: ai.visual_anomaly_score,
          isAnomaly: ai.is_anomaly,
          capturedAt: now
        }
      });

      if (ai.is_anomaly) {
        const severity = ai.visual_anomaly_score >= criticalScore ? 'CRITICAL' : 'WARNING';
        await tx.alert.create({
          data: {
            machineId,
            componentId: componentId ?? null,
            visualInspectionId: inspection.id,
            severity,
            alertType: 'VISUAL_ANOMALY',
            rootCauseKey: 'patchcore_surface_defect',
            message: `PatchCore detected visual surface anomaly (score ${ai.visual_anomaly_score.toFixed(2)}).`
          }
        });
      }
      return inspection;
    });

    const signed = await this.storage.getSignedReadUrl(bucket, uploadedMask.storageKey);
    return {
      id: record.id,
      machineId: record.machineId,
      componentId: record.componentId,
      modelVersionId: record.modelVersionId,
      sourceImageKey: record.sourceImageKey,
      heatmapMaskKey: record.heatmapMaskKey,
      heatmapUrl: signed.url,
      heatmapUrlExpiresInSeconds: signed.expiresInSeconds,
      visualAnomalyScore: record.visualAnomalyScore,
      isAnomaly: record.isAnomaly,
      capturedAt: record.capturedAt.toISOString(),
      createdAt: record.createdAt.toISOString()
    };
  }

  public async list(
    machineId: string,
    query: ListVisualInspectionsQuery
  ): Promise<PaginatedResponse<VisualInspectionDto>> {
    const skip = (query.page - 1) * query.limit;
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.visualInspection.findMany({
        where: { machineId },
        orderBy: { capturedAt: 'desc' },
        skip,
        take: query.limit
      }),
      this.prisma.visualInspection.count({ where: { machineId } })
    ]);

    const bucket = this.config.env.MINIO_BUCKET_HEATMAPS;
    const items: VisualInspectionDto[] = [];
    for (const r of rows) {
      const signed =
        r.heatmapMaskKey !== null
          ? await this.storage.getSignedReadUrl(bucket, r.heatmapMaskKey)
          : null;
      items.push({
        id: r.id,
        machineId: r.machineId,
        componentId: r.componentId,
        modelVersionId: r.modelVersionId,
        sourceImageKey: r.sourceImageKey,
        heatmapMaskKey: r.heatmapMaskKey,
        heatmapUrl: signed?.url ?? null,
        heatmapUrlExpiresInSeconds: signed?.expiresInSeconds ?? null,
        visualAnomalyScore: r.visualAnomalyScore,
        isAnomaly: r.isAnomaly,
        capturedAt: r.capturedAt.toISOString(),
        createdAt: r.createdAt.toISOString()
      });
    }
    return { items, page: query.page, limit: query.limit, total };
  }
}

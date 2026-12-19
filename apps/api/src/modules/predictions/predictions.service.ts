import { HttpStatus, Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  PhysicalParamsSchema,
  type CostOptimizationDto,
  type CostPoint,
  type CurrencyCode,
  type DriftClassification,
  type PredictionDto,
  type ShapDriver,
  type UserRole
} from '@physiotwin/shared';
import { AppException } from '../../common/app-exception';
import { AppConfigService } from '../../config/app-config.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { classifyPredictionStatus } from './prediction-classifier';

interface AiHybridResponse {
  predicted_rul: number;
  confidence_low: number;
  confidence_high: number;
  physics_residual: number;
  drift_flag: DriftClassification;
  drifted_channel: string | null;
  risk_score: number;
  optimal_day_offset: number;
  optimal_total_cost_cents: string;
  cost_curve: CostPoint[];
  component_risk_json: Record<string, number>;
  tft_attention_json: Record<string, number>;
  shap_json: ShapDriver[];
}

function mapPredictionDto(
  row: {
    id: string;
    machineId: string;
    modelVersionId: string | null;
    time: Date;
    predictedRul: number;
    confidenceLow: number;
    confidenceHigh: number;
    physicsResidual: number;
    driftFlag: DriftClassification;
    driftedChannel: string | null;
    riskScore: number;
    expectedFailureCostCents: bigint | null;
    optimalTotalCostCents: bigint | null;
    recommendedMaintenanceAt: Date | null;
    componentRiskJson: Prisma.JsonValue;
    tftAttentionJson: Prisma.JsonValue;
    shapJson: Prisma.JsonValue;
    createdAt: Date;
  },
  role: UserRole
): PredictionDto {
  const canViewCosts = role === 'MAINTENANCE_ENGINEER' || role === 'SYSTEM_ADMIN';
  const dto: PredictionDto = {
    id: row.id,
    machineId: row.machineId,
    modelVersionId: row.modelVersionId,
    time: row.time.toISOString(),
    predictedRul: row.predictedRul,
    confidenceLow: row.confidenceLow,
    confidenceHigh: row.confidenceHigh,
    physicsResidual: row.physicsResidual,
    driftFlag: row.driftFlag,
    driftedChannel: row.driftedChannel,
    riskScore: row.riskScore,
    componentRiskJson: row.componentRiskJson as Record<string, number>,
    tftAttentionJson: row.tftAttentionJson as Record<string, number>,
    shapJson: row.shapJson as unknown as ShapDriver[],
    createdAt: row.createdAt.toISOString()
  };
  if (canViewCosts) {
    dto.expectedFailureCostCents =
      row.expectedFailureCostCents !== null ? row.expectedFailureCostCents.toString() : null;
    dto.optimalTotalCostCents =
      row.optimalTotalCostCents !== null ? row.optimalTotalCostCents.toString() : null;
    dto.recommendedMaintenanceAt =
      row.recommendedMaintenanceAt !== null ? row.recommendedMaintenanceAt.toISOString() : null;
  }
  return dto;
}

@Injectable()
export class PredictionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfigService,
    private readonly realtime: RealtimeGateway
  ) {}

  private async invokeAiEngine(payload: Record<string, unknown>): Promise<AiHybridResponse> {
    try {
      const res = await fetch(`${this.config.env.AI_ENGINE_URL}/internal/v1/predict/hybrid`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Internal-Service-Key': this.config.env.INTERNAL_SERVICE_KEY
        },
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        throw new Error(`AI engine status ${res.status}`);
      }
      return (await res.json()) as AiHybridResponse;
    } catch {
      throw new AppException({
        code: 'AI_ENGINE_UNAVAILABLE',
        message: 'AI inference service is temporarily unavailable.',
        httpStatus: HttpStatus.SERVICE_UNAVAILABLE
      });
    }
  }

  public async list(machineId: string, role: UserRole, limit: number = 100): Promise<PredictionDto[]> {
    const rows = await this.prisma.prediction.findMany({
      where: { machineId },
      orderBy: { time: 'desc' },
      take: Math.min(200, Math.max(1, limit))
    });
    return rows.map((r) => mapPredictionDto(r, role));
  }

  public async runForMachine(machineId: string, role: UserRole): Promise<{
    prediction: PredictionDto;
    costCurve: CostOptimizationDto;
  }> {
    const machine = await this.prisma.machine.findUnique({
      where: { id: machineId },
      include: { components: true }
    });
    if (machine === null) {
      throw new AppException({
        code: 'MACHINE_NOT_FOUND',
        message: 'Machine not found.',
        httpStatus: HttpStatus.NOT_FOUND
      });
    }

    const readings = await this.prisma.sensorReading.findMany({
      where: { machineId },
      orderBy: { time: 'asc' },
      take: 120
    });
    if (readings.length < 10) {
      throw new AppException({
        code: 'AI_INSUFFICIENT_WINDOW',
        message: 'Not enough telemetry history to compute a reliable prediction.',
        httpStatus: HttpStatus.UNPROCESSABLE_ENTITY
      });
    }

    const mid = Math.max(5, Math.floor(readings.length / 2));
    const baseSlice = readings.slice(0, mid);
    const recentSlice = readings.slice(mid);
    const phys = PhysicalParamsSchema.parse(machine.physicalParamsJson);

    const ai = await this.invokeAiEngine({
      temp_series: recentSlice.map((r) => r.tempC),
      vib_rms_series: recentSlice.map((r) => r.vibRmsG),
      current_series: recentSlice.map((r) => r.currentA),
      baseline_temp: baseSlice.map((r) => r.tempC),
      baseline_vib: baseSlice.map((r) => r.vibRmsG),
      baseline_current: baseSlice.map((r) => r.currentA),
      thermal_capacity_j_per_k: phys.thermalCapacityJPerK,
      heat_transfer_ha_w_per_k: phys.heatTransferHaWPerK,
      ambient_temp_c: phys.ambientTempC,
      spare_part_cost_cents: Number(machine.sparePartCostCents),
      planned_labor_cost_cents: Number(machine.plannedLaborCostCents),
      downtime_cost_cents_per_hr: Number(machine.downtimeCostCents),
      estimated_repair_hours: machine.estimatedRepairHours,
      rated_life_units: machine.ratedLifeUnits,
      mesh_nodes: machine.components.map((c) => c.meshNodeName)
    });

    const profile = await this.prisma.thresholdProfile.findUnique({
      where: { modelType: machine.modelType }
    });
    const classification = classifyPredictionStatus({
      predictedRul: ai.predicted_rul,
      riskScore: ai.risk_score,
      driftFlag: ai.drift_flag,
      driftedChannel: ai.drifted_channel,
      warningRul: profile?.warningRul ?? 40,
      criticalRul: profile?.criticalRul ?? 15
    });

    const recommendedAt = new Date(Date.now() + ai.optimal_day_offset * 24 * 60 * 60 * 1000);
    const saved = await this.prisma.$transaction(async (tx) => {
      const pred = await tx.prediction.create({
        data: {
          machineId,
          time: new Date(),
          predictedRul: Math.max(0, ai.predicted_rul),
          confidenceLow: Math.max(0, ai.confidence_low),
          confidenceHigh: Math.max(0, ai.confidence_high),
          physicsResidual: Math.max(0, ai.physics_residual),
          driftFlag: ai.drift_flag,
          driftedChannel: ai.drifted_channel,
          riskScore: ai.risk_score,
          expectedFailureCostCents: machine.downtimeCostCents * BigInt(Math.ceil(machine.estimatedRepairHours)),
          optimalTotalCostCents: BigInt(ai.optimal_total_cost_cents),
          recommendedMaintenanceAt: recommendedAt,
          componentRiskJson: ai.component_risk_json,
          tftAttentionJson: ai.tft_attention_json,
          shapJson: ai.shap_json as unknown as Prisma.InputJsonValue
        }
      });

      await tx.machine.update({
        where: { id: machineId },
        data: { status: classification.machineStatus }
      });

      if (
        classification.alertSeverity !== null &&
        classification.alertType !== null &&
        classification.rootCauseKey !== null &&
        classification.message !== null
      ) {
        await tx.alert.create({
          data: {
            machineId,
            predictionId: pred.id,
            severity: classification.alertSeverity,
            alertType: classification.alertType,
            rootCauseKey: classification.rootCauseKey,
            message: classification.message
          }
        });
      }
      return pred;
    });

    this.realtime.emitMachineStatus(machineId, classification.machineStatus);
    const dto = mapPredictionDto(saved, role);
    return {
      prediction: dto,
      costCurve: {
        machineId,
        displayCurrency: 'USD' as CurrencyCode,
        optimalDayOffset: ai.optimal_day_offset,
        recommendedMaintenanceAt: recommendedAt.toISOString(),
        optimalTotalCostCents: ai.optimal_total_cost_cents,
        points: ai.cost_curve
      }
    };
  }
}

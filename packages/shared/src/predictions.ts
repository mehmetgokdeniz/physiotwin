import { z } from 'zod';
import {
  AlertSeveritySchema,
  CurrencyCodeSchema,
  DriftClassificationSchema,
  ModelFamilySchema
} from './enums.js';
import { PaginationQuerySchema } from './auth.js';

export const ShapDriverSchema = z.object({
  feature: z.string().min(1),
  label: z.string().min(1),
  value: z.number().finite(),
  contribution: z.number().finite()
});
export type ShapDriver = z.infer<typeof ShapDriverSchema>;

export const CostPointSchema = z.object({
  dayOffset: z.number().int().min(0),
  failureProbability: z.number().min(0).max(1),
  survivalProbability: z.number().min(0).max(1),
  expectedCostCents: z.string().regex(/^\d+$/)
});
export type CostPoint = z.infer<typeof CostPointSchema>;

export interface PredictionDto {
  id: string;
  machineId: string;
  modelVersionId: string | null;
  time: string;
  predictedRul: number;
  confidenceLow: number;
  confidenceHigh: number;
  physicsResidual: number;
  driftFlag: z.infer<typeof DriftClassificationSchema>;
  driftedChannel: string | null;
  riskScore: number;
  expectedFailureCostCents?: string | null;
  optimalTotalCostCents?: string | null;
  recommendedMaintenanceAt?: string | null;
  componentRiskJson: Record<string, number>;
  tftAttentionJson: Record<string, number>;
  shapJson: ShapDriver[];
  createdAt: string;
}

export interface CostOptimizationDto {
  machineId: string;
  displayCurrency: z.infer<typeof CurrencyCodeSchema>;
  optimalDayOffset: number;
  recommendedMaintenanceAt: string;
  optimalTotalCostCents: string;
  points: CostPoint[];
}

export const ListAlertsQuerySchema = PaginationQuerySchema.extend({
  machineId: z.string().uuid().optional(),
  severity: AlertSeveritySchema.optional(),
  acknowledged: z.enum(['true', 'false']).optional()
});
export type ListAlertsQuery = z.infer<typeof ListAlertsQuerySchema>;

export const AcknowledgeAlertSchema = z.object({
  note: z.string().trim().max(500).optional()
});
export type AcknowledgeAlertRequest = z.infer<typeof AcknowledgeAlertSchema>;

export interface AlertDto {
  id: string;
  machineId: string;
  componentId: string | null;
  predictionId: string | null;
  severity: z.infer<typeof AlertSeveritySchema>;
  alertType: string;
  rootCauseKey: string;
  message: string;
  acknowledgedAt: string | null;
  acknowledgedByUserId: string | null;
  createdAt: string;
}

export const RetrainModelSchema = z.object({
  modelFamily: ModelFamilySchema,
  machineId: z.string().uuid().nullable().optional(),
  datasetSource: z.string().trim().min(2).max(120)
});
export type RetrainModelRequest = z.infer<typeof RetrainModelSchema>;

export interface ModelVersionDto {
  id: string;
  modelFamily: z.infer<typeof ModelFamilySchema>;
  machineId: string | null;
  versionTag: string;
  storageKey: string;
  metricsJson: Record<string, number>;
  datasetSource: string;
  isActive: boolean;
  trainedAt: string;
}

export const TriggerPredictSchema = z.object({
  triggerReason: z.string().trim().max(120).optional()
});
export type TriggerPredictRequest = z.infer<typeof TriggerPredictSchema>;

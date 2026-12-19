import { z } from 'zod';
import { MachineModelTypeSchema, MachineStatusSchema } from './enums.js';
import { PaginationQuerySchema } from './auth.js';

export const PhysicalParamsSchema = z.object({
  thermalCapacityJPerK: z.number().finite().positive().max(1_000_000),
  heatTransferHaWPerK: z.number().finite().positive().max(100_000),
  ambientTempC: z.number().finite().min(-50).max(80),
  ratedRpm: z.number().finite().positive().max(100_000),
  bearingBpfoHz: z.number().finite().positive().max(10_000).optional(),
  bearingBpfiHz: z.number().finite().positive().max(10_000).optional()
});
export type PhysicalParams = z.infer<typeof PhysicalParamsSchema>;

export const ProductionLineDtoSchema = z.object({
  id: z.string().uuid(),
  code: z.string().min(1).max(40),
  name: z.string().min(1).max(120),
  description: z.string().nullable(),
  machineCount: z.number().int().min(0).optional(),
  createdAt: z.string().datetime({ offset: false }),
  updatedAt: z.string().datetime({ offset: false })
});
export type ProductionLineDto = z.infer<typeof ProductionLineDtoSchema>;

export const CreateProductionLineSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[A-Z0-9_-]+$/, 'Code must contain uppercase letters, digits, _ or -'),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).nullable().optional()
});
export type CreateProductionLineRequest = z.infer<typeof CreateProductionLineSchema>;

export const ThresholdProfileDtoSchema = z.object({
  id: z.string().uuid(),
  modelType: MachineModelTypeSchema,
  warningRul: z.number().positive(),
  criticalRul: z.number().nonnegative(),
  warningTempC: z.number().finite(),
  criticalTempC: z.number().finite(),
  warningVibRmsG: z.number().positive(),
  criticalVibRmsG: z.number().positive(),
  warningVisualScore: z.number().min(0).max(1),
  criticalVisualScore: z.number().min(0).max(1),
  updatedAt: z.string().datetime({ offset: false })
});
export type ThresholdProfileDto = z.infer<typeof ThresholdProfileDtoSchema>;

export const UpsertThresholdProfileSchema = z
  .object({
    warningRul: z.number().finite().positive(),
    criticalRul: z.number().finite().nonnegative(),
    warningTempC: z.number().finite().min(-50).max(450),
    criticalTempC: z.number().finite().min(-50).max(500),
    warningVibRmsG: z.number().finite().positive().max(100),
    criticalVibRmsG: z.number().finite().positive().max(200),
    warningVisualScore: z.number().finite().min(0).max(1),
    criticalVisualScore: z.number().finite().min(0).max(1)
  })
  .superRefine((v, ctx) => {
    if (v.criticalRul >= v.warningRul) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['criticalRul'],
        message: 'criticalRul must be strictly less than warningRul'
      });
    }
    if (v.criticalTempC <= v.warningTempC) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['criticalTempC'],
        message: 'criticalTempC must be strictly greater than warningTempC'
      });
    }
    if (v.criticalVibRmsG <= v.warningVibRmsG) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['criticalVibRmsG'],
        message: 'criticalVibRmsG must be strictly greater than warningVibRmsG'
      });
    }
    if (v.criticalVisualScore <= v.warningVisualScore) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['criticalVisualScore'],
        message: 'criticalVisualScore must be strictly greater than warningVisualScore'
      });
    }
  });
export type UpsertThresholdProfileRequest = z.infer<typeof UpsertThresholdProfileSchema>;

export const ComponentInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  meshNodeName: z.string().trim().min(1).max(120),
  componentType: z.string().trim().min(1).max(80)
});
export type ComponentInput = z.infer<typeof ComponentInputSchema>;

export const ComponentDtoSchema = ComponentInputSchema.extend({
  id: z.string().uuid(),
  machineId: z.string().uuid(),
  createdAt: z.string().datetime({ offset: false })
});
export type ComponentDto = z.infer<typeof ComponentDtoSchema>;

// All monetary values strictly integer USD cents serialized as string (BigInt safe)
export const NonNegativeCentsSchema = z
  .string()
  .regex(/^\d+$/, 'Monetary amount must be a non-negative integer string representing USD cents');

export const CreateMachineSchema = z.object({
  productionLineId: z.string().uuid(),
  code: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[A-Z0-9_-]+$/, 'Code must contain uppercase letters, digits, _ or -'),
  name: z.string().trim().min(2).max(160),
  modelType: MachineModelTypeSchema,
  manufacturerModel: z.string().trim().min(1).max(120),
  mqttTopicKey: z
    .string()
    .trim()
    .min(2)
    .max(128)
    .regex(/^[a-zA-Z0-9_-]+$/, 'mqttTopicKey must be alphanumeric with _ or -'),
  physicalParams: PhysicalParamsSchema,
  downtimeCostCents: NonNegativeCentsSchema,
  sparePartCostCents: NonNegativeCentsSchema,
  plannedLaborCostCents: NonNegativeCentsSchema,
  estimatedRepairHours: z.number().finite().positive().max(1000).default(4),
  leadTimeHours: z.number().finite().nonnegative().max(10000).default(24),
  ratedLifeUnits: z.number().finite().positive().max(1_000_000).default(200),
  components: z.array(ComponentInputSchema).max(64).default([])
});
export type CreateMachineRequest = z.infer<typeof CreateMachineSchema>;

export const UpdateMachineSchema = z
  .object({
    name: z.string().trim().min(2).max(160).optional(),
    productionLineId: z.string().uuid().optional(),
    manufacturerModel: z.string().trim().min(1).max(120).optional(),
    physicalParams: PhysicalParamsSchema.optional(),
    downtimeCostCents: NonNegativeCentsSchema.optional(),
    sparePartCostCents: NonNegativeCentsSchema.optional(),
    plannedLaborCostCents: NonNegativeCentsSchema.optional(),
    estimatedRepairHours: z.number().finite().positive().max(1000).optional(),
    leadTimeHours: z.number().finite().nonnegative().max(10000).optional(),
    ratedLifeUnits: z.number().finite().positive().max(1_000_000).optional(),
    isArchived: z.boolean().optional()
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'At least one field must be provided' });
export type UpdateMachineRequest = z.infer<typeof UpdateMachineSchema>;

export const ListMachinesQuerySchema = PaginationQuerySchema.extend({
  lineId: z.string().uuid().optional(),
  status: MachineStatusSchema.optional(),
  modelType: MachineModelTypeSchema.optional()
});
export type ListMachinesQuery = z.infer<typeof ListMachinesQuerySchema>;

export interface MachineDto {
  id: string;
  productionLineId: string;
  code: string;
  name: string;
  modelType: z.infer<typeof MachineModelTypeSchema>;
  manufacturerModel: string;
  mqttTopicKey: string;
  glbStorageKey: string | null;
  physicalParams: PhysicalParams;
  downtimeCostCents?: string;
  sparePartCostCents?: string;
  plannedLaborCostCents?: string;
  estimatedRepairHours: number;
  leadTimeHours: number;
  ratedLifeUnits: number;
  status: z.infer<typeof MachineStatusSchema>;
  lastSeenAt: string | null;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MachineDetailDto extends MachineDto {
  components: ComponentDto[];
}

export interface SignedUrlResponse {
  url: string;
  expiresInSeconds: number;
}

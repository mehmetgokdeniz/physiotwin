import { z } from 'zod';
import { PaginationQuerySchema } from './auth.js';

export const ListVisualInspectionsQuerySchema = PaginationQuerySchema;
export type ListVisualInspectionsQuery = z.infer<typeof ListVisualInspectionsQuerySchema>;

export const VisualInspectionDtoSchema = z.object({
  id: z.string().uuid(),
  machineId: z.string().uuid(),
  componentId: z.string().uuid().nullable(),
  modelVersionId: z.string().uuid().nullable(),
  sourceImageKey: z.string().min(1),
  heatmapMaskKey: z.string().nullable(),
  heatmapUrl: z.string().url().nullable(),
  heatmapUrlExpiresInSeconds: z.number().int().positive().nullable(),
  visualAnomalyScore: z.number().min(0).max(1),
  isAnomaly: z.boolean(),
  capturedAt: z.string().datetime({ offset: false }),
  createdAt: z.string().datetime({ offset: false })
});
export type VisualInspectionDto = z.infer<typeof VisualInspectionDtoSchema>;

export const PatchCoreInferenceResponseSchema = z.object({
  visual_anomaly_score: z.number().min(0).max(1),
  is_anomaly: z.boolean(),
  heatmap_png_base64: z.string().min(1),
  license_notice: z.string().min(1)
});
export type PatchCoreInferenceResponse = z.infer<typeof PatchCoreInferenceResponseSchema>;

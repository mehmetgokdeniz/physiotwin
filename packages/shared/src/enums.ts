import { z } from 'zod';

export const UserRoleSchema = z.enum([
  'FIELD_TECHNICIAN',
  'MAINTENANCE_ENGINEER',
  'SYSTEM_ADMIN'
]);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const MachineModelTypeSchema = z.enum([
  'ELECTRIC_MOTOR',
  'BEARING_ASSEMBLY',
  'TURBOFAN_ENGINE',
  'CENTRIFUGAL_PUMP'
]);
export type MachineModelType = z.infer<typeof MachineModelTypeSchema>;

export const MachineStatusSchema = z.enum([
  'HEALTHY',
  'WARNING',
  'CRITICAL',
  'SENSOR_DRIFT',
  'MAINTENANCE',
  'OFFLINE'
]);
export type MachineStatus = z.infer<typeof MachineStatusSchema>;

export const AlertSeveritySchema = z.enum(['INFO', 'WARNING', 'CRITICAL']);
export type AlertSeverity = z.infer<typeof AlertSeveritySchema>;

export const TicketStatusSchema = z.enum([
  'OPEN',
  'IN_PROGRESS',
  'IN_REVIEW',
  'CLOSED',
  'CANCELLED'
]);
export type TicketStatus = z.infer<typeof TicketStatusSchema>;

export const TechnicianFeedbackTypeSchema = z.enum([
  'TRUE_FAULT',
  'FALSE_ALARM',
  'SENSOR_DRIFT'
]);
export type TechnicianFeedbackType = z.infer<typeof TechnicianFeedbackTypeSchema>;

export const DriftClassificationSchema = z.enum([
  'NONE',
  'SUSPECTED_SENSOR_DRIFT',
  'CORRELATED_DEGRADATION'
]);
export type DriftClassification = z.infer<typeof DriftClassificationSchema>;

export const ModelFamilySchema = z.enum([
  'PINN_RUL',
  'TFT_ATTENTION',
  'PATCHCORE_VISUAL',
  'SURVIVAL_RSF',
  'COST_LIGHTGBM',
  'BEARING_FFT_CLF'
]);
export type ModelFamily = z.infer<typeof ModelFamilySchema>;

export const KnowledgeDocumentStatusSchema = z.enum([
  'UPLOADED',
  'INDEXING',
  'READY',
  'FAILED'
]);
export type KnowledgeDocumentStatus = z.infer<typeof KnowledgeDocumentStatusSchema>;

export const CurrencyCodeSchema = z.enum(['USD', 'TRY', 'EUR']);
export type CurrencyCode = z.infer<typeof CurrencyCodeSchema>;

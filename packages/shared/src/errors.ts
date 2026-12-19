import { z } from 'zod';

export const ErrorCodeSchema = z.enum([
  'AUTH_INVALID_CREDENTIALS',
  'AUTH_TOKEN_EXPIRED',
  'AUTH_TOKEN_INVALID',
  'AUTH_REFRESH_REUSED',
  'AUTH_ACCOUNT_DISABLED',
  'AUTH_RATE_LIMITED',
  'RBAC_FORBIDDEN',
  'INTERNAL_SERVICE_UNAUTHORIZED',
  'VALIDATION_FAILED',
  'RESOURCE_NOT_FOUND',
  'CONFLICT_DUPLICATE',
  'RATE_LIMIT_EXCEEDED',
  'UPLOAD_FILE_TOO_LARGE',
  'UPLOAD_UNSUPPORTED_MIME',
  'SYSTEM_INTERNAL_ERROR',
  'MACHINE_NOT_FOUND',
  'MACHINE_PHYSICAL_PARAMS_INVALID',
  'MACHINE_GLB_MISSING',
  'COMPONENT_MESH_DUPLICATE',
  'TELEMETRY_OUT_OF_RANGE',
  'TELEMETRY_DUPLICATE_FRAME',
  'PRODUCTION_LINE_HAS_MACHINES',
  'AI_ENGINE_UNAVAILABLE',
  'AI_MODEL_NOT_ACTIVE',
  'AI_INSUFFICIENT_WINDOW',
  'AI_PHYSICS_CONSTRAINT_VIOLATION',
  'VISUAL_INSPECTION_FAILED',
  'VISUAL_MODEL_MISSING',
  'TICKET_NOT_FOUND',
  'TICKET_INVALID_TRANSITION',
  'TICKET_FEEDBACK_REQUIRED',
  'TICKET_REASON_REQUIRED',
  'TICKET_TERMINAL_STATE',
  'ALERT_ALREADY_ACKNOWLEDGED',
  'DOCUMENT_NOT_FOUND',
  'DOCUMENT_INDEXING_IN_PROGRESS',
  'GRAPHRAG_NO_CONTEXT',
  'GRAPHRAG_DB_UNAVAILABLE',
  'LLM_PROVIDER_TIMEOUT',
  'LLM_PROVIDER_UNAVAILABLE',
  'RETRAINING_ALREADY_RUNNING'
]);
export type ErrorCode = z.infer<typeof ErrorCodeSchema>;

export const ErrorDetailSchema = z.object({
  field: z.string().min(1),
  issue: z.string().min(1)
});
export type ErrorDetail = z.infer<typeof ErrorDetailSchema>;

export const ApiErrorEnvelopeSchema = z.object({
  error: z.object({
    code: ErrorCodeSchema,
    message: z.string().min(1),
    httpStatus: z.number().int().min(400).max(599),
    requestId: z.string().min(1),
    timestamp: z.string().datetime({ offset: false }),
    details: z.array(ErrorDetailSchema).optional()
  })
});
export type ApiErrorEnvelope = z.infer<typeof ApiErrorEnvelopeSchema>;

export function buildErrorEnvelope(params: {
  code: ErrorCode;
  message: string;
  httpStatus: number;
  requestId: string;
  timestamp?: string;
  details?: ErrorDetail[];
}): ApiErrorEnvelope {
  const envelope: ApiErrorEnvelope = {
    error: {
      code: params.code,
      message: params.message,
      httpStatus: params.httpStatus,
      requestId: params.requestId,
      timestamp: params.timestamp ?? new Date().toISOString(),
      ...(params.details !== undefined ? { details: params.details } : {})
    }
  };
  return ApiErrorEnvelopeSchema.parse(envelope);
}

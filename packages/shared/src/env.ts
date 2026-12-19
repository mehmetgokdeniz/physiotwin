import { z } from 'zod';
import { CurrencyCodeSchema } from './enums.js';

const BooleanStringSchema = z
  .enum(['true', 'false'])
  .transform((val) => val === 'true');

export const ApiEnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    APP_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    WEB_URL: z.string().url(),
    CORS_ALLOWED_ORIGINS: z.string().min(1),
    DEFAULT_DISPLAY_CURRENCY: CurrencyCodeSchema.default('USD'),
    FX_USD_TO_TRY: z.coerce.number().positive(),
    FX_USD_TO_EUR: z.coerce.number().positive(),
    DATABASE_URL: z.string().url(),
    DIRECT_DATABASE_URL: z.string().url().optional(),
    REDIS_URL: z.string().url(),
    JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
    JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
    JWT_ACCESS_TTL: z.string().min(2).default('15m'),
    JWT_REFRESH_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(7),
    AI_ENGINE_URL: z.string().url(),
    INTERNAL_SERVICE_KEY: z.string().min(32, 'INTERNAL_SERVICE_KEY must be at least 32 characters'),
    MQTT_BROKER_URL: z.string().min(6),
    MQTT_USERNAME: z.string().min(1),
    MQTT_PASSWORD: z.string().min(1),
    MQTT_TLS_CA_PATH: z.string().optional(),
    MQTT_REJECT_UNAUTHORIZED: BooleanStringSchema.default('true'),
    MINIO_ENDPOINT: z.string().min(1),
    MINIO_PORT: z.coerce.number().int().min(1).max(65535).default(9000),
    MINIO_USE_SSL: BooleanStringSchema.default('false'),
    MINIO_ACCESS_KEY: z.string().min(1),
    MINIO_SECRET_KEY: z.string().min(1),
    MINIO_BUCKET_MODELS_3D: z.string().min(1).default('physiotwin-models-3d'),
    MINIO_BUCKET_MANUALS: z.string().min(1).default('physiotwin-manuals'),
    MINIO_BUCKET_HEATMAPS: z.string().min(1).default('physiotwin-heatmaps'),
    MINIO_BUCKET_ARTIFACTS: z.string().min(1).default('physiotwin-ml-artifacts'),
    SEED_ALLOW_DEMO_DATA: BooleanStringSchema.default('false')
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === 'production' && env.SEED_ALLOW_DEMO_DATA) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['SEED_ALLOW_DEMO_DATA'],
        message: 'SEED_ALLOW_DEMO_DATA must be false when NODE_ENV=production'
      });
    }
  });

export type ApiEnv = z.infer<typeof ApiEnvSchema>;

export function parseApiEnv(raw: Record<string, string | undefined>): ApiEnv {
  const result = ApiEnvSchema.safeParse(raw);
  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid API environment configuration: ${formatted}`);
  }
  return result.data;
}

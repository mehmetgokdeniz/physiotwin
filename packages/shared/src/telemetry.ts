import { z } from 'zod';

export const QualityFlagSchema = z.enum(['VALID', 'INTERPOLATED', 'INTERPOLATION_GAP']);
export type QualityFlag = z.infer<typeof QualityFlagSchema>;

export const BearingFaultClassSchema = z.enum([
  'NORMAL',
  'INNER_RACE_FAULT',
  'OUTER_RACE_FAULT',
  'BALL_FAULT'
]);
export type BearingFaultClass = z.infer<typeof BearingFaultClassSchema>;

export const MqttTelemetryPayloadSchema = z.object({
  time: z.string().datetime({ offset: false }),
  temp_c: z.number().finite().min(-50).max(500).nullable().optional(),
  ambient_temp_c: z.number().finite().min(-50).max(100).nullable().optional(),
  vib_x: z.number().finite().min(-200).max(200).nullable().optional(),
  vib_y: z.number().finite().min(-200).max(200).nullable().optional(),
  vib_z: z.number().finite().min(-200).max(200).nullable().optional(),
  current_a: z.number().finite().min(0).max(10000).nullable().optional(),
  gas_ppm: z.number().finite().min(0).max(100000).nullable().optional(),
  humidity_pct: z.number().finite().min(0).max(100).nullable().optional(),
  vib_window_1khz: z.array(z.number().finite().min(-500).max(500)).max(4096).optional()
});
export type MqttTelemetryPayload = z.infer<typeof MqttTelemetryPayloadSchema>;

export const MqttHeartbeatPayloadSchema = z.object({
  time: z.string().datetime({ offset: false }),
  firmware_version: z.string().min(1).max(32),
  rssi_dbm: z.number().finite().min(-150).max(20).optional()
});
export type MqttHeartbeatPayload = z.infer<typeof MqttHeartbeatPayloadSchema>;

export const TelemetryQuerySchema = z.object({
  from: z.string().datetime({ offset: false }).optional(),
  to: z.string().datetime({ offset: false }).optional(),
  bucket: z.enum(['1s', '10s', '1m']).default('1s'),
  limit: z.coerce.number().int().min(1).max(1000).default(300)
});
export type TelemetryQuery = z.infer<typeof TelemetryQuerySchema>;

export interface SensorReadingDto {
  time: string;
  machineId: string;
  tempC: number;
  ambientTempC: number | null;
  vibX: number;
  vibY: number;
  vibZ: number;
  vibRmsG: number;
  currentA: number;
  gasPpm: number | null;
  humidityPct: number | null;
  fftPeakHz: number | null;
  fftPeakAmp: number | null;
  bearingFaultClass: BearingFaultClass | null;
  qualityFlag: QualityFlag;
}

export interface FftAnalysisResponse {
  vib_rms_g: number;
  fft_peak_hz: number;
  fft_peak_amp: number;
  bearing_fault_class: BearingFaultClass;
}

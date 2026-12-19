import { HttpStatus, Injectable } from '@nestjs/common';
import type {
  BearingFaultClass,
  FftAnalysisResponse,
  MqttTelemetryPayload,
  QualityFlag,
  SensorReadingDto,
  TelemetryQuery
} from '@physiotwin/shared';
import { AppException } from '../../common/app-exception';
import { AppConfigService } from '../../config/app-config.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import {
  createImputationState,
  imputeMissingScalars,
  isHeartbeatExpired,
  type ImputationState
} from './telemetry-processor';

@Injectable()
export class TelemetryService {
  private readonly states = new Map<string, ImputationState>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfigService,
    private readonly realtime: RealtimeGateway
  ) {}

  private getState(machineId: string): ImputationState {
    let state = this.states.get(machineId);
    if (state === undefined) {
      state = createImputationState();
      this.states.set(machineId, state);
    }
    return state;
  }

  private async callAiFft(samples: number[]): Promise<FftAnalysisResponse | null> {
    try {
      const res = await fetch(`${this.config.env.AI_ENGINE_URL}/internal/v1/signal/fft`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Internal-Service-Key': this.config.env.INTERNAL_SERVICE_KEY
        },
        body: JSON.stringify({ samples, sample_rate_hz: 1000.0 })
      });
      if (!res.ok) {
        return null;
      }
      return (await res.json()) as FftAnalysisResponse;
    } catch {
      return null;
    }
  }

  public async ingest(
    mqttTopicKey: string,
    payload: MqttTelemetryPayload
  ): Promise<SensorReadingDto | null> {
    const machine = await this.prisma.machine.findUnique({ where: { mqttTopicKey } });
    if (machine === null || machine.isArchived) {
      return null;
    }

    const { values, qualityFlag } = imputeMissingScalars(this.getState(machine.id), payload);
    const localRms = Math.sqrt(
      (values.vibX * values.vibX + values.vibY * values.vibY + values.vibZ * values.vibZ) / 3
    );

    const fft =
      payload.vib_window_1khz !== undefined && payload.vib_window_1khz.length >= 4
        ? await this.callAiFft(payload.vib_window_1khz)
        : null;

    const eventTime = new Date(payload.time);
    const vibRmsG = fft?.vib_rms_g ?? Number(localRms.toFixed(6));

    await this.prisma.sensorReading.createMany({
      data: [
        {
          time: eventTime,
          machineId: machine.id,
          tempC: values.tempC,
          ambientTempC: payload.ambient_temp_c ?? null,
          vibX: values.vibX,
          vibY: values.vibY,
          vibZ: values.vibZ,
          vibRmsG,
          currentA: values.currentA,
          gasPpm: payload.gas_ppm ?? null,
          humidityPct: payload.humidity_pct ?? null,
          fftPeakHz: fft?.fft_peak_hz ?? null,
          fftPeakAmp: fft?.fft_peak_amp ?? null,
          bearingFaultClass: fft?.bearing_fault_class ?? null,
          qualityFlag
        }
      ],
      skipDuplicates: true
    });

    await this.prisma.machine.update({
      where: { id: machine.id },
      data: {
        lastSeenAt: new Date(),
        ...(machine.status === 'OFFLINE' ? { status: 'HEALTHY' } : {})
      }
    });

    if (machine.status === 'OFFLINE') {
      this.realtime.emitMachineStatus(machine.id, 'HEALTHY');
    }

    const dto: SensorReadingDto = {
      time: eventTime.toISOString(),
      machineId: machine.id,
      tempC: values.tempC,
      ambientTempC: payload.ambient_temp_c ?? null,
      vibX: values.vibX,
      vibY: values.vibY,
      vibZ: values.vibZ,
      vibRmsG,
      currentA: values.currentA,
      gasPpm: payload.gas_ppm ?? null,
      humidityPct: payload.humidity_pct ?? null,
      fftPeakHz: fft?.fft_peak_hz ?? null,
      fftPeakAmp: fft?.fft_peak_amp ?? null,
      bearingFaultClass: (fft?.bearing_fault_class ?? null) as BearingFaultClass | null,
      qualityFlag
    };
    this.realtime.emitTelemetry(dto);
    return dto;
  }

  public async query(machineId: string, params: TelemetryQuery): Promise<SensorReadingDto[]> {
    const machine = await this.prisma.machine.findUnique({ where: { id: machineId } });
    if (machine === null) {
      throw new AppException({
        code: 'MACHINE_NOT_FOUND',
        message: 'Machine not found.',
        httpStatus: HttpStatus.NOT_FOUND
      });
    }

    const rows = await this.prisma.sensorReading.findMany({
      where: {
        machineId,
        ...(params.from !== undefined || params.to !== undefined
          ? {
              time: {
                ...(params.from !== undefined ? { gte: new Date(params.from) } : {}),
                ...(params.to !== undefined ? { lte: new Date(params.to) } : {})
              }
            }
          : {})
      },
      orderBy: { time: 'desc' },
      take: params.limit
    });

    return rows.reverse().map((r) => ({
      time: r.time.toISOString(),
      machineId: r.machineId,
      tempC: r.tempC,
      ambientTempC: r.ambientTempC,
      vibX: r.vibX,
      vibY: r.vibY,
      vibZ: r.vibZ,
      vibRmsG: r.vibRmsG,
      currentA: r.currentA,
      gasPpm: r.gasPpm,
      humidityPct: r.humidityPct,
      fftPeakHz: r.fftPeakHz,
      fftPeakAmp: r.fftPeakAmp,
      bearingFaultClass: r.bearingFaultClass as BearingFaultClass | null,
      qualityFlag: r.qualityFlag as QualityFlag
    }));
  }

  public async markStaleMachinesOffline(nowMs: number = Date.now()): Promise<number> {
    const activeMachines = await this.prisma.machine.findMany({
      where: { isArchived: false, status: { notIn: ['OFFLINE', 'MAINTENANCE'] } },
      select: { id: true, lastSeenAt: true }
    });
    let marked = 0;
    for (const m of activeMachines) {
      if (isHeartbeatExpired(m.lastSeenAt, nowMs)) {
        await this.prisma.machine.update({ where: { id: m.id }, data: { status: 'OFFLINE' } });
        this.realtime.emitMachineStatus(m.id, 'OFFLINE');
        marked += 1;
      }
    }
    return marked;
  }
}

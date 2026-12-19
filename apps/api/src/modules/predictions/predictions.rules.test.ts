import { describe, expect, it, vi } from 'vitest';
import type { AuditService } from '../audit/audit.service';
import type { PrismaService } from '../prisma/prisma.service';
import { ModelsService } from '../models/models.service';
import { classifyPredictionStatus } from './prediction-classifier';

describe('Slice 4 Prediction Rules & Model Promotion', () => {
  it('suppresses single-channel SUSPECTED_SENSOR_DRIFT from escalating to CRITICAL (INV-05)', () => {
    const res = classifyPredictionStatus({
      predictedRul: 5,
      riskScore: 0.95,
      driftFlag: 'SUSPECTED_SENSOR_DRIFT',
      driftedChannel: 'temp_c',
      warningRul: 40,
      criticalRul: 15
    });
    expect(res.machineStatus).toBe('SENSOR_DRIFT');
    expect(res.alertSeverity).toBe('WARNING');
    expect(res.alertType).toBe('SENSOR_DRIFT');
  });

  it('escalates CORRELATED_DEGRADATION below critical RUL to CRITICAL', () => {
    const res = classifyPredictionStatus({
      predictedRul: 10,
      riskScore: 0.88,
      driftFlag: 'CORRELATED_DEGRADATION',
      driftedChannel: 'vib_rms_g',
      warningRul: 40,
      criticalRul: 15
    });
    expect(res.machineStatus).toBe('CRITICAL');
    expect(res.alertSeverity).toBe('CRITICAL');
  });

  it('promotes target model atomically and rejects concurrent retraining locks', async () => {
    const target = {
      id: 'm2',
      modelFamily: 'PINN_RUL' as const,
      machineId: null,
      versionTag: 'v1.1',
      storageKey: 'artifacts/pinn-v1.1.pt',
      metricsJson: { rmse: 11.9 },
      datasetSource: 'C-MAPSS-FD001',
      isActive: false,
      trainedAt: new Date()
    };
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const update = vi.fn().mockResolvedValue({ ...target, isActive: true });
    const mockTx = {
      modelVersion: {
        findUnique: vi.fn().mockResolvedValue(target),
        updateMany,
        update
      }
    };
    const mockPrisma = {
      $transaction: vi.fn(async (cb: (tx: typeof mockTx) => Promise<unknown>) => cb(mockTx))
    } as unknown as PrismaService;
    const service = new ModelsService(mockPrisma, { record: vi.fn() } as unknown as AuditService);

    const active = await service.promote('m2', 'admin-1', '127.0.0.1');
    expect(updateMany).toHaveBeenCalledTimes(1);
    expect(active.isActive).toBe(true);

    expect(service.triggerRetrain({ modelFamily: 'PINN_RUL', datasetSource: 'FD001' }).jobId).toContain(
      'retrain_'
    );
    expect(() =>
      service.triggerRetrain({ modelFamily: 'PINN_RUL', datasetSource: 'FD001' })
    ).toThrow(/already in progress/);
  });
});

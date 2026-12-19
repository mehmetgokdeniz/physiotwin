import { describe, expect, it, vi } from 'vitest';
import type { Machine } from '@prisma/client';
import { PhysicalParamsSchema, UpsertThresholdProfileSchema } from '@physiotwin/shared';
import type { AuditService } from '../audit/audit.service';
import type { PrismaService } from '../prisma/prisma.service';
import { ProductionLinesService } from '../production-lines/production-lines.service';
import { PRESIGNED_GET_TTL_SECONDS } from '../storage/storage.service';
import { mapMachineDto } from './machine.mapper';

const SAMPLE_MACHINE: Machine = {
  id: '22222222-2222-4222-8222-222222222222',
  productionLineId: '33333333-3333-4333-8333-333333333333',
  code: 'ESP32-DC-RIG',
  name: '12V DC Rig',
  modelType: 'ELECTRIC_MOTOR',
  manufacturerModel: 'DC-12V',
  mqttTopicKey: 'esp32_dc_rig',
  glbStorageKey: 'machines/222/model.glb',
  rtspStreamUrlEncrypted: 'secret_encrypted_url',
  physicalParamsJson: {
    thermalCapacityJPerK: 100,
    heatTransferHaWPerK: 2,
    ambientTempC: 25,
    ratedRpm: 1800
  },
  downtimeCostCents: BigInt(500000),
  sparePartCostCents: BigInt(100000),
  plannedLaborCostCents: BigInt(20000),
  estimatedRepairHours: 4,
  leadTimeHours: 24,
  ratedLifeUnits: 200,
  status: 'HEALTHY',
  lastSeenAt: new Date('2026-12-19T12:00:00.000Z'),
  isArchived: false,
  createdAt: new Date('2026-12-19T10:00:00.000Z'),
  updatedAt: new Date('2026-12-19T12:00:00.000Z')
};

describe('Slice 2 Asset Rules & Redaction', () => {
  it('redacts monetary cost fields for FIELD_TECHNICIAN and exposes them to ENGINEER/ADMIN', () => {
    const techView = mapMachineDto(SAMPLE_MACHINE, 'FIELD_TECHNICIAN');
    expect(techView.downtimeCostCents).toBeUndefined();
    expect(techView.sparePartCostCents).toBeUndefined();
    expect(techView.plannedLaborCostCents).toBeUndefined();
    expect(JSON.stringify(techView)).not.toContain('secret_encrypted_url');

    const engView = mapMachineDto(SAMPLE_MACHINE, 'MAINTENANCE_ENGINEER');
    expect(engView.downtimeCostCents).toBe('500000');
    expect(engView.sparePartCostCents).toBe('100000');
    expect(engView.plannedLaborCostCents).toBe('20000');
  });

  it('rejects physically invalid parameters and inverted threshold bounds', () => {
    expect(() =>
      PhysicalParamsSchema.parse({
        thermalCapacityJPerK: -10,
        heatTransferHaWPerK: 2,
        ambientTempC: 25,
        ratedRpm: 1800
      })
    ).toThrow();

    expect(() =>
      UpsertThresholdProfileSchema.parse({
        warningRul: 15,
        criticalRul: 40,
        warningTempC: 80,
        criticalTempC: 70,
        warningVibRmsG: 1.5,
        criticalVibRmsG: 3.0,
        warningVisualScore: 0.5,
        criticalVisualScore: 0.75
      })
    ).toThrow();
  });

  it('enforces ON DELETE RESTRICT when deleting a production line with machines', async () => {
    const mockTx = {
      productionLine: {
        findUnique: vi.fn(async () => ({ id: 'l1', code: 'LINE-A', _count: { machines: 2 } })),
        delete: vi.fn()
      }
    };
    const mockPrisma = {
      $transaction: vi.fn(async (cb: (tx: typeof mockTx) => Promise<unknown>) => cb(mockTx))
    } as unknown as PrismaService;
    const service = new ProductionLinesService(mockPrisma, { record: vi.fn() } as unknown as AuditService);

    await expect(service.delete('l1', 'actor', '127.0.0.1')).rejects.toThrow(
      /still contains assigned machines/
    );
    expect(mockTx.productionLine.delete).not.toHaveBeenCalled();
  });

  it('uses 300-second presigned GET URL TTL', () => {
    expect(PRESIGNED_GET_TTL_SECONDS).toBe(300);
  });
});

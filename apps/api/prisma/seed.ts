import { MachineModelType, PrismaClient, UserRole } from '@prisma/client';
import * as argon2 from 'argon2';

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 4
} as const;

const DEFAULT_PROFILES: Array<{
  modelType: MachineModelType;
  warningRul: number;
  criticalRul: number;
  warningTempC: number;
  criticalTempC: number;
  warningVibRmsG: number;
  criticalVibRmsG: number;
  warningVisualScore: number;
  criticalVisualScore: number;
}> = [
  {
    modelType: MachineModelType.ELECTRIC_MOTOR,
    warningRul: 40,
    criticalRul: 15,
    warningTempC: 70,
    criticalTempC: 90,
    warningVibRmsG: 1.8,
    criticalVibRmsG: 3.5,
    warningVisualScore: 0.5,
    criticalVisualScore: 0.75
  },
  {
    modelType: MachineModelType.BEARING_ASSEMBLY,
    warningRul: 40,
    criticalRul: 15,
    warningTempC: 65,
    criticalTempC: 85,
    warningVibRmsG: 1.5,
    criticalVibRmsG: 3.0,
    warningVisualScore: 0.5,
    criticalVisualScore: 0.75
  },
  {
    modelType: MachineModelType.TURBOFAN_ENGINE,
    warningRul: 40,
    criticalRul: 15,
    warningTempC: 580,
    criticalTempC: 650,
    warningVibRmsG: 2.2,
    criticalVibRmsG: 4.0,
    warningVisualScore: 0.5,
    criticalVisualScore: 0.75
  },
  {
    modelType: MachineModelType.CENTRIFUGAL_PUMP,
    warningRul: 40,
    criticalRul: 15,
    warningTempC: 68,
    criticalTempC: 88,
    warningVibRmsG: 2.0,
    criticalVibRmsG: 3.8,
    warningVisualScore: 0.5,
    criticalVisualScore: 0.75
  }
];

function assertSeedSafety(nodeEnv: string, allowDemo: boolean): void {
  if (nodeEnv === 'production' && allowDemo) {
    throw new Error('SECURITY BLOCK: SEED_ALLOW_DEMO_DATA cannot be true in production.');
  }
}

async function seed(): Promise<void> {
  const nodeEnv = process.env.NODE_ENV ?? 'development';
  const allowDemo = process.env.SEED_ALLOW_DEMO_DATA === 'true';
  assertSeedSafety(nodeEnv, allowDemo);

  const prisma = new PrismaClient();
  try {
    // Prod-safe default threshold profiles for all 4 MachineModelType enums
    for (const profile of DEFAULT_PROFILES) {
      await prisma.thresholdProfile.upsert({
        where: { modelType: profile.modelType },
        update: {},
        create: profile
      });
    }

    const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.SEED_ADMIN_PASSWORD;
    const existingAdmin = await prisma.user.findFirst({ where: { role: UserRole.SYSTEM_ADMIN } });

    if (existingAdmin === null && adminEmail && adminPassword && adminPassword.length >= 12) {
      const passwordHash = await argon2.hash(adminPassword, ARGON2_OPTIONS);
      await prisma.user.create({
        data: {
          email: adminEmail,
          fullName: 'System Administrator',
          passwordHash,
          role: UserRole.SYSTEM_ADMIN,
          isActive: true
        }
      });
    }

    if (nodeEnv !== 'production' && allowDemo) {
      const demoLine = await prisma.productionLine.upsert({
        where: { code: 'LINE-A' },
        update: {},
        create: { code: 'LINE-A', name: 'Primary Motor & Bearing Line', description: 'Demo line' }
      });

      await prisma.machine.upsert({
        where: { code: 'ESP32-DC-RIG' },
        update: {},
        create: {
          productionLineId: demoLine.id,
          code: 'ESP32-DC-RIG',
          name: '12V DC Prototype Motor Rig',
          modelType: MachineModelType.ELECTRIC_MOTOR,
          manufacturerModel: 'DC-12V-RIG',
          mqttTopicKey: 'esp32_dc_rig',
          physicalParamsJson: {
            thermalCapacityJPerK: 100,
            heatTransferHaWPerK: 2,
            ambientTempC: 25,
            ratedRpm: 1800,
            bearingBpfoHz: 107.4,
            bearingBpfiHz: 162.6
          },
          downtimeCostCents: BigInt(500000),
          sparePartCostCents: BigInt(100000),
          plannedLaborCostCents: BigInt(20000),
          components: {
            create: [
              { name: 'Stator Housing', meshNodeName: 'stator', componentType: 'stator' },
              { name: 'Drive End Bearing', meshNodeName: 'drive_end_bearing', componentType: 'bearing' },
              { name: 'Rotor Shaft', meshNodeName: 'rotor_shaft', componentType: 'shaft' }
            ]
          }
        }
      });
    }
  } finally {
    await prisma.$disconnect();
  }
}

void seed();

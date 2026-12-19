import { HttpStatus, Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type {
  CreateMachineRequest,
  ListMachinesQuery,
  MachineDetailDto,
  MachineDto,
  PaginatedResponse,
  SignedUrlResponse,
  UpdateMachineRequest,
  UserRole
} from '@physiotwin/shared';
import { AppException } from '../../common/app-exception';
import { AppConfigService } from '../../config/app-config.service';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { mapMachineDetailDto, mapMachineDto } from './machine.mapper';

@Injectable()
export class MachinesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly storage: StorageService,
    private readonly config: AppConfigService
  ) {}

  public async list(
    query: ListMachinesQuery,
    role: UserRole
  ): Promise<PaginatedResponse<MachineDto>> {
    const where: Prisma.MachineWhereInput = {
      isArchived: false,
      ...(query.lineId !== undefined ? { productionLineId: query.lineId } : {}),
      ...(query.status !== undefined ? { status: query.status } : {}),
      ...(query.modelType !== undefined ? { modelType: query.modelType } : {})
    };
    const skip = (query.page - 1) * query.limit;
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.machine.findMany({ where, orderBy: { code: 'asc' }, skip, take: query.limit }),
      this.prisma.machine.count({ where })
    ]);
    return {
      items: rows.map((row) => mapMachineDto(row, role)),
      page: query.page,
      limit: query.limit,
      total
    };
  }

  public async getById(id: string, role: UserRole): Promise<MachineDetailDto> {
    const machine = await this.prisma.machine.findUnique({
      where: { id },
      include: { components: { orderBy: { name: 'asc' } } }
    });
    if (machine === null) {
      throw new AppException({
        code: 'MACHINE_NOT_FOUND',
        message: 'Machine not found.',
        httpStatus: HttpStatus.NOT_FOUND
      });
    }
    return mapMachineDetailDto(machine, role);
  }

  public async create(
    input: CreateMachineRequest,
    actorUserId: string,
    role: UserRole,
    ipAddress: string | null
  ): Promise<MachineDetailDto> {
    const meshSet = new Set<string>();
    for (const c of input.components) {
      if (meshSet.has(c.meshNodeName)) {
        throw new AppException({
          code: 'COMPONENT_MESH_DUPLICATE',
          message: `Duplicate mesh node name '${c.meshNodeName}'.`,
          httpStatus: HttpStatus.CONFLICT
        });
      }
      meshSet.add(c.meshNodeName);
    }

    const line = await this.prisma.productionLine.findUnique({
      where: { id: input.productionLineId }
    });
    if (line === null) {
      throw new AppException({
        code: 'RESOURCE_NOT_FOUND',
        message: 'Production line not found.',
        httpStatus: HttpStatus.NOT_FOUND
      });
    }

    const existing = await this.prisma.machine.findFirst({
      where: { OR: [{ code: input.code }, { mqttTopicKey: input.mqttTopicKey }] }
    });
    if (existing !== null) {
      throw new AppException({
        code: 'CONFLICT_DUPLICATE',
        message: 'A machine with the same code or mqttTopicKey already exists.',
        httpStatus: HttpStatus.CONFLICT
      });
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const machine = await tx.machine.create({
        data: {
          productionLineId: input.productionLineId,
          code: input.code,
          name: input.name,
          modelType: input.modelType,
          manufacturerModel: input.manufacturerModel,
          mqttTopicKey: input.mqttTopicKey,
          physicalParamsJson: input.physicalParams,
          downtimeCostCents: BigInt(input.downtimeCostCents),
          sparePartCostCents: BigInt(input.sparePartCostCents),
          plannedLaborCostCents: BigInt(input.plannedLaborCostCents),
          estimatedRepairHours: input.estimatedRepairHours,
          leadTimeHours: input.leadTimeHours,
          ratedLifeUnits: input.ratedLifeUnits,
          components: { create: input.components }
        },
        include: { components: true }
      });
      await this.auditService.record(
        {
          actorUserId,
          action: 'MACHINE_CREATED',
          entityType: 'machine',
          entityId: machine.id,
          metadata: { code: machine.code },
          ipAddress
        },
        tx
      );
      return machine;
    });
    return mapMachineDetailDto(created, role);
  }

  public async update(
    id: string,
    input: UpdateMachineRequest,
    actorUserId: string,
    role: UserRole,
    ipAddress: string | null
  ): Promise<MachineDetailDto> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const exists = await tx.machine.findUnique({ where: { id } });
      if (exists === null) {
        throw new AppException({
          code: 'MACHINE_NOT_FOUND',
          message: 'Machine not found.',
          httpStatus: HttpStatus.NOT_FOUND
        });
      }
      const machine = await tx.machine.update({
        where: { id },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.productionLineId !== undefined
            ? { productionLineId: input.productionLineId }
            : {}),
          ...(input.manufacturerModel !== undefined
            ? { manufacturerModel: input.manufacturerModel }
            : {}),
          ...(input.physicalParams !== undefined
            ? { physicalParamsJson: input.physicalParams }
            : {}),
          ...(input.downtimeCostCents !== undefined
            ? { downtimeCostCents: BigInt(input.downtimeCostCents) }
            : {}),
          ...(input.sparePartCostCents !== undefined
            ? { sparePartCostCents: BigInt(input.sparePartCostCents) }
            : {}),
          ...(input.plannedLaborCostCents !== undefined
            ? { plannedLaborCostCents: BigInt(input.plannedLaborCostCents) }
            : {}),
          ...(input.estimatedRepairHours !== undefined
            ? { estimatedRepairHours: input.estimatedRepairHours }
            : {}),
          ...(input.leadTimeHours !== undefined ? { leadTimeHours: input.leadTimeHours } : {}),
          ...(input.ratedLifeUnits !== undefined ? { ratedLifeUnits: input.ratedLifeUnits } : {}),
          ...(input.isArchived !== undefined ? { isArchived: input.isArchived } : {})
        },
        include: { components: true }
      });
      await this.auditService.record(
        {
          actorUserId,
          action: 'MACHINE_UPDATED',
          entityType: 'machine',
          entityId: id,
          metadata: { code: machine.code, isArchived: machine.isArchived },
          ipAddress
        },
        tx
      );
      return machine;
    });
    return mapMachineDetailDto(updated, role);
  }

  public async attachGlbModel(
    id: string,
    buffer: Buffer,
    actorUserId: string,
    ipAddress: string | null
  ): Promise<{ glbStorageKey: string; checksumSha256: string }> {
    const machine = await this.prisma.machine.findUnique({ where: { id } });
    if (machine === null) {
      throw new AppException({
        code: 'MACHINE_NOT_FOUND',
        message: 'Machine not found.',
        httpStatus: HttpStatus.NOT_FOUND
      });
    }
    const uploaded = await this.storage.uploadValidated({
      bucket: this.config.env.MINIO_BUCKET_MODELS_3D,
      prefix: `machines/${id}`,
      buffer,
      kind: 'glb'
    });
    await this.prisma.$transaction(async (tx) => {
      await tx.machine.update({ where: { id }, data: { glbStorageKey: uploaded.storageKey } });
      await this.auditService.record(
        {
          actorUserId,
          action: 'MACHINE_MODEL_3D_UPLOADED',
          entityType: 'machine',
          entityId: id,
          metadata: { storageKey: uploaded.storageKey, checksumSha256: uploaded.checksumSha256 },
          ipAddress
        },
        tx
      );
    });
    return { glbStorageKey: uploaded.storageKey, checksumSha256: uploaded.checksumSha256 };
  }

  public async getGlbSignedUrl(id: string): Promise<SignedUrlResponse> {
    const machine = await this.prisma.machine.findUnique({
      where: { id },
      select: { glbStorageKey: true }
    });
    if (machine === null) {
      throw new AppException({
        code: 'MACHINE_NOT_FOUND',
        message: 'Machine not found.',
        httpStatus: HttpStatus.NOT_FOUND
      });
    }
    if (machine.glbStorageKey === null) {
      throw new AppException({
        code: 'MACHINE_GLB_MISSING',
        message: 'No 3D Digital Twin model is attached to this machine.',
        httpStatus: HttpStatus.NOT_FOUND
      });
    }
    return this.storage.getSignedReadUrl(
      this.config.env.MINIO_BUCKET_MODELS_3D,
      machine.glbStorageKey
    );
  }
}

import type { Component, Machine } from '@prisma/client';
import {
  PhysicalParamsSchema,
  type ComponentDto,
  type MachineDetailDto,
  type MachineDto,
  type UserRole
} from '@physiotwin/shared';

export function mapMachineDto(machine: Machine, role: UserRole): MachineDto {
  const canViewCosts = role === 'MAINTENANCE_ENGINEER' || role === 'SYSTEM_ADMIN';
  const base: MachineDto = {
    id: machine.id,
    productionLineId: machine.productionLineId,
    code: machine.code,
    name: machine.name,
    modelType: machine.modelType,
    manufacturerModel: machine.manufacturerModel,
    mqttTopicKey: machine.mqttTopicKey,
    glbStorageKey: machine.glbStorageKey,
    physicalParams: PhysicalParamsSchema.parse(machine.physicalParamsJson),
    estimatedRepairHours: machine.estimatedRepairHours,
    leadTimeHours: machine.leadTimeHours,
    ratedLifeUnits: machine.ratedLifeUnits,
    status: machine.status,
    lastSeenAt: machine.lastSeenAt !== null ? machine.lastSeenAt.toISOString() : null,
    isArchived: machine.isArchived,
    createdAt: machine.createdAt.toISOString(),
    updatedAt: machine.updatedAt.toISOString()
  };

  if (canViewCosts) {
    base.downtimeCostCents = machine.downtimeCostCents.toString();
    base.sparePartCostCents = machine.sparePartCostCents.toString();
    base.plannedLaborCostCents = machine.plannedLaborCostCents.toString();
  }
  return base;
}

export function mapComponentDto(component: Component): ComponentDto {
  return {
    id: component.id,
    machineId: component.machineId,
    name: component.name,
    meshNodeName: component.meshNodeName,
    componentType: component.componentType,
    createdAt: component.createdAt.toISOString()
  };
}

export function mapMachineDetailDto(
  machine: Machine & { components: Component[] },
  role: UserRole
): MachineDetailDto {
  return {
    ...mapMachineDto(machine, role),
    components: machine.components.map(mapComponentDto)
  };
}

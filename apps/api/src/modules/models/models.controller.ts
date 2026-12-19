import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import {
  ModelFamilySchema,
  RetrainModelSchema,
  type ModelVersionDto
} from '@physiotwin/shared';
import { CurrentUser } from '../../common/guards/current-user.decorator';
import { Roles } from '../../common/guards/roles.decorator';
import { RolesGuard, type AuthenticatedUser } from '../../common/guards/roles.guard';
import { ZodValidationHelper } from '../../common/validation/zod-validation.helper';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ModelsService } from './models.service';

const UuidSchema = z.string().uuid();

@Controller('api/v1/models')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ModelsController {
  constructor(
    private readonly service: ModelsService,
    private readonly validator: ZodValidationHelper
  ) {}

  @Get()
  @Roles('MAINTENANCE_ENGINEER', 'SYSTEM_ADMIN')
  public async list(
    @Query('family') rawFamily?: string,
    @Query('machineId') rawMachineId?: string
  ): Promise<ModelVersionDto[]> {
    const family = rawFamily ? this.validator.parse(ModelFamilySchema, rawFamily) : undefined;
    const machineId = rawMachineId ? this.validator.parse(UuidSchema, rawMachineId) : undefined;
    return this.service.list(family, machineId);
  }

  @Post('retrain')
  @Roles('SYSTEM_ADMIN')
  @HttpCode(HttpStatus.ACCEPTED)
  public retrain(@Body() rawBody: unknown): { jobId: string } {
    const input = this.validator.parse(RetrainModelSchema, rawBody);
    return this.service.triggerRetrain(input);
  }

  @Patch(':id/activate')
  @Roles('SYSTEM_ADMIN')
  public async activate(
    @Param('id') rawId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: Request
  ): Promise<ModelVersionDto> {
    const id = this.validator.parse(UuidSchema, rawId);
    return this.service.promote(id, actor.id, req.ip ?? null);
  }
}

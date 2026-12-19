import { Body, Controller, Get, Param, Put, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import {
  MachineModelTypeSchema,
  UpsertThresholdProfileSchema,
  type ThresholdProfileDto
} from '@physiotwin/shared';
import { CurrentUser } from '../../common/guards/current-user.decorator';
import { Roles } from '../../common/guards/roles.decorator';
import { RolesGuard, type AuthenticatedUser } from '../../common/guards/roles.guard';
import { ZodValidationHelper } from '../../common/validation/zod-validation.helper';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ThresholdProfilesService } from './threshold-profiles.service';

@Controller('api/v1/threshold-profiles')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ThresholdProfilesController {
  constructor(
    private readonly service: ThresholdProfilesService,
    private readonly validator: ZodValidationHelper
  ) {}

  @Get()
  public async list(@Query('modelType') rawType?: string): Promise<ThresholdProfileDto[]> {
    const modelType =
      rawType !== undefined && rawType.length > 0
        ? this.validator.parse(MachineModelTypeSchema, rawType)
        : undefined;
    return this.service.list(modelType);
  }

  @Put(':modelType')
  @Roles('SYSTEM_ADMIN')
  public async upsert(
    @Param('modelType') rawModelType: string,
    @Body() rawBody: unknown,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: Request
  ): Promise<ThresholdProfileDto> {
    const modelType = this.validator.parse(MachineModelTypeSchema, rawModelType);
    const input = this.validator.parse(UpsertThresholdProfileSchema, rawBody);
    return this.service.upsert(modelType, input, actor.id, req.ip ?? null);
  }
}

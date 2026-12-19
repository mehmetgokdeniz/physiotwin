import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import {
  CurrencyCodeSchema,
  TriggerPredictSchema,
  type CostOptimizationDto,
  type PredictionDto
} from '@physiotwin/shared';
import { CurrentUser } from '../../common/guards/current-user.decorator';
import { Roles } from '../../common/guards/roles.decorator';
import { RolesGuard, type AuthenticatedUser } from '../../common/guards/roles.guard';
import { ZodValidationHelper } from '../../common/validation/zod-validation.helper';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PredictionsService } from './predictions.service';

const UuidSchema = z.string().uuid();

@Controller('api/v1/machines')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PredictionsController {
  constructor(
    private readonly service: PredictionsService,
    private readonly validator: ZodValidationHelper
  ) {}

  @Get(':id/predictions')
  public async list(
    @Param('id') rawId: string,
    @Query('limit') rawLimit: string | undefined,
    @CurrentUser() actor: AuthenticatedUser
  ): Promise<PredictionDto[]> {
    const id = this.validator.parse(UuidSchema, rawId);
    const limit = rawLimit !== undefined ? Number(rawLimit) : 100;
    return this.service.list(id, actor.role, Number.isFinite(limit) ? limit : 100);
  }

  @Post(':id/predict')
  @Roles('MAINTENANCE_ENGINEER', 'SYSTEM_ADMIN')
  public async predict(
    @Param('id') rawId: string,
    @Body() rawBody: unknown,
    @CurrentUser() actor: AuthenticatedUser
  ): Promise<PredictionDto> {
    const id = this.validator.parse(UuidSchema, rawId);
    this.validator.parse(TriggerPredictSchema, rawBody ?? {});
    const { prediction } = await this.service.runForMachine(id, actor.role);
    return prediction;
  }

  @Get(':id/cost-curve')
  @Roles('MAINTENANCE_ENGINEER', 'SYSTEM_ADMIN')
  public async costCurve(
    @Param('id') rawId: string,
    @Query('displayCurrency') rawCurrency: string | undefined,
    @CurrentUser() actor: AuthenticatedUser
  ): Promise<CostOptimizationDto> {
    const id = this.validator.parse(UuidSchema, rawId);
    const currency = rawCurrency
      ? this.validator.parse(CurrencyCodeSchema, rawCurrency)
      : 'USD';
    const { costCurve } = await this.service.runForMachine(id, actor.role);
    return { ...costCurve, displayCurrency: currency };
  }
}

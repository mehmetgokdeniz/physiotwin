import { Body, Controller, Get, Param, Patch, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import {
  AcknowledgeAlertSchema,
  ListAlertsQuerySchema,
  type AlertDto,
  type PaginatedResponse
} from '@physiotwin/shared';
import { CurrentUser } from '../../common/guards/current-user.decorator';
import { type AuthenticatedUser } from '../../common/guards/roles.guard';
import { ZodValidationHelper } from '../../common/validation/zod-validation.helper';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AlertsService } from './alerts.service';

const UuidSchema = z.string().uuid();

@Controller('api/v1/alerts')
@UseGuards(JwtAuthGuard)
export class AlertsController {
  constructor(
    private readonly service: AlertsService,
    private readonly validator: ZodValidationHelper
  ) {}

  @Get()
  public async list(
    @Query() rawQuery: Record<string, unknown>
  ): Promise<PaginatedResponse<AlertDto>> {
    const query = this.validator.parse(ListAlertsQuerySchema, rawQuery);
    return this.service.list(query);
  }

  @Patch(':id/acknowledge')
  public async acknowledge(
    @Param('id') rawId: string,
    @Body() rawBody: unknown,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: Request
  ): Promise<AlertDto> {
    const id = this.validator.parse(UuidSchema, rawId);
    this.validator.parse(AcknowledgeAlertSchema, rawBody ?? {});
    return this.service.acknowledge(id, actor.id, req.ip ?? null);
  }
}

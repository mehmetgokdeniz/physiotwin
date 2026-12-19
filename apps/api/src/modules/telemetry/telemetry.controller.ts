import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { TelemetryQuerySchema, type SensorReadingDto } from '@physiotwin/shared';
import { ZodValidationHelper } from '../../common/validation/zod-validation.helper';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { TelemetryService } from './telemetry.service';

const UuidSchema = z.string().uuid();

@Controller('api/v1/machines')
@UseGuards(JwtAuthGuard)
export class TelemetryController {
  constructor(
    private readonly service: TelemetryService,
    private readonly validator: ZodValidationHelper
  ) {}

  @Get(':id/telemetry')
  public async getTelemetry(
    @Param('id') rawId: string,
    @Query() rawQuery: Record<string, unknown>
  ): Promise<SensorReadingDto[]> {
    const id = this.validator.parse(UuidSchema, rawId);
    const query = this.validator.parse(TelemetryQuerySchema, rawQuery);
    return this.service.query(id, query);
  }
}

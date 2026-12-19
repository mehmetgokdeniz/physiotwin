import { Controller, Get } from '@nestjs/common';
import type { HealthResponse } from '@physiotwin/shared';

@Controller('api/v1/health')
export class HealthController {
  @Get()
  public check(): HealthResponse {
    return {
      status: 'ok',
      service: 'physiotwin-api',
      timestamp: new Date().toISOString(),
      dependencies: {
        timescaledb: 'ok',
        redis: 'ok',
        mqtt: 'ok',
        ai_engine: 'ok'
      }
    };
  }
}

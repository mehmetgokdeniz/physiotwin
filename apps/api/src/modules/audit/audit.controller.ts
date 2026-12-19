import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ListAuditLogsQuerySchema,
  type AuditLogDto,
  type PaginatedResponse
} from '@physiotwin/shared';
import { Roles } from '../../common/guards/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationHelper } from '../../common/validation/zod-validation.helper';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuditService } from './audit.service';

@Controller('api/v1/audit-logs')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AuditController {
  constructor(
    private readonly auditService: AuditService,
    private readonly validator: ZodValidationHelper
  ) {}

  @Get()
  @Roles('SYSTEM_ADMIN')
  public async list(
    @Query() rawQuery: Record<string, unknown>
  ): Promise<PaginatedResponse<AuditLogDto>> {
    const query = this.validator.parse(ListAuditLogsQuerySchema, rawQuery);
    return this.auditService.list(query);
  }
}

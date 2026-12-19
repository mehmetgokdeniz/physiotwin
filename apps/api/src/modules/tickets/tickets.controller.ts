import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards
} from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import {
  CloseTicketSchema,
  CreateTicketSchema,
  ListTicketsQuerySchema,
  ReasonSchema,
  SubmitTicketReviewSchema,
  type PaginatedResponse,
  type TicketDto
} from '@physiotwin/shared';
import { CurrentUser } from '../../common/guards/current-user.decorator';
import { Roles } from '../../common/guards/roles.decorator';
import { RolesGuard, type AuthenticatedUser } from '../../common/guards/roles.guard';
import { ZodValidationHelper } from '../../common/validation/zod-validation.helper';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { TicketsService } from './tickets.service';

const UuidSchema = z.string().uuid();

@Controller('api/v1/tickets')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TicketsController {
  constructor(
    private readonly service: TicketsService,
    private readonly validator: ZodValidationHelper
  ) {}

  @Get('export-feedback')
  @Roles('MAINTENANCE_ENGINEER', 'SYSTEM_ADMIN')
  @Header('Content-Type', 'application/x-ndjson')
  public async exportFeedback(): Promise<string> {
    return this.service.exportFeedbackJsonl();
  }

  @Get()
  public async list(
    @Query() rawQuery: Record<string, unknown>,
    @CurrentUser() actor: AuthenticatedUser
  ): Promise<PaginatedResponse<TicketDto>> {
    const query = this.validator.parse(ListTicketsQuerySchema, rawQuery);
    return this.service.list(query, actor.id, actor.role);
  }

  @Get(':id')
  public async getById(
    @Param('id') rawId: string,
    @CurrentUser() actor: AuthenticatedUser
  ): Promise<TicketDto> {
    const id = this.validator.parse(UuidSchema, rawId);
    return this.service.getById(id, actor.id, actor.role);
  }

  @Post()
  @Roles('MAINTENANCE_ENGINEER', 'SYSTEM_ADMIN')
  public async create(
    @Body() rawBody: unknown,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: Request
  ): Promise<TicketDto> {
    const input = this.validator.parse(CreateTicketSchema, rawBody);
    return this.service.create(input, actor.id, req.ip ?? null);
  }

  @Patch(':id/claim')
  public async claim(
    @Param('id') rawId: string,
    @CurrentUser() actor: AuthenticatedUser
  ): Promise<TicketDto> {
    return this.service.claim(this.validator.parse(UuidSchema, rawId), actor.id, actor.role);
  }

  @Patch(':id/submit-review')
  public async submitReview(
    @Param('id') rawId: string,
    @Body() rawBody: unknown,
    @CurrentUser() actor: AuthenticatedUser
  ): Promise<TicketDto> {
    const input = this.validator.parse(SubmitTicketReviewSchema, rawBody);
    return this.service.submitReview(
      this.validator.parse(UuidSchema, rawId),
      input,
      actor.id,
      actor.role
    );
  }

  @Patch(':id/close')
  @Roles('MAINTENANCE_ENGINEER', 'SYSTEM_ADMIN')
  public async close(
    @Param('id') rawId: string,
    @Body() rawBody: unknown,
    @CurrentUser() actor: AuthenticatedUser
  ): Promise<TicketDto> {
    const input = this.validator.parse(CloseTicketSchema, rawBody ?? {});
    return this.service.close(
      this.validator.parse(UuidSchema, rawId),
      input,
      actor.id,
      actor.role
    );
  }

  @Patch(':id/reject-review')
  @Roles('MAINTENANCE_ENGINEER', 'SYSTEM_ADMIN')
  public async rejectReview(
    @Param('id') rawId: string,
    @Body() rawBody: unknown,
    @CurrentUser() actor: AuthenticatedUser
  ): Promise<TicketDto> {
    const input = this.validator.parse(ReasonSchema, rawBody);
    return this.service.rejectReview(
      this.validator.parse(UuidSchema, rawId),
      input,
      actor.id,
      actor.role
    );
  }

  @Patch(':id/cancel')
  @Roles('MAINTENANCE_ENGINEER', 'SYSTEM_ADMIN')
  public async cancel(
    @Param('id') rawId: string,
    @Body() rawBody: unknown,
    @CurrentUser() actor: AuthenticatedUser
  ): Promise<TicketDto> {
    const input = this.validator.parse(ReasonSchema, rawBody);
    return this.service.cancel(
      this.validator.parse(UuidSchema, rawId),
      input,
      actor.id,
      actor.role
    );
  }
}

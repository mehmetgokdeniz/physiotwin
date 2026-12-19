import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  UseGuards
} from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import {
  CreateProductionLineSchema,
  PaginationQuerySchema,
  type PaginatedResponse,
  type ProductionLineDto
} from '@physiotwin/shared';
import { CurrentUser } from '../../common/guards/current-user.decorator';
import { Roles } from '../../common/guards/roles.decorator';
import { RolesGuard, type AuthenticatedUser } from '../../common/guards/roles.guard';
import { ZodValidationHelper } from '../../common/validation/zod-validation.helper';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ProductionLinesService } from './production-lines.service';

const UuidSchema = z.string().uuid();

@Controller('api/v1/production-lines')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProductionLinesController {
  constructor(
    private readonly service: ProductionLinesService,
    private readonly validator: ZodValidationHelper
  ) {}

  @Get()
  public async list(
    @Query() rawQuery: Record<string, unknown>
  ): Promise<PaginatedResponse<ProductionLineDto>> {
    const query = this.validator.parse(PaginationQuerySchema, rawQuery);
    return this.service.list(query);
  }

  @Post()
  @Roles('SYSTEM_ADMIN')
  public async create(
    @Body() rawBody: unknown,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: Request
  ): Promise<ProductionLineDto> {
    const input = this.validator.parse(CreateProductionLineSchema, rawBody);
    return this.service.create(input, actor.id, req.ip ?? null);
  }

  @Delete(':id')
  @Roles('SYSTEM_ADMIN')
  @HttpCode(HttpStatus.NO_CONTENT)
  public async remove(
    @Param('id') rawId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: Request
  ): Promise<void> {
    const id = this.validator.parse(UuidSchema, rawId);
    await this.service.delete(id, actor.id, req.ip ?? null);
  }
}

import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards
} from '@nestjs/common';
import type { Request } from 'express';
import {
  CreateUserRequestSchema,
  ListUsersQuerySchema,
  UpdateUserRequestSchema,
  type PaginatedResponse,
  type UserProfileDto,
  type UserSummaryDto
} from '@physiotwin/shared';
import { z } from 'zod';
import { CurrentUser } from '../../common/guards/current-user.decorator';
import { Roles } from '../../common/guards/roles.decorator';
import { RolesGuard, type AuthenticatedUser } from '../../common/guards/roles.guard';
import { ZodValidationHelper } from '../../common/validation/zod-validation.helper';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UsersService } from './users.service';

const UuidParamSchema = z.string().uuid();

@Controller('api/v1/users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly validator: ZodValidationHelper
  ) {}

  @Get()
  @Roles('MAINTENANCE_ENGINEER', 'SYSTEM_ADMIN')
  public async list(
    @Query() rawQuery: Record<string, unknown>
  ): Promise<PaginatedResponse<UserSummaryDto>> {
    const query = this.validator.parse(ListUsersQuerySchema, rawQuery);
    return this.usersService.list(query);
  }

  @Post()
  @Roles('SYSTEM_ADMIN')
  public async create(
    @Body() rawBody: unknown,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: Request
  ): Promise<UserProfileDto> {
    const input = this.validator.parse(CreateUserRequestSchema, rawBody);
    return this.usersService.create(input, actor.id, req.ip ?? null);
  }

  @Patch(':id')
  @Roles('SYSTEM_ADMIN')
  public async update(
    @Param('id') rawId: string,
    @Body() rawBody: unknown,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: Request
  ): Promise<UserProfileDto> {
    const id = this.validator.parse(UuidParamSchema, rawId);
    const input = this.validator.parse(UpdateUserRequestSchema, rawBody);
    return this.usersService.update(id, input, actor.id, req.ip ?? null);
  }
}

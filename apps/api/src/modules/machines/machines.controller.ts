import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request } from 'express';
import { z } from 'zod';
import {
  CreateMachineSchema,
  ListMachinesQuerySchema,
  UpdateMachineSchema,
  type MachineDetailDto,
  type MachineDto,
  type PaginatedResponse,
  type SignedUrlResponse
} from '@physiotwin/shared';
import { AppException } from '../../common/app-exception';
import { CurrentUser } from '../../common/guards/current-user.decorator';
import { Roles } from '../../common/guards/roles.decorator';
import { RolesGuard, type AuthenticatedUser } from '../../common/guards/roles.guard';
import { ZodValidationHelper } from '../../common/validation/zod-validation.helper';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { MachinesService } from './machines.service';

const UuidSchema = z.string().uuid();

@Controller('api/v1/machines')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MachinesController {
  constructor(
    private readonly service: MachinesService,
    private readonly validator: ZodValidationHelper
  ) {}

  @Get()
  public async list(
    @Query() rawQuery: Record<string, unknown>,
    @CurrentUser() actor: AuthenticatedUser
  ): Promise<PaginatedResponse<MachineDto>> {
    const query = this.validator.parse(ListMachinesQuerySchema, rawQuery);
    return this.service.list(query, actor.role);
  }

  @Get(':id')
  public async getById(
    @Param('id') rawId: string,
    @CurrentUser() actor: AuthenticatedUser
  ): Promise<MachineDetailDto> {
    const id = this.validator.parse(UuidSchema, rawId);
    return this.service.getById(id, actor.role);
  }

  @Post()
  @Roles('SYSTEM_ADMIN')
  public async create(
    @Body() rawBody: unknown,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: Request
  ): Promise<MachineDetailDto> {
    const input = this.validator.parse(CreateMachineSchema, rawBody);
    return this.service.create(input, actor.id, actor.role, req.ip ?? null);
  }

  @Patch(':id')
  @Roles('SYSTEM_ADMIN')
  public async update(
    @Param('id') rawId: string,
    @Body() rawBody: unknown,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: Request
  ): Promise<MachineDetailDto> {
    const id = this.validator.parse(UuidSchema, rawId);
    const input = this.validator.parse(UpdateMachineSchema, rawBody);
    return this.service.update(id, input, actor.id, actor.role, req.ip ?? null);
  }

  @Post(':id/model-3d')
  @Roles('SYSTEM_ADMIN')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 50 * 1024 * 1024 } }))
  public async uploadModel3d(
    @Param('id') rawId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: Request
  ): Promise<{ glbStorageKey: string; checksumSha256: string }> {
    const id = this.validator.parse(UuidSchema, rawId);
    if (file === undefined) {
      throw new AppException({
        code: 'VALIDATION_FAILED',
        message: 'A .glb file field named "file" is required.',
        httpStatus: HttpStatus.BAD_REQUEST
      });
    }
    return this.service.attachGlbModel(id, file.buffer, actor.id, req.ip ?? null);
  }

  @Get(':id/model-3d-url')
  public async getModel3dUrl(@Param('id') rawId: string): Promise<SignedUrlResponse> {
    const id = this.validator.parse(UuidSchema, rawId);
    return this.service.getGlbSignedUrl(id);
  }
}

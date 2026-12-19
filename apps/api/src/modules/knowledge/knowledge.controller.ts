import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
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
  ListDocumentsQuerySchema,
  type KnowledgeDocumentDto,
  type PaginatedResponse,
  type SignedUrlResponse
} from '@physiotwin/shared';
import { AppException } from '../../common/app-exception';
import { CurrentUser } from '../../common/guards/current-user.decorator';
import { Roles } from '../../common/guards/roles.decorator';
import { RolesGuard, type AuthenticatedUser } from '../../common/guards/roles.guard';
import { ZodValidationHelper } from '../../common/validation/zod-validation.helper';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { KnowledgeService } from './knowledge.service';

const UuidSchema = z.string().uuid();

@Controller('api/v1/documents')
@UseGuards(JwtAuthGuard, RolesGuard)
export class KnowledgeController {
  constructor(
    private readonly service: KnowledgeService,
    private readonly validator: ZodValidationHelper
  ) {}

  @Get()
  public async list(
    @Query() rawQuery: Record<string, unknown>
  ): Promise<PaginatedResponse<KnowledgeDocumentDto>> {
    const query = this.validator.parse(ListDocumentsQuerySchema, rawQuery);
    return this.service.list(query);
  }

  @Post()
  @Roles('SYSTEM_ADMIN')
  @HttpCode(HttpStatus.ACCEPTED)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 50 * 1024 * 1024 } }))
  public async upload(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body('title') title: string | undefined,
    @Body('machineModel') machineModel: string | undefined,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: Request
  ): Promise<KnowledgeDocumentDto> {
    if (file === undefined || !title?.trim() || !machineModel?.trim()) {
      throw new AppException({
        code: 'VALIDATION_FAILED',
        message: 'PDF file, title, and machineModel are required.',
        httpStatus: HttpStatus.BAD_REQUEST
      });
    }
    return this.service.upload({
      title: title.trim(),
      machineModel: machineModel.trim(),
      buffer: file.buffer,
      actorUserId: actor.id,
      ipAddress: req.ip ?? null
    });
  }

  @Get(':id/download-url')
  public async downloadUrl(@Param('id') rawId: string): Promise<SignedUrlResponse> {
    return this.service.getDownloadUrl(this.validator.parse(UuidSchema, rawId));
  }
}

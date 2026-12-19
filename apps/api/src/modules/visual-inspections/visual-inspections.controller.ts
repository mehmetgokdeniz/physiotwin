import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { z } from 'zod';
import {
  ListVisualInspectionsQuerySchema,
  type PaginatedResponse,
  type VisualInspectionDto
} from '@physiotwin/shared';
import { AppException } from '../../common/app-exception';
import { ZodValidationHelper } from '../../common/validation/zod-validation.helper';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { VisualInspectionsService } from './visual-inspections.service';

const UuidSchema = z.string().uuid();

@Controller('api/v1/machines/:id/visual-inspections')
@UseGuards(JwtAuthGuard)
export class VisualInspectionsController {
  constructor(
    private readonly service: VisualInspectionsService,
    private readonly validator: ZodValidationHelper
  ) {}

  @Post()
  @UseInterceptors(FileInterceptor('image', { limits: { fileSize: 10 * 1024 * 1024 } }))
  public async inspect(
    @Param('id') rawId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body('componentId') rawComponentId?: string
  ): Promise<VisualInspectionDto> {
    const id = this.validator.parse(UuidSchema, rawId);
    if (file === undefined) {
      throw new AppException({
        code: 'VALIDATION_FAILED',
        message: 'A JPEG or PNG file field named "image" is required.',
        httpStatus: HttpStatus.BAD_REQUEST
      });
    }
    const componentId =
      rawComponentId !== undefined && rawComponentId.length > 0
        ? this.validator.parse(UuidSchema, rawComponentId)
        : null;
    return this.service.inspect(id, file.buffer, componentId);
  }

  @Get()
  public async list(
    @Param('id') rawId: string,
    @Query() rawQuery: Record<string, unknown>
  ): Promise<PaginatedResponse<VisualInspectionDto>> {
    const id = this.validator.parse(UuidSchema, rawId);
    const query = this.validator.parse(ListVisualInspectionsQuerySchema, rawQuery);
    return this.service.list(id, query);
  }
}

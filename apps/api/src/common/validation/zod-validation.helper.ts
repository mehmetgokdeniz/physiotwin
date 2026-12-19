import { HttpStatus, Injectable } from '@nestjs/common';
import type { ZodType, ZodTypeDef } from 'zod';
import { AppException } from '../app-exception';

@Injectable()
export class ZodValidationHelper {
  public parse<TOutput>(schema: ZodType<TOutput, ZodTypeDef, unknown>, payload: unknown): TOutput {
    const result = schema.safeParse(payload);
    if (!result.success) {
      throw new AppException({
        code: 'VALIDATION_FAILED',
        message: 'Request validation failed. Check the highlighted fields.',
        httpStatus: HttpStatus.BAD_REQUEST,
        details: result.error.issues.map((issue) => ({
          field: issue.path.join('.') || 'body',
          issue: issue.message
        }))
      });
    }
    return result.data;
  }
}

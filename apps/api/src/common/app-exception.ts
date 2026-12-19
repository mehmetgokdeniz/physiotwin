import { HttpException } from '@nestjs/common';
import type { ErrorCode, ErrorDetail } from '@physiotwin/shared';

export class AppException extends HttpException {
  public readonly code: ErrorCode;
  public readonly details?: ErrorDetail[];

  constructor(params: {
    code: ErrorCode;
    message: string;
    httpStatus: number;
    details?: ErrorDetail[];
  }) {
    super(params.message, params.httpStatus);
    this.code = params.code;
    if (params.details !== undefined) {
      this.details = params.details;
    }
  }
}

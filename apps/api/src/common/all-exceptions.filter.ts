import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import { buildErrorEnvelope, type ErrorCode } from '@physiotwin/shared';
import { AppException } from './app-exception';

function mapHttpStatusToErrorCode(status: number): ErrorCode {
  switch (status) {
    case HttpStatus.BAD_REQUEST:
      return 'VALIDATION_FAILED';
    case HttpStatus.UNAUTHORIZED:
      return 'AUTH_TOKEN_INVALID';
    case HttpStatus.FORBIDDEN:
      return 'RBAC_FORBIDDEN';
    case HttpStatus.NOT_FOUND:
      return 'RESOURCE_NOT_FOUND';
    case HttpStatus.CONFLICT:
      return 'CONFLICT_DUPLICATE';
    case HttpStatus.TOO_MANY_REQUESTS:
      return 'RATE_LIMIT_EXCEEDED';
    default:
      return 'SYSTEM_INTERNAL_ERROR';
  }
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  public catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const headerRequestId = request.headers['x-request-id'];
    const requestId =
      typeof headerRequestId === 'string' && headerRequestId.trim().length > 0
        ? headerRequestId.trim()
        : `req_${randomUUID()}`;

    response.setHeader('X-Request-Id', requestId);

    if (exception instanceof AppException) {
      const status = exception.getStatus();
      const body = buildErrorEnvelope({
        code: exception.code,
        message: exception.message,
        httpStatus: status,
        requestId,
        ...(exception.details !== undefined ? { details: exception.details } : {})
      });
      response.status(status).json(body);
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = buildErrorEnvelope({
        code: mapHttpStatusToErrorCode(status),
        message: exception.message,
        httpStatus: status,
        requestId
      });
      response.status(status).json(body);
      return;
    }

    // Never expose internal error messages or stack traces to callers.
    console.error('[UnhandledException]', requestId, exception);
    const body = buildErrorEnvelope({
      code: 'SYSTEM_INTERNAL_ERROR',
      message: 'An unexpected internal error occurred. Quote the request ID to support.',
      httpStatus: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId
    });
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(body);
  }
}

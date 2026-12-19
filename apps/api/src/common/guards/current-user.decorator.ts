import { createParamDecorator, ExecutionContext, HttpStatus } from '@nestjs/common';
import { AppException } from '../app-exception';
import type { AuthenticatedUser } from './roles.guard';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const req = ctx.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    if (req.user === undefined) {
      throw new AppException({
        code: 'AUTH_TOKEN_INVALID',
        message: 'Authentication token is invalid or revoked.',
        httpStatus: HttpStatus.UNAUTHORIZED
      });
    }
    return req.user;
  }
);

import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Injectable
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { UserRole } from '@physiotwin/shared';
import { AppException } from '../app-exception';
import { ROLES_KEY } from './roles.decorator';

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
  jti: string;
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  public canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass()
    ]);
    if (requiredRoles === undefined || requiredRoles.length === 0) {
      return true;
    }

    const req = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    const user = req.user;
    if (user === undefined) {
      throw new AppException({
        code: 'AUTH_TOKEN_INVALID',
        message: 'Authentication token is invalid or revoked.',
        httpStatus: HttpStatus.UNAUTHORIZED
      });
    }

    if (!requiredRoles.includes(user.role)) {
      throw new AppException({
        code: 'RBAC_FORBIDDEN',
        message: 'You do not have permission to perform this action.',
        httpStatus: HttpStatus.FORBIDDEN
      });
    }
    return true;
  }
}

import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Injectable
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRoleSchema } from '@physiotwin/shared';
import { AppException } from '../../common/app-exception';
import type { AuthenticatedUser } from '../../common/guards/roles.guard';
import { AppConfigService } from '../../config/app-config.service';

interface AccessTokenPayload {
  sub?: unknown;
  role?: unknown;
  jti?: unknown;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly config: AppConfigService
  ) {}

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<{
      headers: Record<string, string | string[] | undefined>;
      user?: AuthenticatedUser;
    }>();

    const authHeader = req.headers.authorization;
    if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      throw new AppException({
        code: 'AUTH_TOKEN_INVALID',
        message: 'Authentication token is invalid or revoked.',
        httpStatus: HttpStatus.UNAUTHORIZED
      });
    }

    const token = authHeader.slice('Bearer '.length).trim();
    try {
      const payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token, {
        secret: this.config.env.JWT_ACCESS_SECRET
      });
      const parsedRole = UserRoleSchema.safeParse(payload.role);
      if (
        typeof payload.sub !== 'string' ||
        typeof payload.jti !== 'string' ||
        !parsedRole.success
      ) {
        throw new Error('Malformed token claims');
      }
      req.user = {
        id: payload.sub,
        role: parsedRole.data,
        jti: payload.jti
      };
      return true;
    } catch (err: unknown) {
      const isExpired = err instanceof Error && err.name === 'TokenExpiredError';
      throw new AppException({
        code: isExpired ? 'AUTH_TOKEN_EXPIRED' : 'AUTH_TOKEN_INVALID',
        message: isExpired
          ? 'Your session has expired. Please refresh or sign in again.'
          : 'Authentication token is invalid or revoked.',
        httpStatus: HttpStatus.UNAUTHORIZED
      });
    }
  }
}

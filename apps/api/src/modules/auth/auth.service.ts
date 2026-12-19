import { HttpStatus, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import * as argon2 from 'argon2';
import type { LoginRequest, LoginResponse, UserProfileDto } from '@physiotwin/shared';
import { AppException } from '../../common/app-exception';
import { AppConfigService } from '../../config/app-config.service';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuthRateLimitService } from './auth-rate-limit.service';

export interface TokenRotationResult {
  accessToken: string;
  refreshToken: string;
}

export function hashRefreshToken(rawToken: string): string {
  return createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

function toUserProfile(user: {
  id: string;
  email: string;
  fullName: string;
  role: UserProfileDto['role'];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}): UserProfileDto {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString()
  };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: AppConfigService,
    private readonly auditService: AuditService,
    private readonly rateLimiter: AuthRateLimitService
  ) {}

  private async signAccessToken(userId: string, role: UserProfileDto['role']): Promise<string> {
    return this.jwtService.signAsync(
      { sub: userId, role, jti: randomUUID() },
      {
        secret: this.config.env.JWT_ACCESS_SECRET,
        expiresIn: this.config.env.JWT_ACCESS_TTL
      }
    );
  }

  private computeRefreshExpiry(): Date {
    const ms = this.config.env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000;
    return new Date(Date.now() + ms);
  }

  public async login(
    input: LoginRequest,
    ipAddress: string | null
  ): Promise<{ body: LoginResponse; refreshToken: string }> {
    const normalizedEmail = input.email.toLowerCase();
    const rateKey = `${ipAddress ?? 'unknown'}:${normalizedEmail}`;
    this.rateLimiter.checkAndIncrement(rateKey);

    const user = await this.prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (user === null) {
      throw new AppException({
        code: 'AUTH_INVALID_CREDENTIALS',
        message: 'Invalid email or password.',
        httpStatus: HttpStatus.UNAUTHORIZED
      });
    }

    const passwordOk = await argon2.verify(user.passwordHash, input.password);
    if (!passwordOk) {
      throw new AppException({
        code: 'AUTH_INVALID_CREDENTIALS',
        message: 'Invalid email or password.',
        httpStatus: HttpStatus.UNAUTHORIZED
      });
    }

    if (!user.isActive) {
      throw new AppException({
        code: 'AUTH_ACCOUNT_DISABLED',
        message: 'This account has been disabled. Contact a system administrator.',
        httpStatus: HttpStatus.FORBIDDEN
      });
    }

    this.rateLimiter.reset(rateKey);
    const refreshToken = randomBytes(64).toString('base64url');
    const accessToken = await this.signAccessToken(user.id, user.role);

    await this.prisma.$transaction(async (tx) => {
      await tx.refreshToken.create({
        data: {
          userId: user.id,
          familyId: randomUUID(),
          tokenHash: hashRefreshToken(refreshToken),
          expiresAt: this.computeRefreshExpiry()
        }
      });
      await this.auditService.record(
        { actorUserId: user.id, action: 'AUTH_LOGIN', entityType: 'user', entityId: user.id, ipAddress },
        tx
      );
    });

    return { body: { accessToken, user: toUserProfile(user) }, refreshToken };
  }

  public async refresh(rawRefreshToken: string, ipAddress: string | null): Promise<TokenRotationResult> {
    if (!rawRefreshToken) {
      throw new AppException({
        code: 'AUTH_TOKEN_INVALID',
        message: 'Authentication token is invalid or revoked.',
        httpStatus: HttpStatus.UNAUTHORIZED
      });
    }

    const tokenHash = hashRefreshToken(rawRefreshToken);
    const newRawToken = randomBytes(64).toString('base64url');

    const result = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.refreshToken.findUnique({
        where: { tokenHash },
        include: { user: true }
      });

      if (existing === null) {
        return { kind: 'INVALID' as const };
      }

      if (existing.revokedAt !== null) {
        await tx.refreshToken.updateMany({
          where: { familyId: existing.familyId, revokedAt: null },
          data: { revokedAt: new Date() }
        });
        await this.auditService.record(
          { actorUserId: existing.userId, action: 'AUTH_REFRESH_REUSE_DETECTED', entityType: 'user', entityId: existing.userId, ipAddress },
          tx
        );
        return { kind: 'REUSED' as const };
      }

      if (existing.expiresAt.getTime() <= Date.now() || !existing.user.isActive) {
        return { kind: 'INVALID' as const };
      }

      const revoked = await tx.refreshToken.updateMany({
        where: { id: existing.id, revokedAt: null },
        data: { revokedAt: new Date() }
      });
      if (revoked.count === 0) {
        await tx.refreshToken.updateMany({
          where: { familyId: existing.familyId, revokedAt: null },
          data: { revokedAt: new Date() }
        });
        return { kind: 'REUSED' as const };
      }

      await tx.refreshToken.create({
        data: {
          userId: existing.userId,
          familyId: existing.familyId,
          tokenHash: hashRefreshToken(newRawToken),
          expiresAt: this.computeRefreshExpiry()
        }
      });

      return { kind: 'OK' as const, userId: existing.userId, role: existing.user.role };
    });

    if (result.kind === 'REUSED') {
      throw new AppException({
        code: 'AUTH_REFRESH_REUSED',
        message: 'Session revoked due to suspicious token reuse. Please sign in again.',
        httpStatus: HttpStatus.UNAUTHORIZED
      });
    }
    if (result.kind === 'INVALID') {
      throw new AppException({
        code: 'AUTH_TOKEN_INVALID',
        message: 'Authentication token is invalid or revoked.',
        httpStatus: HttpStatus.UNAUTHORIZED
      });
    }

    const accessToken = await this.signAccessToken(result.userId, result.role);
    return { accessToken, refreshToken: newRawToken };
  }

  public async logout(rawRefreshToken: string | undefined, actorUserId: string): Promise<void> {
    if (!rawRefreshToken) {
      return;
    }
    const tokenHash = hashRefreshToken(rawRefreshToken);
    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.refreshToken.findUnique({ where: { tokenHash } });
      if (existing !== null) {
        await tx.refreshToken.updateMany({
          where: { familyId: existing.familyId, revokedAt: null },
          data: { revokedAt: new Date() }
        });
      }
      await this.auditService.record(
        { actorUserId, action: 'AUTH_LOGOUT', entityType: 'user', entityId: actorUserId },
        tx
      );
    });
  }

  public async getProfile(userId: string): Promise<UserProfileDto> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (user === null) {
      throw new AppException({
        code: 'RESOURCE_NOT_FOUND',
        message: 'User not found.',
        httpStatus: HttpStatus.NOT_FOUND
      });
    }
    return toUserProfile(user);
  }
}

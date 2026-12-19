import { describe, expect, it, vi } from 'vitest';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { AppConfigService } from '../../config/app-config.service';
import type { AuditService } from '../audit/audit.service';
import type { PrismaService } from '../prisma/prisma.service';
import { AuthRateLimitService } from './auth-rate-limit.service';
import { AuthService, hashRefreshToken } from './auth.service';

const BASE_ENV: Record<string, string> = {
  NODE_ENV: 'test',
  APP_PORT: '3000',
  WEB_URL: 'http://localhost:5173',
  CORS_ALLOWED_ORIGINS: 'http://localhost:5173',
  FX_USD_TO_TRY: '35.0',
  FX_USD_TO_EUR: '0.92',
  DATABASE_URL: 'postgresql://u:p@localhost:5432/physiotwin',
  REDIS_URL: 'redis://localhost:6379',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
  AI_ENGINE_URL: 'http://localhost:8000',
  INTERNAL_SERVICE_KEY: 'c'.repeat(32),
  MQTT_BROKER_URL: 'mqtts://localhost:8883',
  MQTT_USERNAME: 'api',
  MQTT_PASSWORD: 'pw',
  MINIO_ENDPOINT: 'localhost',
  MINIO_ACCESS_KEY: 'k',
  MINIO_SECRET_KEY: 's'
};

interface MockTokenRow {
  id: string;
  userId: string;
  familyId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
}

describe('AuthService & AuthRateLimitService', () => {
  it('enforces brute-force rate limit after 5 attempts', () => {
    const limiter = new AuthRateLimitService();
    const now = 1_000_000;
    for (let i = 0; i < 5; i += 1) {
      limiter.checkAndIncrement('127.0.0.1:admin@local', now);
    }
    expect(() => limiter.checkAndIncrement('127.0.0.1:admin@local', now)).toThrow(
      /Too many authentication attempts/
    );
    // Reset after window expires
    expect(() => limiter.checkAndIncrement('127.0.0.1:admin@local', now + 61_000)).not.toThrow();
  });

  it('logs in, rotates refresh token, and revokes entire family on replay attack', async () => {
    const passwordHash = await argon2.hash('StrongPass123!', {
      type: argon2.argon2id,
      memoryCost: 16384,
      timeCost: 2,
      parallelism: 1
    });
    const user = {
      id: '11111111-1111-4111-8111-111111111111',
      email: 'eng@physiotwin.local',
      fullName: 'Engineer',
      passwordHash,
      role: 'MAINTENANCE_ENGINEER' as const,
      isActive: true,
      createdAt: new Date('2026-12-19T10:00:00.000Z'),
      updatedAt: new Date('2026-12-19T10:00:00.000Z')
    };

    const tokens: MockTokenRow[] = [];
    const auditRecord = vi.fn().mockResolvedValue(undefined);

    const mockTx = {
      refreshToken: {
        create: vi.fn(async ({ data }: { data: Omit<MockTokenRow, 'id' | 'revokedAt'> }) => {
          const row: MockTokenRow = {
            id: `tok_${tokens.length + 1}`,
            revokedAt: null,
            ...data
          };
          tokens.push(row);
          return row;
        }),
        findUnique: vi.fn(async ({ where }: { where: { tokenHash: string } }) => {
          const found = tokens.find((t) => t.tokenHash === where.tokenHash);
          return found !== undefined ? { ...found, user } : null;
        }),
        updateMany: vi.fn(
          async ({
            where,
            data
          }: {
            where: { id?: string; familyId?: string; revokedAt?: null };
            data: { revokedAt: Date };
          }) => {
            let count = 0;
            for (const row of tokens) {
              const idMatch = where.id === undefined || row.id === where.id;
              const famMatch = where.familyId === undefined || row.familyId === where.familyId;
              const revMatch = where.revokedAt !== null || row.revokedAt === null;
              if (idMatch && famMatch && revMatch) {
                row.revokedAt = data.revokedAt;
                count += 1;
              }
            }
            return { count };
          }
        )
      }
    };

    const mockPrisma = {
      user: { findUnique: vi.fn(async () => user) },
      $transaction: vi.fn(async (cb: (tx: typeof mockTx) => Promise<unknown>) => cb(mockTx))
    } as unknown as PrismaService;

    const authService = new AuthService(
      mockPrisma,
      new JwtService({}),
      new AppConfigService(BASE_ENV),
      { record: auditRecord } as unknown as AuditService,
      new AuthRateLimitService()
    );

    // 1. Login
    const loginRes = await authService.login(
      { email: user.email, password: 'StrongPass123!' },
      '10.0.0.1'
    );
    expect(loginRes.body.user.email).toBe(user.email);
    expect(JSON.stringify(loginRes.body)).not.toContain('passwordHash');
    expect(tokens).toHaveLength(1);

    // 2. Refresh rotation
    const firstRefresh = loginRes.refreshToken;
    const rotated = await authService.refresh(firstRefresh, '10.0.0.1');
    expect(rotated.accessToken.length).toBeGreaterThan(20);
    expect(rotated.refreshToken).not.toBe(firstRefresh);
    expect(tokens).toHaveLength(2);
    expect(tokens[0]?.revokedAt).not.toBeNull();
    expect(tokens[1]?.revokedAt).toBeNull();
    expect(tokens[1]?.familyId).toBe(tokens[0]?.familyId);

    // 3. Replay old revoked token -> revokes ENTIRE family!
    await expect(authService.refresh(firstRefresh, '10.0.0.2')).rejects.toThrow(
      /suspicious token reuse/
    );
    expect(tokens[1]?.revokedAt).not.toBeNull();
    expect(auditRecord).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'AUTH_REFRESH_REUSE_DETECTED' }),
      mockTx
    );
    expect(hashRefreshToken(firstRefresh)).toHaveLength(64);
  });
});

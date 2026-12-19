import { describe, expect, it, vi } from 'vitest';
import type { AuditService } from '../audit/audit.service';
import type { PrismaService } from '../prisma/prisma.service';
import { UsersService } from './users.service';

describe('UsersService', () => {
  it('prevents demoting or disabling the last active SYSTEM_ADMIN', async () => {
    const adminUser = {
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      email: 'admin@physiotwin.local',
      fullName: 'Root Admin',
      passwordHash: 'hash',
      role: 'SYSTEM_ADMIN' as const,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const mockTx = {
      user: {
        findUnique: vi.fn(async () => adminUser),
        count: vi.fn(async () => 1),
        update: vi.fn()
      }
    };
    const mockPrisma = {
      $transaction: vi.fn(async (cb: (tx: typeof mockTx) => Promise<unknown>) => cb(mockTx))
    } as unknown as PrismaService;
    const audit = { record: vi.fn() } as unknown as AuditService;
    const service = new UsersService(mockPrisma, audit);

    await expect(
      service.update(adminUser.id, { isActive: false }, adminUser.id, '127.0.0.1')
    ).rejects.toThrow(/last active SYSTEM_ADMIN/);

    await expect(
      service.update(adminUser.id, { role: 'FIELD_TECHNICIAN' }, adminUser.id, '127.0.0.1')
    ).rejects.toThrow(/last active SYSTEM_ADMIN/);

    expect(mockTx.user.update).not.toHaveBeenCalled();
  });

  it('rejects duplicate email creation with CONFLICT_DUPLICATE', async () => {
    const mockPrisma = {
      user: { findUnique: vi.fn(async () => ({ id: 'existing' })) }
    } as unknown as PrismaService;
    const service = new UsersService(mockPrisma, { record: vi.fn() } as unknown as AuditService);

    await expect(
      service.create(
        {
          email: 'dup@physiotwin.local',
          fullName: 'Dup User',
          password: 'ValidPassword123!',
          role: 'FIELD_TECHNICIAN'
        },
        'actor',
        null
      )
    ).rejects.toThrow(/same email already exists/);
  });
});

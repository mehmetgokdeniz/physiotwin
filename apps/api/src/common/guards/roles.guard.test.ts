import { describe, expect, it } from 'vitest';
import type { ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import type { UserRole } from '@physiotwin/shared';
import { RolesGuard } from '../../common/guards/roles.guard';

function mockContext(role: UserRole | undefined): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => (role !== undefined ? { user: { id: 'u1', role, jti: 'j1' } } : {})
    })
  } as unknown as ExecutionContext;
}

describe('RolesGuard RBAC Matrix', () => {
  it('blocks FIELD_TECHNICIAN from ENGINEER and SYSTEM_ADMIN endpoints', () => {
    const reflector = {
      getAllAndOverride: () => ['MAINTENANCE_ENGINEER', 'SYSTEM_ADMIN']
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(() => guard.canActivate(mockContext('FIELD_TECHNICIAN'))).toThrow(/permission/);
    expect(guard.canActivate(mockContext('MAINTENANCE_ENGINEER'))).toBe(true);
    expect(guard.canActivate(mockContext('SYSTEM_ADMIN'))).toBe(true);
  });

  it('blocks unauthenticated callers on protected endpoints', () => {
    const reflector = {
      getAllAndOverride: () => ['SYSTEM_ADMIN']
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(() => guard.canActivate(mockContext(undefined))).toThrow(/invalid or revoked/);
    expect(() => guard.canActivate(mockContext('MAINTENANCE_ENGINEER'))).toThrow(/permission/);
    expect(guard.canActivate(mockContext('SYSTEM_ADMIN'))).toBe(true);
  });
});

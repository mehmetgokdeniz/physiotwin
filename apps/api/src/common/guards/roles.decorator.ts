import { SetMetadata } from '@nestjs/common';
import type { UserRole } from '@physiotwin/shared';

export const ROLES_KEY = 'physiotwin_roles';
export const Roles = (...roles: UserRole[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);

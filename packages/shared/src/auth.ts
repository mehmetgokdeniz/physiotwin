import { z } from 'zod';
import { UserRoleSchema } from './enums.js';

export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});
export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;

export const LoginRequestSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(1).max(200)
});
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const UserProfileDtoSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  fullName: z.string().min(1).max(160),
  role: UserRoleSchema,
  isActive: z.boolean(),
  createdAt: z.string().datetime({ offset: false }),
  updatedAt: z.string().datetime({ offset: false })
});
export type UserProfileDto = z.infer<typeof UserProfileDtoSchema>;

export const UserSummaryDtoSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  fullName: z.string().min(1).max(160),
  role: UserRoleSchema,
  isActive: z.boolean()
});
export type UserSummaryDto = z.infer<typeof UserSummaryDtoSchema>;

export const LoginResponseSchema = z.object({
  accessToken: z.string().min(1),
  user: UserProfileDtoSchema
});
export type LoginResponse = z.infer<typeof LoginResponseSchema>;

export const RefreshResponseSchema = z.object({
  accessToken: z.string().min(1)
});
export type RefreshResponse = z.infer<typeof RefreshResponseSchema>;

export const CreateUserRequestSchema = z.object({
  email: z.string().trim().email().max(255),
  fullName: z.string().trim().min(2).max(160),
  password: z.string().min(12).max(200),
  role: UserRoleSchema
});
export type CreateUserRequest = z.infer<typeof CreateUserRequestSchema>;

export const UpdateUserRequestSchema = z
  .object({
    fullName: z.string().trim().min(2).max(160).optional(),
    role: UserRoleSchema.optional(),
    isActive: z.boolean().optional()
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update'
  });
export type UpdateUserRequest = z.infer<typeof UpdateUserRequestSchema>;

export const ListUsersQuerySchema = PaginationQuerySchema.extend({
  role: UserRoleSchema.optional()
});
export type ListUsersQuery = z.infer<typeof ListUsersQuerySchema>;

export const AuditLogDtoSchema = z.object({
  id: z.string().uuid(),
  actorUserId: z.string().uuid().nullable(),
  action: z.string().min(1).max(80),
  entityType: z.string().min(1).max(64),
  entityId: z.string().uuid().nullable(),
  metadataJson: z.record(z.unknown()),
  ipAddress: z.string().max(64).nullable(),
  createdAt: z.string().datetime({ offset: false })
});
export type AuditLogDto = z.infer<typeof AuditLogDtoSchema>;

export const ListAuditLogsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  actorId: z.string().uuid().optional(),
  action: z.string().trim().min(1).max(80).optional(),
  from: z.string().datetime({ offset: false }).optional(),
  to: z.string().datetime({ offset: false }).optional()
});
export type ListAuditLogsQuery = z.infer<typeof ListAuditLogsQuerySchema>;

export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}

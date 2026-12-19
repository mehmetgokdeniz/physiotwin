import { HttpStatus, Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import * as argon2 from 'argon2';
import type {
  CreateUserRequest,
  ListUsersQuery,
  PaginatedResponse,
  UpdateUserRequest,
  UserProfileDto,
  UserSummaryDto
} from '@physiotwin/shared';
import { AppException } from '../../common/app-exception';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 4
} as const;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService
  ) {}

  public async list(query: ListUsersQuery): Promise<PaginatedResponse<UserSummaryDto>> {
    const where: Prisma.UserWhereInput = {
      ...(query.role !== undefined ? { role: query.role } : {})
    };
    const skip = (query.page - 1) * query.limit;
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit,
        select: { id: true, email: true, fullName: true, role: true, isActive: true }
      }),
      this.prisma.user.count({ where })
    ]);
    return { items: rows, page: query.page, limit: query.limit, total };
  }

  public async create(
    input: CreateUserRequest,
    actorUserId: string,
    ipAddress: string | null
  ): Promise<UserProfileDto> {
    const normalizedEmail = input.email.toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing !== null) {
      throw new AppException({
        code: 'CONFLICT_DUPLICATE',
        message: 'A user with the same email already exists.',
        httpStatus: HttpStatus.CONFLICT
      });
    }

    const passwordHash = await argon2.hash(input.password, ARGON2_OPTIONS);
    const created = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: normalizedEmail,
          fullName: input.fullName,
          passwordHash,
          role: input.role,
          isActive: true
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          isActive: true,
          createdAt: true,
          updatedAt: true
        }
      });
      await this.auditService.record(
        {
          actorUserId,
          action: 'USER_CREATED',
          entityType: 'user',
          entityId: user.id,
          metadata: { role: user.role },
          ipAddress
        },
        tx
      );
      return user;
    });

    return {
      ...created,
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString()
    };
  }

  public async update(
    targetUserId: string,
    input: UpdateUserRequest,
    actorUserId: string,
    ipAddress: string | null
  ): Promise<UserProfileDto> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const target = await tx.user.findUnique({ where: { id: targetUserId } });
      if (target === null) {
        throw new AppException({
          code: 'RESOURCE_NOT_FOUND',
          message: 'User not found.',
          httpStatus: HttpStatus.NOT_FOUND
        });
      }

      const willLoseAdmin =
        target.role === 'SYSTEM_ADMIN' &&
        target.isActive &&
        ((input.role !== undefined && input.role !== 'SYSTEM_ADMIN') ||
          input.isActive === false);

      if (willLoseAdmin) {
        const activeAdmins = await tx.user.count({
          where: { role: 'SYSTEM_ADMIN', isActive: true }
        });
        if (activeAdmins <= 1) {
          throw new AppException({
            code: 'RBAC_FORBIDDEN',
            message: 'Cannot demote or disable the last active SYSTEM_ADMIN.',
            httpStatus: HttpStatus.FORBIDDEN
          });
        }
      }

      const user = await tx.user.update({
        where: { id: targetUserId },
        data: {
          ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
          ...(input.role !== undefined ? { role: input.role } : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {})
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          isActive: true,
          createdAt: true,
          updatedAt: true
        }
      });

      await this.auditService.record(
        {
          actorUserId,
          action: 'USER_UPDATED',
          entityType: 'user',
          entityId: user.id,
          metadata: { role: user.role, isActive: user.isActive },
          ipAddress
        },
        tx
      );
      return user;
    });

    return {
      ...updated,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString()
    };
  }
}

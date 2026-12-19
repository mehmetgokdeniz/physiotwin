import { HttpStatus, Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type {
  KnowledgeDocumentDto,
  ListDocumentsQuery,
  PaginatedResponse,
  SignedUrlResponse
} from '@physiotwin/shared';
import { AppException } from '../../common/app-exception';
import { AppConfigService } from '../../config/app-config.service';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class KnowledgeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly config: AppConfigService,
    private readonly auditService: AuditService
  ) {}

  public async list(query: ListDocumentsQuery): Promise<PaginatedResponse<KnowledgeDocumentDto>> {
    const where: Prisma.KnowledgeDocumentWhereInput = {
      ...(query.machineModel !== undefined ? { machineModel: query.machineModel } : {}),
      ...(query.status !== undefined ? { status: query.status } : {})
    };
    const skip = (query.page - 1) * query.limit;
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.knowledgeDocument.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit
      }),
      this.prisma.knowledgeDocument.count({ where })
    ]);
    return {
      items: rows.map((r) => ({
        id: r.id,
        title: r.title,
        machineModel: r.machineModel,
        storageKey: r.storageKey,
        checksumSha256: r.checksumSha256,
        pageCount: r.pageCount,
        nodeCount: r.nodeCount,
        status: r.status,
        errorMessage: r.errorMessage,
        uploadedByUserId: r.uploadedByUserId,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString()
      })),
      page: query.page,
      limit: query.limit,
      total
    };
  }

  public async upload(params: {
    title: string;
    machineModel: string;
    buffer: Buffer;
    actorUserId: string;
    ipAddress: string | null;
  }): Promise<KnowledgeDocumentDto> {
    const uploaded = await this.storage.uploadValidated({
      bucket: this.config.env.MINIO_BUCKET_MANUALS,
      prefix: `manuals/${params.machineModel}`,
      buffer: params.buffer,
      kind: 'pdf'
    });

    const existing = await this.prisma.knowledgeDocument.findFirst({
      where: { machineModel: params.machineModel, checksumSha256: uploaded.checksumSha256 }
    });
    if (existing !== null) {
      throw new AppException({
        code: 'CONFLICT_DUPLICATE',
        message: 'This manual PDF is already uploaded for the specified machine model.',
        httpStatus: HttpStatus.CONFLICT
      });
    }

    const doc = await this.prisma.$transaction(async (tx) => {
      const created = await tx.knowledgeDocument.create({
        data: {
          title: params.title,
          machineModel: params.machineModel,
          storageKey: uploaded.storageKey,
          checksumSha256: uploaded.checksumSha256,
          status: 'UPLOADED',
          uploadedByUserId: params.actorUserId
        }
      });
      await this.auditService.record(
        {
          actorUserId: params.actorUserId,
          action: 'KNOWLEDGE_DOCUMENT_UPLOADED',
          entityType: 'knowledge_document',
          entityId: created.id,
          ipAddress: params.ipAddress
        },
        tx
      );
      return created;
    });

    return {
      id: doc.id,
      title: doc.title,
      machineModel: doc.machineModel,
      storageKey: doc.storageKey,
      checksumSha256: doc.checksumSha256,
      pageCount: doc.pageCount,
      nodeCount: doc.nodeCount,
      status: doc.status,
      errorMessage: doc.errorMessage,
      uploadedByUserId: doc.uploadedByUserId,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString()
    };
  }

  public async getDownloadUrl(id: string): Promise<SignedUrlResponse> {
    const doc = await this.prisma.knowledgeDocument.findUnique({ where: { id } });
    if (doc === null) {
      throw new AppException({
        code: 'DOCUMENT_NOT_FOUND',
        message: 'Knowledge document not found.',
        httpStatus: HttpStatus.NOT_FOUND
      });
    }
    return this.storage.getSignedReadUrl(this.config.env.MINIO_BUCKET_MANUALS, doc.storageKey);
  }
}

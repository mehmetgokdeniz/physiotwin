import { Injectable } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import * as Minio from 'minio';
import type { SignedUrlResponse } from '@physiotwin/shared';
import { AppConfigService } from '../../config/app-config.service';
import { validateMagicBytes, type SupportedUploadKind } from '../../common/upload/magic-bytes';

export const PRESIGNED_GET_TTL_SECONDS = 300;

export interface UploadObjectResult {
  storageKey: string;
  checksumSha256: string;
  contentType: string;
}

@Injectable()
export class StorageService {
  private readonly client: Minio.Client;

  constructor(private readonly config: AppConfigService) {
    this.client = new Minio.Client({
      endPoint: this.config.env.MINIO_ENDPOINT,
      port: this.config.env.MINIO_PORT,
      useSSL: this.config.env.MINIO_USE_SSL,
      accessKey: this.config.env.MINIO_ACCESS_KEY,
      secretKey: this.config.env.MINIO_SECRET_KEY
    });
  }

  public async uploadValidated(params: {
    bucket: string;
    prefix: string;
    buffer: Buffer;
    kind: SupportedUploadKind;
  }): Promise<UploadObjectResult> {
    const validated = validateMagicBytes(params.buffer, params.kind);
    const storageKey = `${params.prefix}/${randomUUID()}${validated.extension}`;
    const checksumSha256 = createHash('sha256').update(params.buffer).digest('hex');

    await this.client.putObject(params.bucket, storageKey, params.buffer, params.buffer.length, {
      'Content-Type': validated.contentType
    });

    return { storageKey, checksumSha256, contentType: validated.contentType };
  }

  public async getSignedReadUrl(bucket: string, storageKey: string): Promise<SignedUrlResponse> {
    const url = await this.client.presignedGetObject(
      bucket,
      storageKey,
      PRESIGNED_GET_TTL_SECONDS
    );
    return { url, expiresInSeconds: PRESIGNED_GET_TTL_SECONDS };
  }

  public async removeObject(bucket: string, storageKey: string): Promise<void> {
    await this.client.removeObject(bucket, storageKey);
  }
}

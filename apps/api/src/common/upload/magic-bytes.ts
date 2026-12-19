import { HttpStatus } from '@nestjs/common';
import { AppException } from '../app-exception';

export type SupportedUploadKind = 'glb' | 'pdf' | 'image';

const MAX_SIZE_BYTES: Record<SupportedUploadKind, number> = {
  glb: 50 * 1024 * 1024,
  pdf: 50 * 1024 * 1024,
  image: 10 * 1024 * 1024
};

export interface ValidatedUpload {
  extension: string;
  contentType: string;
}

export function validateMagicBytes(
  buffer: Buffer,
  kind: SupportedUploadKind
): ValidatedUpload {
  const maxBytes = MAX_SIZE_BYTES[kind];
  if (buffer.length === 0) {
    throw new AppException({
      code: 'UPLOAD_UNSUPPORTED_MIME',
      message: 'Uploaded file is empty.',
      httpStatus: HttpStatus.UNSUPPORTED_MEDIA_TYPE
    });
  }
  if (buffer.length > maxBytes) {
    throw new AppException({
      code: 'UPLOAD_FILE_TOO_LARGE',
      message: `Uploaded file exceeds the maximum allowed size of ${Math.round(maxBytes / (1024 * 1024))} MB.`,
      httpStatus: HttpStatus.PAYLOAD_TOO_LARGE
    });
  }

  if (kind === 'glb') {
    // Binary glTF (.glb) starts with ASCII magic 'glTF' (0x67, 0x6C, 0x54, 0x46)
    if (
      buffer.length >= 12 &&
      buffer[0] === 0x67 &&
      buffer[1] === 0x6c &&
      buffer[2] === 0x54 &&
      buffer[3] === 0x46
    ) {
      return { extension: '.glb', contentType: 'model/gltf-binary' };
    }
    throw new AppException({
      code: 'UPLOAD_UNSUPPORTED_MIME',
      message: 'Unsupported file format. Only valid binary glTF (.glb) models are accepted.',
      httpStatus: HttpStatus.UNSUPPORTED_MEDIA_TYPE
    });
  }

  if (kind === 'pdf') {
    // PDF header: '%PDF-'
    if (buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
      return { extension: '.pdf', contentType: 'application/pdf' };
    }
    throw new AppException({
      code: 'UPLOAD_UNSUPPORTED_MIME',
      message: 'Unsupported file format. Only valid PDF documents are accepted.',
      httpStatus: HttpStatus.UNSUPPORTED_MEDIA_TYPE
    });
  }

  // Image: PNG or JPEG magic bytes
  const isPng =
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isJpeg =
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;

  if (isPng) {
    return { extension: '.png', contentType: 'image/png' };
  }
  if (isJpeg) {
    return { extension: '.jpg', contentType: 'image/jpeg' };
  }
  throw new AppException({
    code: 'UPLOAD_UNSUPPORTED_MIME',
    message: 'Unsupported file format. Only valid PNG or JPEG images are accepted.',
    httpStatus: HttpStatus.UNSUPPORTED_MEDIA_TYPE
  });
}

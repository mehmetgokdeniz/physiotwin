import { describe, expect, it } from 'vitest';
import { validateMagicBytes } from '../../common/upload/magic-bytes';
import { PRESIGNED_GET_TTL_SECONDS } from '../storage/storage.service';

describe('VisualInspection upload & TTL guardrails', () => {
  it('enforces magic-byte validation on visual frames and 300s signed URL TTL', () => {
    expect(() => validateMagicBytes(Buffer.from('<html>bad</html>'), 'image')).toThrow();
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    expect(validateMagicBytes(validPng, 'image').contentType).toBe('image/png');
    expect(PRESIGNED_GET_TTL_SECONDS).toBe(300);
  });
});

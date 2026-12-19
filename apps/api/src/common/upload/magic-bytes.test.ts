import { describe, expect, it } from 'vitest';
import { validateMagicBytes } from './magic-bytes';

describe('validateMagicBytes', () => {
  it('accepts genuine glTF binary (.glb) and rejects disguised .exe', () => {
    const validGlb = Buffer.from('glTF\x02\x00\x00\x00\x20\x00\x00\x00', 'binary');
    expect(validateMagicBytes(validGlb, 'glb')).toEqual({
      extension: '.glb',
      contentType: 'model/gltf-binary'
    });

    const fakeExe = Buffer.from('MZ\x90\x00\x03\x00\x00\x00\x04\x00\x00\x00', 'binary');
    expect(() => validateMagicBytes(fakeExe, 'glb')).toThrow(/binary glTF/);
  });

  it('accepts genuine PDF and rejects spoofed HTML', () => {
    const validPdf = Buffer.from('%PDF-1.7\n1 0 obj', 'ascii');
    expect(validateMagicBytes(validPdf, 'pdf')).toEqual({
      extension: '.pdf',
      contentType: 'application/pdf'
    });

    const fakeHtml = Buffer.from('<html><script>alert(1)</script></html>', 'ascii');
    expect(() => validateMagicBytes(fakeHtml, 'pdf')).toThrow(/PDF documents/);
  });

  it('accepts PNG and JPEG headers and rejects invalid bytes', () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
    expect(validateMagicBytes(png, 'image').contentType).toBe('image/png');
    expect(validateMagicBytes(jpg, 'image').contentType).toBe('image/jpeg');
    expect(() => validateMagicBytes(Buffer.from('not-an-image'), 'image')).toThrow(
      /PNG or JPEG/
    );
  });

  it('rejects oversized uploads exceeding 10 MB for images', () => {
    const tooBig = Buffer.alloc(10 * 1024 * 1024 + 1, 0xff);
    tooBig[0] = 0xff;
    tooBig[1] = 0xd8;
    tooBig[2] = 0xff;
    expect(() => validateMagicBytes(tooBig, 'image')).toThrow(/10 MB/);
  });
});

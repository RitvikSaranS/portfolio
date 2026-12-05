import { describe, expect, it } from 'vitest';
import { PREVIEW_TTL_MS, signPreviewToken, verifyPreviewToken } from './preview-token.js';

const secret = 'a'.repeat(32);
const subject = { entity: 'post' as const, id: 7, version: 0 };
const now = Date.UTC(2026, 11, 5);
const token = signPreviewToken(secret, subject, now + PREVIEW_TTL_MS);

describe('preview tokens', () => {
  it('accepts a token for the same item before it expires', () => {
    expect(verifyPreviewToken(secret, subject, token, now)).toBe(true);
  });

  it('rejects an expired token', () => {
    expect(verifyPreviewToken(secret, subject, token, now + PREVIEW_TTL_MS)).toBe(false);
  });

  it('rejects a token for another item, entity or preview version', () => {
    expect(verifyPreviewToken(secret, { ...subject, id: 8 }, token, now)).toBe(false);
    expect(verifyPreviewToken(secret, { ...subject, entity: 'project' }, token, now)).toBe(false);
    expect(verifyPreviewToken(secret, { ...subject, version: 1 }, token, now)).toBe(false);
  });

  it('rejects a changed expiry or a different secret', () => {
    const [, sig] = token.split('.');
    expect(verifyPreviewToken(secret, subject, `${now + 2 * PREVIEW_TTL_MS}.${sig}`, now)).toBe(
      false,
    );
    expect(verifyPreviewToken('b'.repeat(32), subject, token, now)).toBe(false);
    expect(verifyPreviewToken(secret, subject, 'garbage', now)).toBe(false);
  });
});

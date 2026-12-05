import { createHmac, timingSafeEqual } from 'node:crypto';
import type { PreviewEntity } from '@portfolio/shared';

export const PREVIEW_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface PreviewSubject {
  entity: PreviewEntity;
  id: number;
  /** The item's previewVersion: bumping it invalidates every token signed before. */
  version: number;
}

function signature(secret: string, subject: PreviewSubject, expiresAt: number): string {
  return createHmac('sha256', secret)
    .update(`preview:${subject.entity}:${subject.id}:${subject.version}:${expiresAt}`)
    .digest('base64url');
}

/** "<expiry>.<hmac>". Needs no storage; changing any part breaks the signature. */
export function signPreviewToken(
  secret: string,
  subject: PreviewSubject,
  expiresAt: number,
): string {
  return `${expiresAt}.${signature(secret, subject, expiresAt)}`;
}

export function verifyPreviewToken(
  secret: string,
  subject: PreviewSubject,
  token: string,
  now: number,
): boolean {
  const [expiry, given] = token.split('.');
  const expiresAt = Number(expiry);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= now || !given) return false;
  const expected = Buffer.from(signature(secret, subject, expiresAt));
  const actual = Buffer.from(given);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

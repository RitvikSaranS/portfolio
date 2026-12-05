import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/** A random single-use confirmation token; only its SHA-256 is stored. */
export function newConfirmToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString('base64url');
  return { token, hash: hashConfirmToken(token) };
}

export function hashConfirmToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function unsubscribeSignature(secret: string, subscriberId: number): string {
  return createHmac('sha256', secret).update(`unsubscribe:${subscriberId}`).digest('base64url');
}

/** "<id>.<hmac>": stable per subscriber, so every email's link keeps working. */
export function unsubscribeToken(secret: string, subscriberId: number): string {
  return `${subscriberId}.${unsubscribeSignature(secret, subscriberId)}`;
}

/** The subscriber id, or null if the token was not signed by us. */
export function verifyUnsubscribeToken(secret: string, token: string): number | null {
  const [idPart, given] = token.split('.');
  const id = Number(idPart);
  if (!Number.isSafeInteger(id) || id <= 0 || !given) return null;
  const expected = Buffer.from(unsubscribeSignature(secret, id));
  const actual = Buffer.from(given);
  return expected.length === actual.length && timingSafeEqual(expected, actual) ? id : null;
}

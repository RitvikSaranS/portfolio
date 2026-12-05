import { describe, expect, it } from 'vitest';
import {
  hashConfirmToken,
  newConfirmToken,
  unsubscribeToken,
  verifyUnsubscribeToken,
} from './newsletter-tokens.js';

const secret = 'x'.repeat(32);

describe('newsletter tokens', () => {
  it('stores only a hash of the confirmation token', () => {
    const { token, hash } = newConfirmToken();
    expect(hash).not.toContain(token);
    expect(hashConfirmToken(token)).toBe(hash);
    expect(newConfirmToken().token).not.toBe(token);
  });

  it('verifies an unsubscribe token and returns the subscriber id', () => {
    expect(verifyUnsubscribeToken(secret, unsubscribeToken(secret, 42))).toBe(42);
  });

  it('rejects a token for another subscriber, another secret or garbage', () => {
    const [, signature] = unsubscribeToken(secret, 42).split('.');
    expect(verifyUnsubscribeToken(secret, `43.${signature}`)).toBeNull();
    expect(verifyUnsubscribeToken('y'.repeat(32), unsubscribeToken(secret, 42))).toBeNull();
    expect(verifyUnsubscribeToken(secret, 'nonsense')).toBeNull();
  });
});

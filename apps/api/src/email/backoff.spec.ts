import { describe, expect, it } from 'vitest';
import { RETRY_DELAYS_MS, nextAttemptAt } from './backoff.js';

describe('email retry backoff', () => {
  const now = new Date('2026-12-05T10:00:00Z');

  it('waits 1 m, 5 m, 30 m, 2 h and 12 h after each failure', () => {
    const waits = [1, 2, 3, 4, 5].map(
      (attempts) => nextAttemptAt(attempts, now)!.getTime() - now.getTime(),
    );
    expect(waits).toEqual(RETRY_DELAYS_MS);
    expect(waits.map((ms) => ms / 60_000)).toEqual([1, 5, 30, 120, 720]);
  });

  it('gives up after the first try plus five retries', () => {
    expect(nextAttemptAt(6, now)).toBeNull();
  });
});

const MINUTE = 60 * 1000;

/** Waits between attempts (spec 001, 7.5): 1 m, 5 m, 30 m, 2 h, 12 h, then give up. */
export const RETRY_DELAYS_MS = [1, 5, 30, 120, 720].map((minutes) => minutes * MINUTE);

/** When to try again after `attempts` failed tries, or null when it's time to give up. */
export function nextAttemptAt(attempts: number, now: Date): Date | null {
  const delay = RETRY_DELAYS_MS[attempts - 1];
  return delay === undefined ? null : new Date(now.getTime() + delay);
}

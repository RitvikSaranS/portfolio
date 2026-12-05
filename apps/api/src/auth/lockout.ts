import { LOCKOUT_DURATION_MS, LOCKOUT_MAX_FAILURES, LOCKOUT_WINDOW_MS } from './auth.constants.js';

export interface LockoutState {
  failedLogins: number;
  lastFailedAt: Date | null;
  lockedUntil: Date | null;
}

export function isLocked(state: Pick<LockoutState, 'lockedUntil'>, now: Date): boolean {
  return state.lockedUntil !== null && state.lockedUntil.getTime() > now.getTime();
}

/**
 * Counts a failed password. Failures more than 15 minutes apart start a new count;
 * the 5th failure in a row locks the account for 15 minutes.
 */
export function registerFailure(state: LockoutState, now: Date): LockoutState {
  const inWindow =
    state.lastFailedAt !== null && now.getTime() - state.lastFailedAt.getTime() < LOCKOUT_WINDOW_MS;
  const failedLogins = inWindow ? state.failedLogins + 1 : 1;
  if (failedLogins >= LOCKOUT_MAX_FAILURES) {
    return {
      failedLogins: 0,
      lastFailedAt: null,
      lockedUntil: new Date(now.getTime() + LOCKOUT_DURATION_MS),
    };
  }
  return { failedLogins, lastFailedAt: now, lockedUntil: null };
}

export const CLEARED_LOCKOUT: LockoutState = {
  failedLogins: 0,
  lastFailedAt: null,
  lockedUntil: null,
};

import { isLocked, registerFailure, type LockoutState } from './lockout.js';

const start = new Date('2026-12-05T10:00:00Z');
const at = (minutes: number) => new Date(start.getTime() + minutes * 60_000);
const clean: LockoutState = { failedLogins: 0, lastFailedAt: null, lockedUntil: null };

describe('lockout', () => {
  it('locks for 15 minutes on the 5th failure within 15 minutes', () => {
    let state = clean;
    for (let i = 0; i < 4; i++) {
      state = registerFailure(state, at(i));
      expect(state.lockedUntil).toBeNull();
    }
    state = registerFailure(state, at(4));
    expect(state.lockedUntil).toEqual(at(19));
    expect(isLocked(state, at(18))).toBe(true);
    expect(isLocked(state, at(19))).toBe(false);
  });

  it('starts a new count when failures are more than 15 minutes apart', () => {
    let state = clean;
    for (let i = 0; i < 4; i++) state = registerFailure(state, at(i));
    state = registerFailure(state, at(30));
    expect(state).toMatchObject({ failedLogins: 1, lockedUntil: null });
  });
});

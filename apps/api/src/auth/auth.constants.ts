const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

/** Session lifetime (spec 001, 11.4). */
export const SESSION_IDLE_MS = 7 * DAY;
export const SESSION_ABSOLUTE_MS = 30 * DAY;
/** lastSeenAt is written at most this often, to keep reads cheap. */
export const SESSION_TOUCH_MS = MINUTE;

/** Password lockout (spec 001, 11.3). */
export const LOCKOUT_MAX_FAILURES = 5;
export const LOCKOUT_WINDOW_MS = 15 * MINUTE;
export const LOCKOUT_DURATION_MS = 15 * MINUTE;

/** The Google sign-in round trip must finish within this time. */
export const OAUTH_FLOW_MS = 10 * MINUTE;

/**
 * Cookie names. On HTTPS the __Host- prefix makes the browser enforce Secure,
 * Path=/ and no Domain, so no subdomain can set or read them.
 */
export function cookieNames(secure: boolean) {
  const prefix = secure ? '__Host-' : '';
  return { session: `${prefix}session`, oauthFlow: `${prefix}oauth-flow` };
}

import { z } from 'zod';

/**
 * Every environment variable the API reads, validated once at startup.
 * The app refuses to boot with a clear message instead of failing later.
 */
export const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.url(),
  /** The public website origin. Used for origin checks, redirects, cookies and links in emails. */
  SITE_ORIGIN: z
    .url()
    .default('http://localhost:3001')
    .transform((value) => new URL(value).origin),
  /** Signs short-lived cookies (the Google sign-in flow). */
  COOKIE_SECRET: z.string().min(32, 'COOKIE_SECRET must be at least 32 characters'),
  /** Google sign-in. Leave the id or secret empty to offer password sign-in only. */
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  /** Defaults to {SITE_ORIGIN}/api/auth/google/callback. */
  GOOGLE_REDIRECT_URI: z.url().optional(),
  /** Express "trust proxy": which hops may set X-Forwarded-For (the website server, a load balancer). */
  TRUST_PROXY: z.string().default('loopback'),
  /** Rate limits are on unless explicitly turned off (some e2e suites do). */
  RATE_LIMIT_ENABLED: z.stringbool().default(true),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    throw new Error(`Invalid environment configuration:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

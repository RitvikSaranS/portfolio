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
  /** S3 for images and the resume. In production, credentials come from the IAM role. */
  AWS_REGION: z.string().default('ap-south-1'),
  S3_BUCKET: z.string().default('portfolio-media'),
  /** Development only: the local S3 (docker-compose) and its keys. */
  S3_ENDPOINT: z.url().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  /** Filename visitors get when they save the resume. */
  RESUME_FILENAME: z.string().default('Ritvik-Saran-S-Resume.pdf'),
  /** Signs preview links (spec 001, 6.5). */
  PREVIEW_TOKEN_SECRET: z.string().min(32, 'PREVIEW_TOKEN_SECRET must be at least 32 characters'),
  /** Where the API reaches the website to refresh its cache when something goes live. */
  WEB_INTERNAL_URL: z.url().default('http://localhost:3001'),
  /**
   * Shared with the website: it sends it on every server-to-server request (exempting
   * them from per-IP rate limits), and the API sends it to /internal/revalidate.
   */
  INTERNAL_SECRET: z.string().min(32, 'INTERNAL_SECRET must be at least 32 characters'),
  /** Email: "smtp" for Mailpit in development, "ses" for Amazon SES in production. */
  EMAIL_PROVIDER: z.enum(['smtp', 'ses']).default('smtp'),
  SMTP_URL: z.url().default('smtp://localhost:1025'),
  EMAIL_FROM: z.string().default('Ritvik Saran S <newsletter@ritviksaran.dev>'),
  EMAIL_REPLY_TO: z.string().default('hello@ritviksaran.dev'),
  /** Signs unsubscribe links. */
  NEWSLETTER_TOKEN_SECRET: z
    .string()
    .min(32, 'NEWSLETTER_TOKEN_SECRET must be at least 32 characters'),
  /** Background jobs (launching scheduled items, cleanup). Off in tests, which run them directly. */
  JOBS_ENABLED: z.stringbool().default(true),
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

import { z } from 'zod';

export const PASSWORD_MIN_LENGTH = 16;
export const PASSWORD_MAX_LENGTH = 128;

export const loginSchema = z.object({
  username: z.string().trim().min(1).max(60),
  password: z.string().min(1).max(PASSWORD_MAX_LENGTH),
});
export type LoginInput = z.infer<typeof loginSchema>;

/** API tokens: for scripts and tools, sent as `Authorization: Bearer <token>`. */
export const API_TOKEN_DEFAULT_DAYS = 90;
export const API_TOKEN_MAX_DAYS = 365;

export const apiTokenRequestSchema = loginSchema.extend({
  expiresInDays: z.number().int().min(1).max(API_TOKEN_MAX_DAYS).default(API_TOKEN_DEFAULT_DAYS),
});
export type ApiTokenRequest = z.infer<typeof apiTokenRequestSchema>;

/** Returned once; only its hash is stored. */
export interface ApiToken {
  token: string;
  tokenType: 'Bearer';
  expiresAt: string;
}

export const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters`)
  .max(PASSWORD_MAX_LENGTH);

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(PASSWORD_MAX_LENGTH),
  newPassword: newPasswordSchema,
});
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

/** A password must not contain the username (case-insensitive). */
export function passwordPolicyError(password: string, username: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH)
    return `Use at least ${PASSWORD_MIN_LENGTH} characters`;
  if (password.toLowerCase().includes(username.toLowerCase())) {
    return 'The password must not contain the username';
  }
  return null;
}

/** The signed-in admin. */
export interface Me {
  username: string;
  email: string;
  googleLinked: boolean;
}

/** Which sign-in methods the login page should offer. */
export interface AuthProviders {
  google: boolean;
  password: boolean;
}

export interface SessionInfo {
  id: string;
  /** `api`: an API token (no idle timeout; revoke it like a session). */
  method: 'google' | 'password' | 'api';
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
  lastSeenAt: string;
  current: boolean;
}

export interface AuditEntry {
  id: number;
  action: string;
  entity: string | null;
  entityId: number | null;
  ip: string | null;
  userAgent: string | null;
  metadata: unknown;
  createdAt: string;
}

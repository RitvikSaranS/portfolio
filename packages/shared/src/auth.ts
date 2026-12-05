import { z } from 'zod';

export const PASSWORD_MIN_LENGTH = 16;
export const PASSWORD_MAX_LENGTH = 128;

export const loginSchema = z.object({
  username: z.string().trim().min(1).max(60),
  password: z.string().min(1).max(PASSWORD_MAX_LENGTH),
});
export type LoginInput = z.infer<typeof loginSchema>;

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
  method: 'google' | 'password';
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

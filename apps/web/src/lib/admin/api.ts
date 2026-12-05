import 'server-only';
import { cookies, headers } from 'next/headers';
import { internalHeaders } from '../internal';
import { redirect } from 'next/navigation';

const API_URL = process.env.API_URL ?? 'http://localhost:4000/api';

/** The API's session cookie: `__Host-session` over HTTPS, `session` in local development. */
export const SESSION_COOKIES = ['__Host-session', 'session'] as const;

/** An API error with the message the API gave, safe to show to the admin. */
export class AdminApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/**
 * Calls an admin API route as the signed-in admin, forwarding the browser's
 * session cookie. Never cached. A missing or expired session goes to the login page.
 */
export async function adminRequest(
  path: string,
  init: { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown } = {},
): Promise<Response> {
  const incoming = await headers();
  const response = await fetch(`${API_URL}${path}`, {
    method: init.method ?? 'GET',
    headers: {
      accept: 'application/json',
      ...internalHeaders(),
      cookie: (await cookies()).toString(),
      // So the API's audit log and sign-in alerts show the admin's browser, not this server.
      ...forwarded(incoming, ['user-agent', 'x-forwarded-for']),
      ...(init.body !== undefined && { 'content-type': 'application/json' }),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: 'no-store',
  });
  if (response.status === 401) redirect('/admin/login');
  if (!response.ok) throw new AdminApiError(response.status, await errorMessage(response));
  return response;
}

/** adminRequest for JSON (or 204) responses. */
export async function adminFetch<T>(
  path: string,
  init: { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown } = {},
): Promise<T> {
  const response = await adminRequest(path, init);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

function forwarded(incoming: Headers, names: string[]): Record<string, string> {
  return Object.fromEntries(
    names.flatMap((name) => {
      const value = incoming.get(name);
      return value ? [[name, value]] : [];
    }),
  );
}

/** Nest errors carry `message` as a string, or a list of validation messages. */
async function errorMessage(response: Response): Promise<string> {
  const body = (await response.json().catch(() => null)) as { message?: unknown } | null;
  if (typeof body?.message === 'string') return body.message;
  if (Array.isArray(body?.message)) return body.message.join('; ');
  return `Request failed (${response.status})`;
}

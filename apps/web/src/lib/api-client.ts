import 'server-only';
import { internalHeaders } from './internal';

const API_URL = process.env.API_URL ?? 'http://localhost:4000/api';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly path: string,
  ) {
    super(`API request to ${path} failed with status ${status}`);
  }
}

/**
 * GET a JSON resource from the API.
 * Returns null on 404 so callers can render "not found"; any other failure throws.
 */
export async function apiGet<T>(path: string): Promise<T | null> {
  const response = await fetch(`${API_URL}${path}`, { headers: { accept: 'application/json', ...internalHeaders() } });
  if (response.status === 404) return null;
  if (!response.ok) throw new ApiError(response.status, path);
  return (await response.json()) as T;
}

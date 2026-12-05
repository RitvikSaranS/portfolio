import type { Request } from 'express';

export interface ClientInfo {
  ip: string | null;
  userAgent: string | null;
}

/** The caller's IP (honouring "trust proxy") and browser, for sessions and the audit log. */
export function clientInfo(request: Request): ClientInfo {
  return {
    ip: request.ip ?? null,
    userAgent: request.header('user-agent')?.slice(0, 300) ?? null,
  };
}

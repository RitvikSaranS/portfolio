import type { NextFunction, Request, Response } from 'express';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Request-forgery defence for state-changing requests (spec 001, 11.5):
 * - a present Origin header must be the website's origin;
 * - a request with a body must be JSON, which a cross-site HTML form can't send.
 * Server-to-server calls from the website carry no Origin and pass the first check.
 * `formPaths` lists routes that must accept form posts (e.g. one-click unsubscribe).
 */
export function originCheck(siteOrigin: string, formPaths: string[] = []) {
  return (request: Request, response: Response, next: NextFunction): void => {
    if (SAFE_METHODS.has(request.method)) return next();

    const origin = request.header('origin');
    if (origin && origin !== siteOrigin) {
      response
        .status(403)
        .json({ statusCode: 403, error: 'Forbidden', message: 'Origin not allowed' });
      return;
    }

    const hasBody =
      Number(request.header('content-length') ?? 0) > 0 || request.header('transfer-encoding');
    const isJson = request.is('application/json');
    if (hasBody && !isJson && !formPaths.includes(request.path)) {
      response
        .status(415)
        .json({ statusCode: 415, error: 'Unsupported Media Type', message: 'Send JSON' });
      return;
    }
    next();
  };
}

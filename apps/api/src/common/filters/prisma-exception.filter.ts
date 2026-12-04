import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import type { Response } from 'express';
import { Prisma } from '../../generated/prisma/client.js';

/** Known database errors mapped to HTTP responses, keyed by Prisma error code. */
const PRISMA_ERROR_MAP: Record<string, { status: HttpStatus; error: string; message: string }> = {
  P2002: {
    status: HttpStatus.CONFLICT,
    error: 'Conflict',
    message: 'A record with this value already exists',
  },
  P2025: { status: HttpStatus.NOT_FOUND, error: 'Not Found', message: 'Record not found' },
};

const FALLBACK = {
  status: HttpStatus.INTERNAL_SERVER_ERROR,
  error: 'Internal Server Error',
  message: 'Internal server error',
};

/**
 * Turns database errors into predictable HTTP responses.
 * Unknown errors fall through as 500 without leaking internals.
 */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const { status, error, message } = PRISMA_ERROR_MAP[exception.code] ?? FALLBACK;
    response.status(status).json({ statusCode: status, error, message });
  }
}

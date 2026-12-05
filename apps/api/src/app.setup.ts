import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { originCheck } from './common/http/origin-check.js';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter.js';
import type { Env } from './config/env.js';

/** Routes that accept form posts instead of JSON (mail clients' one-click unsubscribe). */
export const FORM_POST_PATHS = ['/api/newsletter/unsubscribe/one-click'];

/**
 * HTTP-level setup shared by the real server and the e2e tests,
 * so tests exercise exactly what production runs.
 */
export function configureApp(app: INestApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  const express = app as NestExpressApplication;

  // The website proxies browser requests, so the client IP comes from X-Forwarded-For.
  const trustProxy = config.get('TRUST_PROXY', { infer: true });
  express.set('trust proxy', /^\d+$/.test(trustProxy) ? Number(trustProxy) : trustProxy);

  app.setGlobalPrefix('api');
  app.use(helmet());
  app.use(cookieParser(config.get('COOKIE_SECRET', { infer: true })));
  app.use(originCheck(config.get('SITE_ORIGIN', { infer: true }), FORM_POST_PATHS));
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.useGlobalFilters(new PrismaExceptionFilter());
  app.enableShutdownHooks();
}

import { UseGuards, applyDecorators } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { SessionGuard } from '../../auth/session.guard.js';

/** Admin routes: a valid session is required; 120 requests a minute (spec 001, 11.6). */
export const AdminOnly = () =>
  applyDecorators(UseGuards(SessionGuard), Throttle({ default: { limit: 120, ttl: 60_000 } }));

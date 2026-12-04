import { UseGuards, applyDecorators } from '@nestjs/common';
import { ApiKeyGuard } from '../guards/api-key.guard.js';

/** Marks a route as a write operation that requires the admin API key. */
export const AdminOnly = () => applyDecorators(UseGuards(ApiKeyGuard));

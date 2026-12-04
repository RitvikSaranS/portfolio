import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.js';
import { ApiKeyGuard } from './api-key.guard.js';

const KEY = 'a-very-long-admin-api-key';

function contextWithKey(key: string | undefined): ExecutionContext {
  const request = { header: () => key };
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('ApiKeyGuard', () => {
  const config = { get: () => KEY } as unknown as ConfigService<Env, true>;
  const guard = new ApiKeyGuard(config);

  it('allows a request with the correct key', () => {
    expect(guard.canActivate(contextWithKey(KEY))).toBe(true);
  });

  it.each([undefined, '', 'wrong-key', `${KEY}-extra`])('rejects key %j', (key) => {
    expect(() => guard.canActivate(contextWithKey(key))).toThrow(UnauthorizedException);
  });
});

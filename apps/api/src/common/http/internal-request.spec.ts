import type { Request } from 'express';
import { describe, expect, it } from 'vitest';
import { INTERNAL_SECRET_HEADER, isInternalRequest } from './internal-request.js';

const SECRET = 'x'.repeat(40);

function request(value?: string): Request {
  return {
    header: (name: string) => (name === INTERNAL_SECRET_HEADER ? value : undefined),
  } as unknown as Request;
}

describe('isInternalRequest', () => {
  it('accepts the shared secret', () => {
    expect(isInternalRequest(request(SECRET), SECRET)).toBe(true);
  });

  it('rejects a missing, wrong or differently sized value', () => {
    expect(isInternalRequest(request(), SECRET)).toBe(false);
    expect(isInternalRequest(request('y'.repeat(40)), SECRET)).toBe(false);
    expect(isInternalRequest(request('x'), SECRET)).toBe(false);
  });
});

import { resolvePublishedAt } from './posts.service.js';

describe('resolvePublishedAt', () => {
  const earlier = new Date('2025-01-01T00:00:00Z');
  const requested = new Date('2026-06-01T00:00:00Z');

  it('uses an explicitly requested date', () => {
    expect(resolvePublishedAt('DRAFT', requested, earlier)).toBe(requested);
  });

  it('keeps drafts unpublished', () => {
    expect(resolvePublishedAt('DRAFT', undefined, null)).toBeNull();
  });

  it('keeps the original date when re-saving a published post', () => {
    expect(resolvePublishedAt('PUBLISHED', undefined, earlier)).toBe(earlier);
  });

  it('stamps the current time when publishing for the first time', () => {
    const before = Date.now();
    const result = resolvePublishedAt('PUBLISHED', undefined, null);
    expect(result).toBeInstanceOf(Date);
    expect(result!.getTime()).toBeGreaterThanOrEqual(before);
  });
});

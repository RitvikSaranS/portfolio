import { applyPublishAction, deriveState, PublishRuleError } from '@portfolio/shared';

const now = new Date('2026-12-05T10:00:00Z');
const minutes = (n: number) => new Date(now.getTime() + n * 60_000);

describe('deriveState', () => {
  it.each([
    ['DRAFT', null, 'draft'],
    ['DRAFT', minutes(-5), 'draft'],
    ['PUBLISHED', null, 'draft'],
    ['PUBLISHED', minutes(5), 'scheduled'],
    ['PUBLISHED', now, 'live'],
    ['PUBLISHED', minutes(-5), 'live'],
  ] as const)('%s with publishedAt %s is %s', (status, publishedAt, state) => {
    expect(deriveState(status, publishedAt, now)).toBe(state);
  });
});

describe('applyPublishAction', () => {
  const draft = { status: 'DRAFT' as const, publishedAt: null };
  const live = { status: 'PUBLISHED' as const, publishedAt: minutes(-60) };
  const scheduled = { status: 'PUBLISHED' as const, publishedAt: minutes(60) };

  it('publishes a draft now', () => {
    expect(applyPublishAction(draft, { action: 'publish' }, now)).toEqual({
      status: 'PUBLISHED',
      publishedAt: now,
    });
  });

  it('keeps the original date when publishing something already live', () => {
    expect(applyPublishAction(live, { action: 'publish' }, now)).toBe(live);
  });

  it('publishes a scheduled item early', () => {
    expect(applyPublishAction(scheduled, { action: 'publish' }, now).publishedAt).toBe(now);
  });

  it('schedules and reschedules', () => {
    const at = minutes(30);
    expect(applyPublishAction(draft, { action: 'schedule', publishAt: at }, now)).toEqual({
      status: 'PUBLISHED',
      publishedAt: at,
    });
    expect(
      applyPublishAction(scheduled, { action: 'schedule', publishAt: at }, now).publishedAt,
    ).toBe(at);
  });

  it('rejects a schedule less than 2 minutes ahead', () => {
    expect(() =>
      applyPublishAction(draft, { action: 'schedule', publishAt: minutes(1) }, now),
    ).toThrow(PublishRuleError);
  });

  it('refuses to schedule a live item', () => {
    expect(() =>
      applyPublishAction(live, { action: 'schedule', publishAt: minutes(30) }, now),
    ).toThrow(PublishRuleError);
  });

  it('cancels a schedule or unpublishes by going back to draft', () => {
    expect(applyPublishAction(scheduled, { action: 'draft' }, now).status).toBe('DRAFT');
    expect(applyPublishAction(live, { action: 'draft' }, now).status).toBe('DRAFT');
  });
});

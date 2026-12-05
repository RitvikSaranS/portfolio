/**
 * Runs before each e2e file imports the app. The API reads its settings when
 * AppModule is first imported, so they must be set here, not in a test.
 * - Background jobs are off: tests call them directly (launchDue, sendDue).
 * - Rate limits are off: tests share one IP. auth.e2e-spec turns them on with vi.hoisted.
 */
process.env['JOBS_ENABLED'] = 'false';
process.env['RATE_LIMIT_ENABLED'] = 'false';

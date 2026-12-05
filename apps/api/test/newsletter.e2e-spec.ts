import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { EmailSender } from '../src/email/email.sender.js';
import { EmailService } from '../src/email/email.service.js';
import { LaunchService } from '../src/launch/launch.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { TEST_PASSWORD, adminRequest, createTestApp, uniqueSlug } from './helpers.js';
import { messageBody, messageHeaders, messagesTo } from './mailpit.js';

/** Spec 001, phase 6: double opt-in, announcements, unsubscribe, the outbox. Needs Mailpit. */
describe('Newsletter (e2e)', () => {
  let app: INestApplication<App>;
  let admin: Awaited<ReturnType<typeof adminRequest>>;
  let prisma: PrismaService;
  let email: EmailService;
  const server = () => app.getHttpServer();
  const createdPosts: number[] = [];
  const createdEmails: string[] = [];

  const address = (name: string) => {
    const value = `${uniqueSlug(name)}@example.com`;
    createdEmails.push(value);
    return value;
  };
  const subscribe = (to: string, extra: Record<string, unknown> = {}) =>
    request(server())
      .post('/api/newsletter/subscribe')
      .send({ email: to, ...extra });

  /** Subscribes and returns the token from the confirmation email. */
  async function subscribeAndGetToken(to: string): Promise<string> {
    await subscribe(to).expect(202);
    await email.sendDue();
    const [message] = await messagesTo(to);
    const { Text } = await messageBody(message!.ID);
    return /token=([\w-]+)/.exec(Text)![1]!;
  }

  async function activeSubscriber(to: string) {
    const token = await subscribeAndGetToken(to);
    await request(server()).post('/api/newsletter/confirm').send({ token }).expect(200);
    return prisma.subscriber.findUniqueOrThrow({ where: { email: to } });
  }

  async function publishPost(overrides: Record<string, unknown> = {}) {
    const post = await admin
      .post('/api/admin/posts')
      .send({
        slug: uniqueSlug('post'),
        title: 'Announced post',
        excerpt: 'The TL;DR',
        content: 'Body',
        ...overrides,
      })
      .expect(201);
    createdPosts.push(post.body.id);
    await admin
      .post(`/api/admin/posts/${post.body.id}/visibility`)
      .send({ action: 'publish' })
      .expect(200);
    await email.sendDue();
    return post.body as { id: number; slug: string };
  }

  beforeAll(async () => {
    app = await createTestApp();
    admin = await adminRequest(app);
    prisma = app.get(PrismaService);
    email = app.get(EmailService);
  });

  afterAll(async () => {
    await prisma.post.deleteMany({ where: { id: { in: createdPosts } } });
    await prisma.subscriber.deleteMany({ where: { email: { in: createdEmails } } });
    await prisma.emailOutbox.deleteMany({
      where: { to: { in: [...createdEmails, admin.user.email] } },
    });
    await admin.cleanup();
    await app.close();
  });

  it('AC37: confirmation first; the link works once, and not after 48 hours', async () => {
    const to = address('confirm');
    const token = await subscribeAndGetToken(to);
    const [message] = await messagesTo(to);
    expect(message!.Subject).toBe('Confirm your subscription');

    await publishPost();
    expect(await messagesTo(to)).toHaveLength(1); // pending: no announcement

    await request(server()).post('/api/newsletter/confirm').send({ token }).expect(200);
    await request(server()).post('/api/newsletter/confirm').send({ token }).expect(400);
    await email.sendDue();
    expect((await messagesTo(to)).map((m) => m.Subject)).toContain("You're subscribed");

    const late = address('late');
    const lateToken = await subscribeAndGetToken(late);
    await prisma.subscriber.update({
      where: { email: late },
      data: { confirmExpiresAt: new Date(Date.now() - 1000) },
    });
    await request(server()).post('/api/newsletter/confirm').send({ token: lateToken }).expect(400);
  });

  it('AC38: the response is identical for new, pending, active and unsubscribed addresses', async () => {
    const active = (await activeSubscriber(address('active'))).email;
    const unsubscribed = address('unsub');
    await prisma.subscriber.create({
      data: { email: unsubscribed, status: 'UNSUBSCRIBED', consentAt: new Date() },
    });
    const pending = address('pending');
    await subscribe(pending).expect(202);

    const responses = await Promise.all(
      [address('new'), pending, active, unsubscribed].map((to) => subscribe(to)),
    );
    expect(new Set(responses.map((r) => `${r.status} ${JSON.stringify(r.body)}`)).size).toBe(1);
  });

  it('AC39, AC41, AC42: one announcement per active subscriber, with unsubscribe headers that work', async () => {
    const activeAddress = address('reader');
    const subscriber = await activeSubscriber(activeAddress);
    const pending = address('pending2');
    await subscribe(pending).expect(202);

    const post = await publishPost();
    const announcements = (await messagesTo(activeAddress)).filter(
      (m) => m.Subject === 'Announced post',
    );
    expect(announcements).toHaveLength(1);
    expect((await messagesTo(pending)).filter((m) => m.Subject === 'Announced post')).toHaveLength(
      0,
    );

    // Editing and republishing never announce again.
    await admin.patch(`/api/admin/posts/${post.id}`).send({ title: 'Announced post' }).expect(200);
    await admin
      .post(`/api/admin/posts/${post.id}/visibility`)
      .send({ action: 'draft' })
      .expect(200);
    await admin
      .post(`/api/admin/posts/${post.id}/visibility`)
      .send({ action: 'publish' })
      .expect(200);
    await email.sendDue();
    expect(
      (await messagesTo(activeAddress)).filter((m) => m.Subject === 'Announced post'),
    ).toHaveLength(1);

    const { HTML, Text } = await messageBody(announcements[0]!.ID);
    expect(HTML).toContain('Read the post');
    expect(Text).toContain('The TL;DR');
    const headers = await messageHeaders(announcements[0]!.ID);
    expect(headers['List-Unsubscribe-Post']).toEqual(['List-Unsubscribe=One-Click']);
    const oneClick = /<([^>]+)>/.exec(headers['List-Unsubscribe']![0]!)![1]!;
    const url = new URL(oneClick);
    await request(server())
      .post(`/api${url.pathname.replace(/^\/api/, '')}${url.search}`)
      .type('form')
      .send('List-Unsubscribe=One-Click')
      .expect(200);
    const after = await prisma.subscriber.findUniqueOrThrow({ where: { id: subscriber.id } });
    expect(after.status).toBe('UNSUBSCRIBED');

    // Unsubscribed: the next post doesn't reach them.
    await publishPost({ title: 'Second post' });
    expect(
      (await messagesTo(activeAddress)).filter((m) => m.Subject === 'Second post'),
    ).toHaveLength(0);
  });

  it('AC42: with "Email subscribers" unchecked, nothing is sent', async () => {
    const to = address('quiet');
    await activeSubscriber(to);
    await publishPost({ title: 'Quiet post', notifySubscribers: false });
    expect((await messagesTo(to)).filter((m) => m.Subject === 'Quiet post')).toHaveLength(0);
  });

  it('AC40, AC45: an already-launched item is never announced', async () => {
    const to = address('old');
    await activeSubscriber(to);
    const post = await admin
      .post('/api/admin/posts')
      .send({ slug: uniqueSlug('old'), title: 'Old post', excerpt: 'x', content: 'x' })
      .expect(201);
    createdPosts.push(post.body.id);
    await prisma.post.update({
      where: { id: post.body.id },
      data: {
        status: 'PUBLISHED',
        publishedAt: new Date(Date.now() - 60_000),
        launchedAt: new Date(),
      },
    });
    await app.get(LaunchService).launchDue();
    await email.sendDue();
    expect((await messagesTo(to)).filter((m) => m.Subject === 'Old post')).toHaveLength(0);
  });

  it('AC43: failed sends retry with backoff, then stop; a dedupe key is sent once', async () => {
    const to = address('retry');
    const sender = app.get(EmailSender);
    const original = sender.send.bind(sender);
    sender.send = () => Promise.reject(new Error('provider down'));
    try {
      const payload = { time: 'now', ip: null, browser: null, securityUrl: 'http://x' };
      const queued = {
        dedupeKey: `test-retry:${to}`,
        to,
        template: 'signin-alert' as const,
        payload,
      };
      expect(await email.queue([queued, queued])).toBe(1);
      expect(await email.queue([queued])).toBe(0);

      await email.sendDue();
      let row = await prisma.emailOutbox.findUniqueOrThrow({
        where: { dedupeKey: queued.dedupeKey },
      });
      expect(row).toMatchObject({ status: 'QUEUED', attempts: 1, lastError: 'provider down' });
      expect(row.nextAttemptAt.getTime() - Date.now()).toBeGreaterThan(50_000);

      await prisma.emailOutbox.update({
        where: { id: row.id },
        data: { attempts: 5, nextAttemptAt: new Date() },
      });
      await email.sendDue();
      row = await prisma.emailOutbox.findUniqueOrThrow({ where: { id: row.id } });
      expect(row).toMatchObject({ status: 'FAILED', attempts: 6 });
    } finally {
      sender.send = original;
    }
  });

  it('AC44: a filled honeypot gets the same success and nothing is stored or sent', async () => {
    const to = address('bot');
    const response = await subscribe(to, { website: 'http://spam.example' }).expect(202);
    expect(response.body.message).toMatch(/Check your inbox/);
    expect(await prisma.subscriber.findUnique({ where: { email: to } })).toBeNull();
  });

  it('only one confirmation per address per 10 minutes', async () => {
    const to = address('twice');
    await subscribe(to).expect(202);
    await subscribe(to).expect(202);
    await email.sendDue();
    expect(await messagesTo(to)).toHaveLength(1);
  });

  it('the owner can send a test announcement for a draft, and only to themselves', async () => {
    const post = await admin
      .post('/api/admin/posts')
      .send({ slug: uniqueSlug('draft'), title: 'Draft to test', excerpt: 'x', content: 'x' })
      .expect(201);
    createdPosts.push(post.body.id);
    const result = await admin.post(`/api/admin/posts/${post.body.id}/test-email`).expect(200);
    expect(result.body.to).toBe(admin.user.email);
    await email.sendDue();
    const sent = await prisma.emailOutbox.findFirstOrThrow({
      where: { template: 'test', to: admin.user.email },
      orderBy: { id: 'desc' },
    });
    expect(sent.status).toBe('SENT');
  });

  it('AC26: a password sign-in queues an alert to the owner', async () => {
    await request(server())
      .post('/api/auth/login')
      .send({ username: admin.user.username, password: TEST_PASSWORD })
      .expect(200);
    const alert = await prisma.emailOutbox.findFirst({
      where: { template: 'signin-alert', to: admin.user.email },
      orderBy: { id: 'desc' },
    });
    expect(alert).not.toBeNull();
  });

  it('admin: counts, list and CSV export', async () => {
    const counts = await admin.get('/api/admin/subscribers/counts').expect(200);
    expect(counts.body.active).toBeGreaterThan(0);
    const csv = await admin.get('/api/admin/subscribers/export').expect(200);
    expect(csv.headers['content-type']).toMatch(/text\/csv/);
    expect(csv.text.split('\n')[0]).toBe('email,status,consent_at,confirmed_at,unsubscribed_at');
  });
});

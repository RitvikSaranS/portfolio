import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { LaunchService } from '../src/launch/launch.service.js';
import { MediaService } from '../src/media/media.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { adminRequest, createTestApp, uniqueSlug } from './helpers.js';

/** Spec 001, phase 5: media in S3, covers, the resume, preview links and launching. */
describe('Media and publishing (e2e)', () => {
  let app: INestApplication<App>;
  let admin: Awaited<ReturnType<typeof adminRequest>>;
  let prisma: PrismaService;
  const publicGet = (url: string) => request(app.getHttpServer()).get(url);
  const created = { projects: [] as number[], posts: [] as number[], media: [] as number[] };

  /** The browser's side of an upload: ask for a presigned POST, send the file to S3, complete. */
  async function upload(
    kind: 'IMAGE' | 'RESUME',
    contentType: string,
    bytes: Uint8Array<ArrayBuffer>,
  ) {
    const presigned = await admin
      .post('/api/admin/media/uploads')
      .send({ kind, contentType, sizeBytes: bytes.length, width: 10, height: 10, alt: 'An image' })
      .expect(201);
    created.media.push(presigned.body.mediaId);
    const form = new FormData();
    for (const [name, value] of Object.entries(presigned.body.fields as Record<string, string>)) {
      form.append(name, value);
    }
    form.append('file', new Blob([bytes], { type: contentType }));
    const s3 = await fetch(presigned.body.url, { method: 'POST', body: form });
    if (!s3.ok) throw new Error(`S3 ${s3.status}: ${await s3.text()}`);
    const complete = await admin
      .post(`/api/admin/media/${presigned.body.mediaId}/complete`)
      .expect(200);
    return complete.body as { id: number; path: string; kind: string };
  }

  async function createPost(overrides: Record<string, unknown> = {}) {
    const response = await admin
      .post('/api/admin/posts')
      .send({
        slug: uniqueSlug('post'),
        title: 'E2E post',
        excerpt: 'TL;DR',
        content: 'Body',
        ...overrides,
      })
      .expect(201);
    created.posts.push(response.body.id);
    return response.body as { id: number; slug: string; state: string };
  }

  beforeAll(async () => {
    app = await createTestApp();
    admin = await adminRequest(app);
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.post.deleteMany({ where: { id: { in: created.posts } } });
    await prisma.project.deleteMany({ where: { id: { in: created.projects } } });
    for (const id of created.media)
      await app
        .get(MediaService)
        .remove(id)
        .catch(() => undefined);
    await admin.cleanup();
    await app.close();
  });

  describe('AC18–20: uploads', () => {
    it('uploads an image straight to S3 and serves it through a stable path', async () => {
      const image = await upload('IMAGE', 'image/png', new Uint8Array([137, 80, 78, 71, 1, 2, 3]));
      expect(image.path).toMatch(/^\/media\/images\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.png$/);

      const served = await publicGet(`/api${image.path}`).expect(302);
      expect(served.headers['cache-control']).toBe('public, max-age=600');
      const file = await fetch(served.headers['location'] as string);
      expect(file.status).toBe(200);
      expect(new Uint8Array(await file.arrayBuffer())).toHaveLength(7);
    });

    it('rejects disallowed types and oversized files before anything is uploaded', async () => {
      const base = { kind: 'IMAGE', sizeBytes: 100 };
      await admin
        .post('/api/admin/media/uploads')
        .send({ ...base, contentType: 'image/svg+xml' })
        .expect(415);
      await admin
        .post('/api/admin/media/uploads')
        .send({ ...base, contentType: 'image/png', sizeBytes: 6 * 1024 * 1024 })
        .expect(413);
    });

    it('refuses to complete an upload that never reached S3', async () => {
      const presigned = await admin
        .post('/api/admin/media/uploads')
        .send({ kind: 'IMAGE', contentType: 'image/png', sizeBytes: 10 })
        .expect(201);
      created.media.push(presigned.body.mediaId);
      await admin.post(`/api/admin/media/${presigned.body.mediaId}/complete`).expect(400);
      await publicGet(`/api${presigned.body.path}`).expect(404);
    });

    it('S3 rejects a file larger than the size it was presigned for', async () => {
      const presigned = await admin
        .post('/api/admin/media/uploads')
        .send({ kind: 'RESUME', contentType: 'application/pdf', sizeBytes: 10 })
        .expect(201);
      created.media.push(presigned.body.mediaId);
      const form = new FormData();
      for (const [name, value] of Object.entries(presigned.body.fields as Record<string, string>)) {
        form.append(name, value);
      }
      form.append('file', new Blob([new Uint8Array(3 * 1024 * 1024)], { type: 'image/png' }));
      expect((await fetch(presigned.body.url, { method: 'POST', body: form })).ok).toBe(false);
    });

    it('does not serve unknown or malformed paths', async () => {
      await publicGet('/api/media/images/2026/12/00000000-0000-0000-0000-000000000000.png').expect(
        404,
      );
      await publicGet('/api/media/../../etc/passwd').expect(404);
    });

    it('cleans up uploads abandoned for a day', async () => {
      const stale = await prisma.media.create({
        data: {
          kind: 'IMAGE',
          key: `images/2020/01/${crypto.randomUUID()}.png`,
          contentType: 'image/png',
          sizeBytes: 1,
          createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        },
      });
      const service = app.get(MediaService);
      Object.assign(service, { jobsEnabled: true });
      expect(await service.cleanupAbandonedUploads()).toBeGreaterThanOrEqual(1);
      expect(await prisma.media.findUnique({ where: { id: stale.id } })).toBeNull();
    });
  });

  it('AC21: a cover image appears on public reads and is cleared when the image is deleted', async () => {
    const image = await upload('IMAGE', 'image/webp', new Uint8Array([1, 2, 3]));
    const post = await createPost({ coverImageId: image.id });
    await admin
      .post(`/api/admin/posts/${post.id}/visibility`)
      .send({ action: 'publish' })
      .expect(200);

    const live = await publicGet(`/api/posts/${post.slug}`).expect(200);
    expect(live.body.coverImage).toMatchObject({ path: image.path, alt: 'An image' });

    await admin
      .post('/api/admin/posts')
      .send({ slug: uniqueSlug('x'), title: 'x', excerpt: 'x', content: 'x', coverImageId: 999999 })
      .expect(400);

    await admin.delete(`/api/admin/media/${image.id}`).expect(204);
    const after = await publicGet(`/api/posts/${post.slug}`).expect(200);
    expect(after.body.coverImage).toBeNull();
  });

  it('AC22: the newest resume is served inline with a friendly filename', async () => {
    const resume = await upload(
      'RESUME',
      'application/pdf',
      new TextEncoder().encode('%PDF-1.4 test'),
    );
    const info = await publicGet('/api/resume/info').expect(200);
    expect(info.body.available).toBe(true);

    const redirect = await publicGet('/api/resume').expect(302);
    const file = await fetch(redirect.headers['location'] as string);
    expect(file.headers.get('content-disposition')).toMatch(/^inline; filename=".+\.pdf"$/);

    const audit = await prisma.auditLog.findFirst({
      where: { entity: 'media', entityId: resume.id },
      orderBy: { id: 'desc' },
    });
    expect(audit?.action).toBe('RESUME_REPLACED');
  });

  describe('AC29–30: preview links', () => {
    it('shows a draft with a valid link, and nothing once the links are revoked', async () => {
      const post = await createPost();
      const link = await admin.post(`/api/admin/posts/${post.id}/preview-link`).expect(201);
      const url = new URL(link.body.url as string);
      expect(url.pathname).toBe(`/preview/post/${post.id}`);

      const preview = await publicGet(`/api${url.pathname}${url.search}`).expect(200);
      expect(preview.headers['cache-control']).toBe('no-store');
      expect(preview.body).toMatchObject({ entity: 'post', post: { slug: post.slug } });

      const token = url.searchParams.get('token') ?? '';
      await publicGet(`/api/preview/post/${post.id}?token=${token}x`).expect(404);
      await publicGet(`/api/preview/project/${post.id}?token=${token}`).expect(404);

      await admin.post(`/api/admin/posts/${post.id}/preview-link/revoke`).expect(204);
      await publicGet(`/api${url.pathname}${url.search}`).expect(404);
    });
  });

  describe('AC32–36: launching', () => {
    it('launches a scheduled item exactly once when its time comes', async () => {
      const post = await createPost();
      // A schedule that has just arrived (the API refuses to schedule in the past).
      await prisma.post.update({
        where: { id: post.id },
        data: { status: 'PUBLISHED', publishedAt: new Date(Date.now() - 1000) },
      });
      const launch = app.get(LaunchService);
      const seen: number[] = [];
      launch.onLaunch((item) => Promise.resolve(void seen.push(item.id)));

      const [first, second] = await Promise.all([launch.launchDue(), launch.launchDue()]);
      expect(first.map((item) => item.id)).toContain(post.id);
      expect(second).toBe(first);
      expect(await launch.launchDue()).not.toContainEqual(expect.objectContaining({ id: post.id }));
      expect(seen.filter((id) => id === post.id)).toHaveLength(1);

      const row = await prisma.post.findUniqueOrThrow({ where: { id: post.id } });
      expect(row.launchedAt).not.toBeNull();
      const audit = await prisma.auditLog.count({
        where: { action: 'LAUNCHED', entity: 'post', entityId: post.id },
      });
      expect(audit).toBe(1);
    });

    it('"Publish now" launches immediately, and a later re-publish is not a new launch', async () => {
      const post = await createPost();
      const published = await admin
        .post(`/api/admin/posts/${post.id}/visibility`)
        .send({ action: 'publish' })
        .expect(200);
      expect(published.body.launchedAt).not.toBeNull();

      await admin
        .post(`/api/admin/posts/${post.id}/visibility`)
        .send({ action: 'draft' })
        .expect(200);
      const again = await admin
        .post(`/api/admin/posts/${post.id}/visibility`)
        .send({ action: 'publish' })
        .expect(200);
      expect(again.body.launchedAt).toBe(published.body.launchedAt);
    });
  });
});

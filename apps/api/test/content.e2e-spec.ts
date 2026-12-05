import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { adminRequest, createTestApp, uniqueSlug } from './helpers.js';

/** Spec 001, phase 1: visibility, series, categories and slug redirects. */
describe('Content (e2e)', () => {
  let app: INestApplication<App>;
  let admin: Awaited<ReturnType<typeof adminRequest>>;
  const publicGet = (url: string) => request(app.getHttpServer()).get(url);
  const created = { projects: [] as number[], posts: [] as number[], categories: [] as number[] };

  async function createCategory(name: string): Promise<{ id: number; slug: string }> {
    const response = await admin.post('/api/admin/categories').send({ name }).expect(201);
    created.categories.push(response.body.id);
    return response.body;
  }

  async function createProject(overrides: Record<string, unknown> = {}) {
    const response = await admin
      .post('/api/admin/projects')
      .send({ slug: uniqueSlug('project'), title: 'E2E project', summary: 'Summary', ...overrides })
      .expect(201);
    created.projects.push(response.body.id);
    return response.body as { id: number; slug: string; state: string };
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

  const publish = (entity: 'projects' | 'posts', id: number) =>
    admin.post(`/api/admin/${entity}/${id}/visibility`).send({ action: 'publish' }).expect(200);

  beforeAll(async () => {
    app = await createTestApp();
    admin = await adminRequest(app);
  });

  afterAll(async () => {
    for (const id of created.posts) await admin.delete(`/api/admin/posts/${id}`);
    for (const id of created.projects) await admin.delete(`/api/admin/projects/${id}`);
    for (const id of created.categories) await admin.delete(`/api/admin/categories/${id}`);
    await admin.cleanup();
    await app.close();
  });

  describe('AC2: drafts and scheduled items are never public', () => {
    it('hides a draft everywhere, then shows it once published', async () => {
      const tech = await createCategory(uniqueSlug('Tech'));
      const project = await createProject({
        categoryIds: [tech.id],
        aiSummary: 'Saved summary',
      });
      expect(project.state).toBe('draft');

      await publicGet(`/api/projects/${project.slug}`).expect(404);
      await publicGet(`/api/projects/${project.slug}/ai-summary`).expect(404);
      const list = await publicGet(`/api/projects?tech=${tech.slug}`).expect(200);
      expect(list.body.items).toHaveLength(0);
      const categories = await publicGet('/api/categories').expect(200);
      expect(categories.body.map((c: { slug: string }) => c.slug)).not.toContain(tech.slug);

      await publish('projects', project.id);
      const detail = await publicGet(`/api/projects/${project.slug}`).expect(200);
      expect(detail.body).toMatchObject({ hasAiSummary: true });
      expect(detail.body).not.toHaveProperty('aiSummary');
      const summary = await publicGet(`/api/projects/${project.slug}/ai-summary`).expect(200);
      expect(summary.body.summary).toBe('Saved summary');
      const filtered = await publicGet(`/api/projects?tech=${tech.slug}`).expect(200);
      expect(filtered.body.items).toHaveLength(1);
    });

    it('AC34: hides a scheduled post until its time', async () => {
      const post = await createPost();
      const publishAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
      const scheduled = await admin
        .post(`/api/admin/posts/${post.id}/visibility`)
        .send({ action: 'schedule', publishAt })
        .expect(200);
      expect(scheduled.body).toMatchObject({ state: 'scheduled', publishedAt: publishAt });
      await publicGet(`/api/posts/${post.slug}`).expect(404);
      const states = await admin.get('/api/admin/posts?state=scheduled&limit=50').expect(200);
      expect(states.body.items.map((p: { id: number }) => p.id)).toContain(post.id);
    });

    it('rejects a schedule less than 2 minutes ahead', async () => {
      const post = await createPost();
      await admin
        .post(`/api/admin/posts/${post.id}/visibility`)
        .send({ action: 'schedule', publishAt: new Date(Date.now() + 30_000).toISOString() })
        .expect(400);
    });

    it('unpublishing removes a live post from public reads', async () => {
      const post = await createPost();
      await publish('posts', post.id);
      await publicGet(`/api/posts/${post.slug}`).expect(200);
      await admin
        .post(`/api/admin/posts/${post.id}/visibility`)
        .send({ action: 'draft' })
        .expect(200);
      await publicGet(`/api/posts/${post.slug}`).expect(404);
    });
  });

  describe('series', () => {
    it('AC3: two posts cannot share a part number in one project', async () => {
      const project = await createProject();
      await createPost({ projectId: project.id, seriesOrder: 1 });
      await admin
        .post('/api/admin/posts')
        .send({
          slug: uniqueSlug('post'),
          title: 'Clash',
          excerpt: 'x',
          content: 'x',
          projectId: project.id,
          seriesOrder: 1,
        })
        .expect(409);
    });

    it('rejects a part number without a project', async () => {
      await admin
        .post('/api/admin/posts')
        .send({ slug: uniqueSlug('post'), title: 'x', excerpt: 'x', content: 'x', seriesOrder: 2 })
        .expect(400);
    });

    it('lists live series posts in part order with Part N of M', async () => {
      const project = await createProject();
      await publish('projects', project.id);
      const second = await createPost({ projectId: project.id, seriesOrder: 2 });
      const first = await createPost({ projectId: project.id, seriesOrder: 1 });
      const hidden = await createPost({ projectId: project.id, seriesOrder: 3 });
      await publish('posts', second.id);
      await publish('posts', first.id);

      const detail = await publicGet(`/api/projects/${project.slug}`).expect(200);
      expect(detail.body.series.map((p: { slug: string }) => p.slug)).toEqual([
        first.slug,
        second.slug,
      ]);
      const post = await publicGet(`/api/posts/${second.slug}`).expect(200);
      expect(post.body.series).toMatchObject({
        project: { slug: project.slug },
        part: 2,
        total: 2,
        previous: { slug: first.slug },
        next: null,
      });
      expect(hidden.state).toBe('draft');
    });

    it('AC4: deleting a project deletes its series posts and reports them', async () => {
      const project = await createProject();
      const post = await createPost({ projectId: project.id, seriesOrder: 1, title: 'Goes too' });
      const response = await admin.delete(`/api/admin/projects/${project.id}`).expect(200);
      expect(response.body.deletedPosts).toEqual([{ id: post.id, title: 'Goes too' }]);
      await admin.get(`/api/admin/posts/${post.id}`).expect(404);
    });
  });

  describe('AC5: categories', () => {
    it('refuses to delete a category in use, and merging moves its links', async () => {
      const from = await createCategory(uniqueSlug('From'));
      const into = await createCategory(uniqueSlug('Into'));
      const project = await createProject({ categoryIds: [from.id] });
      await admin.delete(`/api/admin/categories/${from.id}`).expect(409);

      const merged = await admin
        .post(`/api/admin/categories/${from.id}/merge`)
        .send({ intoId: into.id })
        .expect(200);
      expect(merged.body).toMatchObject({ id: into.id, projectCount: 1 });
      const updated = await admin.get(`/api/admin/projects/${project.id}`).expect(200);
      expect(updated.body.categoryIds).toEqual([into.id]);
    });

    it('rejects unknown category ids', async () => {
      await admin
        .post('/api/admin/projects')
        .send({ slug: uniqueSlug('p'), title: 'x', summary: 'x', categoryIds: [999999] })
        .expect(400);
    });
  });

  describe('AC6: slug changes', () => {
    it('records a redirect when a live post changes its slug', async () => {
      const post = await createPost();
      await publish('posts', post.id);
      const newSlug = uniqueSlug('renamed');
      await admin.patch(`/api/admin/posts/${post.id}`).send({ slug: newSlug }).expect(200);

      const redirect = await publicGet(`/api/redirects/post/${post.slug}`).expect(200);
      expect(redirect.body).toEqual({ slug: newSlug });
      await publicGet(`/api/posts/${newSlug}`).expect(200);
    });

    it('does not record a redirect for a draft', async () => {
      const post = await createPost();
      await admin
        .patch(`/api/admin/posts/${post.id}`)
        .send({ slug: uniqueSlug('x') })
        .expect(200);
      await publicGet(`/api/redirects/post/${post.slug}`).expect(404);
    });
  });

  it('requires a company for professional projects, also on update', async () => {
    await admin
      .post('/api/admin/projects')
      .send({ slug: uniqueSlug('p'), title: 'x', summary: 'x', type: 'PROFESSIONAL' })
      .expect(400);
    const project = await createProject();
    await admin
      .patch(`/api/admin/projects/${project.id}`)
      .send({ type: 'PROFESSIONAL' })
      .expect(400);
  });

  it('a partial update leaves other fields alone', async () => {
    const project = await createProject({ featured: true, highlights: ['Kept'] });
    const updated = await admin
      .patch(`/api/admin/projects/${project.id}`)
      .send({ title: 'New title' })
      .expect(200);
    expect(updated.body).toMatchObject({
      title: 'New title',
      featured: true,
      highlights: ['Kept'],
    });
  });
});

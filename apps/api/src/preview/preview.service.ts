import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { PreviewContent, PreviewEntity, PreviewLink } from '@portfolio/shared';
import type { Env } from '../config/env.js';
import { PostsService } from '../posts/posts.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import { PREVIEW_TTL_MS, signPreviewToken, verifyPreviewToken } from './preview-token.js';

/** Private preview links for drafts and scheduled items (spec 001, 6.5). */
@Injectable()
export class PreviewService {
  private readonly secret: string;
  private readonly siteOrigin: string;

  constructor(
    private readonly projects: ProjectsService,
    private readonly posts: PostsService,
    config: ConfigService<Env, true>,
  ) {
    this.secret = config.get('PREVIEW_TOKEN_SECRET', { infer: true });
    this.siteOrigin = config.get('SITE_ORIGIN', { infer: true });
  }

  async createLink(entity: PreviewEntity, id: number): Promise<PreviewLink> {
    const item = await this.load(entity, id);
    if (!item) throw new NotFoundException(`${entity === 'post' ? 'Post' : 'Project'} not found`);
    const expiresAt = Date.now() + PREVIEW_TTL_MS;
    const token = signPreviewToken(
      this.secret,
      { entity, id, version: item.previewVersion },
      expiresAt,
    );
    const url = new URL(`/preview/${entity}/${id}`, this.siteOrigin);
    url.searchParams.set('token', token);
    return { url: url.href, expiresAt: new Date(expiresAt).toISOString() };
  }

  revokeLinks(entity: PreviewEntity, id: number): Promise<void> {
    return entity === 'post' ? this.posts.revokePreviews(id) : this.projects.revokePreviews(id);
  }

  /** The item if the token is valid; 404 otherwise, never saying why. */
  async getContent(entity: PreviewEntity, id: number, token: string): Promise<PreviewContent> {
    const item = await this.load(entity, id);
    const subject = { entity, id, version: item?.previewVersion ?? -1 };
    if (!item || !verifyPreviewToken(this.secret, subject, token, Date.now())) {
      throw new NotFoundException('Preview not found or expired');
    }
    return item.content;
  }

  private async load(
    entity: PreviewEntity,
    id: number,
  ): Promise<{ previewVersion: number; content: PreviewContent } | null> {
    if (entity === 'post') {
      const preview = await this.posts.getPreview(id);
      return (
        preview && {
          previewVersion: preview.previewVersion,
          content: { entity, post: preview.detail },
        }
      );
    }
    const preview = await this.projects.getPreview(id);
    return (
      preview && {
        previewVersion: preview.previewVersion,
        content: { entity, project: preview.detail },
      }
    );
  }
}

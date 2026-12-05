import { z } from 'zod';
import type { PostDetail } from './post.js';
import type { ProjectDetail } from './project.js';

export const previewEntitySchema = z.enum(['project', 'post']);
export type PreviewEntity = z.infer<typeof previewEntitySchema>;

export const previewQuerySchema = z.object({ token: z.string().min(10).max(500) });

export interface PreviewLink {
  url: string;
  expiresAt: string;
}

export type PreviewContent =
  | { entity: 'project'; project: ProjectDetail }
  | { entity: 'post'; post: PostDetail };

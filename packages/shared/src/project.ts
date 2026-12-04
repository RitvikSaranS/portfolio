import { z } from 'zod';
import { paginationQuerySchema, slugSchema } from './common.js';

export const createProjectSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(1).max(160),
  /** Short form: one or two sentences shown on cards. */
  summary: z.string().trim().min(1).max(400),
  /** Long form: Markdown case study (problem, approach, outcome). */
  content: z.string().default(''),
  role: z.string().trim().max(120).optional(),
  techStack: z.array(z.string().trim().min(1)).default([]),
  repoUrl: z.url().optional(),
  liveUrl: z.url().optional(),
  coverImageUrl: z.url().optional(),
  featured: z.boolean().default(false),
  sortOrder: z.number().int().default(0),
  startedAt: z.coerce.date().optional(),
  endedAt: z.coerce.date().optional(),
});

export const updateProjectSchema = createProjectSchema.partial();

export const listProjectsQuerySchema = paginationQuerySchema.extend({
  featured: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type ListProjectsQuery = z.infer<typeof listProjectsQuerySchema>;

/** Card-sized view used by lists. */
export interface ProjectSummary {
  slug: string;
  title: string;
  summary: string;
  role: string | null;
  techStack: string[];
  repoUrl: string | null;
  liveUrl: string | null;
  coverImageUrl: string | null;
  featured: boolean;
  startedAt: string | null;
  endedAt: string | null;
}

/** Full view used by the detail page. */
export interface ProjectDetail extends ProjectSummary {
  content: string;
  updatedAt: string;
}

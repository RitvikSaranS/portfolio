import { z } from 'zod';
import { AI_SUMMARY_MAX_LENGTH } from './ai-summary.js';
import type { CategoryRef } from './category.js';
import type { CoverImage } from './media.js';
import {
  optionalTextSchema,
  optionalUrlSchema,
  paginationQuerySchema,
  searchQuerySchema,
  slugSchema,
  techFilterSchema,
} from './common.js';
import { contentStateSchema, type ContentState } from './publishing.js';

export const projectTypeSchema = z.enum(['PROFESSIONAL', 'PERSONAL']);
export type ProjectType = z.infer<typeof projectTypeSchema>;

export const PROJECT_HIGHLIGHTS_MAX = 5;

/** Fields the admin editor sends. Visibility changes go through publishActionSchema. */
export const projectFieldsSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(1).max(160),
  /** Short form: one or two sentences shown on cards. */
  summary: z.string().trim().min(1).max(400),
  /** Long form: Markdown case study (problem, approach, outcome). */
  content: z.string(),
  type: projectTypeSchema,
  /** Required for professional projects. */
  company: optionalTextSchema(120),
  role: optionalTextSchema(120),
  /** Key results, shown first on the project page. */
  highlights: z.array(z.string().trim().min(1).max(160)).max(PROJECT_HIGHLIGHTS_MAX),
  aiSummary: optionalTextSchema(AI_SUMMARY_MAX_LENGTH),
  categoryIds: z.array(z.number().int().positive()).max(30),
  repoUrl: optionalUrlSchema,
  liveUrl: optionalUrlSchema,
  coverImageId: z.number().int().positive().nullable().optional(),
  featured: z.boolean(),
  sortOrder: z.number().int(),
  startedAt: z.coerce.date().nullable().optional(),
  endedAt: z.coerce.date().nullable().optional(),
  notifySubscribers: z.boolean(),
});

/** A professional project must name the company. Checked on the merged record for updates. */
export function projectCompanyError(type: ProjectType, company: string | null | undefined) {
  return type === 'PROFESSIONAL' && !company ? 'Professional projects need a company' : null;
}

/** Defaults apply only on create: a partial update must never reset fields it doesn't send. */
const projectCreateFieldsSchema = projectFieldsSchema.extend({
  content: projectFieldsSchema.shape.content.default(''),
  type: projectFieldsSchema.shape.type.default('PERSONAL'),
  highlights: projectFieldsSchema.shape.highlights.default([]),
  categoryIds: projectFieldsSchema.shape.categoryIds.default([]),
  featured: projectFieldsSchema.shape.featured.default(false),
  sortOrder: projectFieldsSchema.shape.sortOrder.default(0),
  notifySubscribers: projectFieldsSchema.shape.notifySubscribers.default(true),
});

export const createProjectSchema = projectCreateFieldsSchema.superRefine((value, ctx) => {
  const error = projectCompanyError(value.type, value.company);
  if (error) ctx.addIssue({ code: 'custom', path: ['company'], message: error });
});
export const updateProjectSchema = projectFieldsSchema.partial();

export const listProjectsQuerySchema = paginationQuerySchema.extend({
  type: z
    .enum(['professional', 'personal'])
    .transform((value) => value.toUpperCase() as ProjectType)
    .optional(),
  tech: techFilterSchema,
  q: searchQuerySchema,
  featured: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
});

export const adminListProjectsQuerySchema = paginationQuerySchema.extend({
  state: contentStateSchema.optional(),
  q: searchQuerySchema,
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type ListProjectsQuery = z.infer<typeof listProjectsQuerySchema>;
export type AdminListProjectsQuery = z.infer<typeof adminListProjectsQuerySchema>;

/** Card-sized view used by lists. */
export interface ProjectSummary {
  slug: string;
  title: string;
  summary: string;
  type: ProjectType;
  company: string | null;
  role: string | null;
  categories: CategoryRef[];
  repoUrl: string | null;
  liveUrl: string | null;
  coverImage: CoverImage | null;
  featured: boolean;
  startedAt: string | null;
  endedAt: string | null;
  publishedAt: string | null;
}

/** A post in a project's series, in part order. */
export interface SeriesPostRef {
  slug: string;
  title: string;
  excerpt: string;
  part: number;
  readingMinutes: number;
  publishedAt: string | null;
}

/** Full view used by the detail page. */
export interface ProjectDetail extends ProjectSummary {
  content: string;
  highlights: string[];
  hasAiSummary: boolean;
  series: SeriesPostRef[];
  updatedAt: string;
}

/** Project counts per type for the list tabs. */
export interface ProjectTypeCounts {
  all: number;
  professional: number;
  personal: number;
}

/** Admin list row. */
export interface AdminProjectSummary {
  id: number;
  slug: string;
  title: string;
  type: ProjectType;
  state: ContentState;
  publishedAt: string | null;
  updatedAt: string;
}

/** Everything the admin editor needs. */
export interface AdminProject extends AdminProjectSummary {
  summary: string;
  content: string;
  company: string | null;
  role: string | null;
  highlights: string[];
  aiSummary: string | null;
  categoryIds: number[];
  repoUrl: string | null;
  liveUrl: string | null;
  coverImageId: number | null;
  coverImage: CoverImage | null;
  previewVersion: number;
  featured: boolean;
  sortOrder: number;
  startedAt: string | null;
  endedAt: string | null;
  notifySubscribers: boolean;
  launchedAt: string | null;
  /** Posts in this project's series; deleted together with the project. */
  seriesPosts: { id: number; title: string; seriesOrder: number | null; state: ContentState }[];
}

export interface DeletedProject {
  deletedPosts: { id: number; title: string }[];
}

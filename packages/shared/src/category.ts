import { z } from 'zod';
import { slugSchema } from './common.js';

export const categoryGroupSchema = z.enum([
  'LANGUAGE',
  'FRONTEND',
  'BACKEND',
  'DATA',
  'CLOUD',
  'AI',
  'TOOLING',
  'OTHER',
]);
export type CategoryGroup = z.infer<typeof categoryGroupSchema>;

/** Display order and labels for category groups. */
export const CATEGORY_GROUP_LABELS: Record<CategoryGroup, string> = {
  LANGUAGE: 'Languages',
  FRONTEND: 'Frontend',
  BACKEND: 'Backend',
  DATA: 'Data',
  CLOUD: 'Cloud',
  AI: 'AI',
  TOOLING: 'Tooling',
  OTHER: 'Other',
};

export const createCategorySchema = z.object({
  name: z.string().trim().min(1).max(60),
  /** Generated from the name when omitted. */
  slug: slugSchema.optional(),
  group: categoryGroupSchema.default('OTHER'),
});
export const updateCategorySchema = createCategorySchema.partial();
export const mergeCategorySchema = z.object({ intoId: z.number().int().positive() });

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type MergeCategoryInput = z.infer<typeof mergeCategorySchema>;

/** A category as shown on a card or chip. */
export interface CategoryRef {
  slug: string;
  name: string;
  group: CategoryGroup;
}

/** Public category with counts of live items. */
export interface CategoryWithCounts extends CategoryRef {
  projectCount: number;
  postCount: number;
}

/** Admin category: counts include drafts and scheduled items. */
export interface AdminCategory extends CategoryWithCounts {
  id: number;
}

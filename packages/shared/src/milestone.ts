import { z } from 'zod';
import { optionalUrlSchema } from './common.js';

export const milestoneKindSchema = z.enum([
  'ROLE',
  'PROMOTION',
  'AWARD',
  'TALK',
  'CERTIFICATION',
  'EDUCATION',
  'LAUNCH',
  'OTHER',
]);
export type MilestoneKind = z.infer<typeof milestoneKindSchema>;

export const MILESTONE_KIND_LABELS: Record<MilestoneKind, string> = {
  ROLE: 'Role',
  PROMOTION: 'Promotion',
  AWARD: 'Award',
  TALK: 'Talk',
  CERTIFICATION: 'Certification',
  EDUCATION: 'Education',
  LAUNCH: 'Launch',
  OTHER: 'Milestone',
};

export const createMilestoneSchema = z.object({
  /** The day it happened, e.g. "2025-04-01". */
  date: z.coerce.date(),
  kind: milestoneKindSchema.default('OTHER'),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).default(''),
  url: optionalUrlSchema,
});
export const updateMilestoneSchema = z.object({
  date: z.coerce.date().optional(),
  kind: milestoneKindSchema.optional(),
  title: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(500).optional(),
  url: optionalUrlSchema,
});

export type CreateMilestoneInput = z.infer<typeof createMilestoneSchema>;
export type UpdateMilestoneInput = z.infer<typeof updateMilestoneSchema>;

export interface Milestone {
  id: number;
  /** YYYY-MM-DD */
  date: string;
  kind: MilestoneKind;
  title: string;
  description: string;
  url: string | null;
}

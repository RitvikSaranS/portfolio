import type { Milestone as MilestoneDto } from '@portfolio/shared';
import type { Milestone } from '../generated/prisma/client.js';

export function toMilestone(row: Milestone): MilestoneDto {
  return {
    id: row.id,
    date: row.date.toISOString().slice(0, 10),
    kind: row.kind,
    title: row.title,
    description: row.description,
    url: row.url,
  };
}

import { Injectable } from '@nestjs/common';
import type { CreateMilestoneInput, Milestone, UpdateMilestoneInput } from '@portfolio/shared';
import { toMilestone } from './milestones.mapper.js';
import { MilestonesRepository } from './milestones.repository.js';

/** Midnight UTC of the given day, so a milestone is a date, not a moment. */
function toDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

@Injectable()
export class MilestonesService {
  constructor(private readonly milestones: MilestonesRepository) {}

  async list(): Promise<Milestone[]> {
    return (await this.milestones.findAll()).map(toMilestone);
  }

  async create(input: CreateMilestoneInput): Promise<Milestone> {
    const row = await this.milestones.create({
      date: toDay(input.date),
      kind: input.kind,
      title: input.title,
      description: input.description,
      url: input.url ?? null,
    });
    return toMilestone(row);
  }

  async update(id: number, input: UpdateMilestoneInput): Promise<Milestone> {
    const row = await this.milestones.update(id, {
      ...(input.date && { date: toDay(input.date) }),
      ...(input.kind && { kind: input.kind }),
      ...(input.title !== undefined && { title: input.title }),
      ...(input.description !== undefined && { description: input.description }),
      ...(input.url !== undefined && { url: input.url }),
    });
    return toMilestone(row);
  }

  remove(id: number): Promise<void> {
    return this.milestones.delete(id);
  }
}

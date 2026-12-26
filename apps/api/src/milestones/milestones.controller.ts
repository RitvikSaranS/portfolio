import { Controller, Get } from '@nestjs/common';
import type { Milestone } from '@portfolio/shared';
import { MilestonesService } from './milestones.service.js';

/** Public: milestones for the journey timeline, newest first. */
@Controller('milestones')
export class MilestonesController {
  constructor(private readonly milestonesService: MilestonesService) {}

  @Get()
  list(): Promise<Milestone[]> {
    return this.milestonesService.list();
  }
}

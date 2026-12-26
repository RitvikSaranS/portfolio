import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import {
  createMilestoneSchema,
  idSchema,
  updateMilestoneSchema,
  type CreateMilestoneInput,
  type Milestone,
  type UpdateMilestoneInput,
} from '@portfolio/shared';
import { Audited } from '../audit/audited.decorator.js';
import { AdminOnly } from '../common/decorators/admin-only.decorator.js';
import { MilestonesService } from './milestones.service.js';

@Controller('admin/milestones')
@AdminOnly()
export class AdminMilestonesController {
  constructor(private readonly milestonesService: MilestonesService) {}

  @Get()
  list(): Promise<Milestone[]> {
    return this.milestonesService.list();
  }

  @Post()
  @Audited({ entity: 'milestone', action: 'CREATE' })
  create(@Body({ schema: createMilestoneSchema }) input: CreateMilestoneInput): Promise<Milestone> {
    return this.milestonesService.create(input);
  }

  @Patch(':id')
  @Audited({ entity: 'milestone', action: 'UPDATE' })
  update(
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: updateMilestoneSchema }) input: UpdateMilestoneInput,
  ): Promise<Milestone> {
    return this.milestonesService.update(id, input);
  }

  @Delete(':id')
  @Audited({ entity: 'milestone', action: 'DELETE' })
  @HttpCode(204)
  remove(@Param('id', { schema: idSchema }) id: number): Promise<void> {
    return this.milestonesService.remove(id);
  }
}

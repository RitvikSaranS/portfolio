import { Module } from '@nestjs/common';
import { AdminMilestonesController } from './admin-milestones.controller.js';
import { MilestonesController } from './milestones.controller.js';
import { MilestonesRepository } from './milestones.repository.js';
import { MilestonesService } from './milestones.service.js';

@Module({
  controllers: [MilestonesController, AdminMilestonesController],
  providers: [MilestonesService, MilestonesRepository],
})
export class MilestonesModule {}

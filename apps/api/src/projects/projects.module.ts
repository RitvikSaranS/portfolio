import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module.js';
import { AdminProjectsController } from './admin-projects.controller.js';
import { ProjectsController } from './projects.controller.js';
import { ProjectsRepository } from './projects.repository.js';
import { ProjectsService } from './projects.service.js';

@Module({
  imports: [CategoriesModule],
  controllers: [ProjectsController, AdminProjectsController],
  providers: [ProjectsService, ProjectsRepository],
  exports: [ProjectsService],
})
export class ProjectsModule {}

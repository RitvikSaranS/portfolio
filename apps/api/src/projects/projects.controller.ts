import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import {
  createProjectSchema,
  listProjectsQuerySchema,
  slugSchema,
  updateProjectSchema,
  type CreateProjectInput,
  type ListProjectsQuery,
  type Paginated,
  type ProjectDetail,
  type ProjectSummary,
  type UpdateProjectInput,
} from '@portfolio/shared';
import { AdminOnly } from '../common/decorators/admin-only.decorator.js';
import { ProjectsService } from './projects.service.js';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  list(
    @Query({ schema: listProjectsQuerySchema }) query: ListProjectsQuery,
  ): Promise<Paginated<ProjectSummary>> {
    return this.projectsService.list(query);
  }

  @Get(':slug')
  get(@Param('slug', { schema: slugSchema }) slug: string): Promise<ProjectDetail> {
    return this.projectsService.getBySlug(slug);
  }

  @Post()
  @AdminOnly()
  create(@Body({ schema: createProjectSchema }) input: CreateProjectInput): Promise<ProjectDetail> {
    return this.projectsService.create(input);
  }

  @Patch(':slug')
  @AdminOnly()
  update(
    @Param('slug', { schema: slugSchema }) slug: string,
    @Body({ schema: updateProjectSchema }) input: UpdateProjectInput,
  ): Promise<ProjectDetail> {
    return this.projectsService.update(slug, input);
  }

  @Delete(':slug')
  @AdminOnly()
  @HttpCode(204)
  remove(@Param('slug', { schema: slugSchema }) slug: string): Promise<void> {
    return this.projectsService.remove(slug);
  }
}

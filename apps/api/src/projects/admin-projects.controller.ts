import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import {
  adminListProjectsQuerySchema,
  createProjectSchema,
  idSchema,
  publishActionSchema,
  updateProjectSchema,
  type AdminListProjectsQuery,
  type AdminProject,
  type AdminProjectSummary,
  type CreateProjectInput,
  type DeletedProject,
  type Paginated,
  type PublishAction,
  type UpdateProjectInput,
} from '@portfolio/shared';
import type { Request } from 'express';
import { Audited } from '../audit/audited.decorator.js';
import { VISIBILITY_AUDIT } from '../common/publishing/apply-action.js';
import { AdminOnly } from '../common/decorators/admin-only.decorator.js';
import { ProjectsService } from './projects.service.js';

/** Admin: every state, addressed by id (slugs are editable). */
@Controller('admin/projects')
@AdminOnly()
export class AdminProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  list(
    @Query({ schema: adminListProjectsQuerySchema }) query: AdminListProjectsQuery,
  ): Promise<Paginated<AdminProjectSummary>> {
    return this.projectsService.listForAdmin(query);
  }

  @Get(':id')
  get(@Param('id', { schema: idSchema }) id: number): Promise<AdminProject> {
    return this.projectsService.getForAdmin(id);
  }

  @Post()
  @Audited({ entity: 'project', action: 'CREATE' })
  create(@Body({ schema: createProjectSchema }) input: CreateProjectInput): Promise<AdminProject> {
    return this.projectsService.create(input);
  }

  @Patch(':id')
  @Audited({ entity: 'project', action: 'UPDATE' })
  update(
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: updateProjectSchema }) input: UpdateProjectInput,
  ): Promise<AdminProject> {
    return this.projectsService.update(id, input);
  }

  /** Save as draft, publish now, or schedule. */
  @Post(':id/visibility')
  @HttpCode(200)
  @Audited({
    entity: 'project',
    action: (request: Request) => VISIBILITY_AUDIT[(request.body as PublishAction).action],
  })
  changeVisibility(
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: publishActionSchema }) action: PublishAction,
  ): Promise<AdminProject> {
    return this.projectsService.changeVisibility(id, action);
  }

  /** Deletes the project and its series posts; returns the posts deleted with it. */
  @Delete(':id')
  @Audited({ entity: 'project', action: 'DELETE' })
  remove(@Param('id', { schema: idSchema }) id: number): Promise<DeletedProject> {
    return this.projectsService.remove(id);
  }
}

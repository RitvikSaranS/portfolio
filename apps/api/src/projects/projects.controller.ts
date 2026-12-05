import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  listProjectsQuerySchema,
  slugSchema,
  type AiSummary,
  type ListProjectsQuery,
  type Paginated,
  type ProjectDetail,
  type ProjectSummary,
  type ProjectTypeCounts,
} from '@portfolio/shared';
import { ProjectsService } from './projects.service.js';

/** Public, read-only. Only live projects are ever returned. */
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  list(
    @Query({ schema: listProjectsQuerySchema }) query: ListProjectsQuery,
  ): Promise<Paginated<ProjectSummary>> {
    return this.projectsService.listLive(query);
  }

  /** Counts for the All / Professional / Personal tabs. Declared before :slug. */
  @Get('counts')
  counts(): Promise<ProjectTypeCounts> {
    return this.projectsService.countLiveByType();
  }

  @Get(':slug')
  get(@Param('slug', { schema: slugSchema }) slug: string): Promise<ProjectDetail> {
    return this.projectsService.getLiveBySlug(slug);
  }

  @Get(':slug/ai-summary')
  aiSummary(@Param('slug', { schema: slugSchema }) slug: string): Promise<AiSummary> {
    return this.projectsService.getLiveAiSummary(slug);
  }
}

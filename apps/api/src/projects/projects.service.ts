import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  CreateProjectInput,
  ListProjectsQuery,
  Paginated,
  ProjectDetail,
  ProjectSummary,
  UpdateProjectInput,
} from '@portfolio/shared';
import { paginate, toSkipTake } from '../common/utils/pagination.js';
import { toProjectDetail, toProjectSummary } from './projects.mapper.js';
import { ProjectsRepository } from './projects.repository.js';

@Injectable()
export class ProjectsService {
  constructor(private readonly projects: ProjectsRepository) {}

  async list(query: ListProjectsQuery): Promise<Paginated<ProjectSummary>> {
    const [items, total] = await this.projects.findMany(
      { featured: query.featured },
      toSkipTake(query),
    );
    return paginate(items.map(toProjectSummary), total, query);
  }

  async getBySlug(slug: string): Promise<ProjectDetail> {
    const project = await this.projects.findBySlug(slug);
    if (!project) {
      throw new NotFoundException(`Project "${slug}" not found`);
    }
    return toProjectDetail(project);
  }

  async create(input: CreateProjectInput): Promise<ProjectDetail> {
    return toProjectDetail(await this.projects.create(input));
  }

  async update(slug: string, input: UpdateProjectInput): Promise<ProjectDetail> {
    return toProjectDetail(await this.projects.update(slug, input));
  }

  remove(slug: string): Promise<void> {
    return this.projects.delete(slug);
  }
}

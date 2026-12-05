import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  deriveState,
  projectCompanyError,
  type AdminListProjectsQuery,
  type AdminProject,
  type AdminProjectSummary,
  type AiSummary,
  type CreateProjectInput,
  type DeletedProject,
  type ListProjectsQuery,
  type Paginated,
  type ProjectDetail,
  type ProjectSummary,
  type ProjectTypeCounts,
  type PublishAction,
  type UpdateProjectInput,
} from '@portfolio/shared';
import { CategoriesService } from '../categories/categories.service.js';
import { coverOnCreate, coverOnUpdate } from '../media/cover.js';
import { MediaService } from '../media/media.service.js';
import { LaunchService } from '../launch/launch.service.js';
import { applyPublishActionOrThrow } from '../common/publishing/apply-action.js';
import { paginate, toSkipTake } from '../common/utils/pagination.js';
import {
  toAdminProject,
  toAdminProjectSummary,
  toProjectDetail,
  toProjectSummary,
} from './projects.mapper.js';
import { ProjectsRepository } from './projects.repository.js';

@Injectable()
export class ProjectsService {
  constructor(
    private readonly projects: ProjectsRepository,
    private readonly categories: CategoriesService,
    private readonly media: MediaService,
    private readonly launch: LaunchService,
  ) {}

  // ---- Public (live only) ----

  async listLive(query: ListProjectsQuery): Promise<Paginated<ProjectSummary>> {
    const [items, total] = await this.projects.findLive(
      { type: query.type, tech: query.tech, q: query.q, featured: query.featured },
      toSkipTake(query),
      new Date(),
    );
    return paginate(items.map(toProjectSummary), total, query);
  }

  async countLiveByType(): Promise<ProjectTypeCounts> {
    const counts = await this.projects.countLiveByType(new Date());
    return {
      all: counts.PROFESSIONAL + counts.PERSONAL,
      professional: counts.PROFESSIONAL,
      personal: counts.PERSONAL,
    };
  }

  async getLiveBySlug(slug: string): Promise<ProjectDetail> {
    const now = new Date();
    const project = await this.projects.findLiveBySlug(slug, now);
    if (!project) throw new NotFoundException(`Project "${slug}" not found`);
    return toProjectDetail(project, await this.projects.findLiveSeries(project.id, now));
  }

  async getLiveAiSummary(slug: string): Promise<AiSummary> {
    const project = await this.projects.findLiveBySlug(slug, new Date());
    if (!project?.aiSummary) throw new NotFoundException('No AI summary for this project');
    return { summary: project.aiSummary, updatedAt: project.updatedAt.toISOString() };
  }

  // ---- Admin (every state) ----

  async listForAdmin(query: AdminListProjectsQuery): Promise<Paginated<AdminProjectSummary>> {
    const now = new Date();
    const [items, total] = await this.projects.findForAdmin(
      { state: query.state, q: query.q },
      toSkipTake(query),
      now,
    );
    return paginate(
      items.map((item) => toAdminProjectSummary(item, now)),
      total,
      query,
    );
  }

  async getForAdmin(id: number): Promise<AdminProject> {
    const project = await this.projects.findByIdForAdmin(id);
    if (!project) throw new NotFoundException('Project not found');
    return toAdminProject(project, new Date());
  }

  async create(input: CreateProjectInput): Promise<AdminProject> {
    await this.categories.assertExist(input.categoryIds);
    await this.media.assertCover(input.coverImageId);
    const { categoryIds, coverImageId, ...fields } = input;
    const id = await this.projects.create({
      ...fields,
      categories: { connect: categoryIds.map((categoryId) => ({ id: categoryId })) },
      coverImage: coverOnCreate(coverImageId),
    });
    return this.getForAdmin(id);
  }

  async update(id: number, input: UpdateProjectInput): Promise<AdminProject> {
    const existing = await this.projects.findByIdForAdmin(id);
    if (!existing) throw new NotFoundException('Project not found');

    const companyError = projectCompanyError(
      input.type ?? existing.type,
      input.company === undefined ? existing.company : input.company,
    );
    if (companyError) throw new BadRequestException(companyError);
    await this.categories.assertExist(input.categoryIds);
    await this.media.assertCover(input.coverImageId);

    const { categoryIds, coverImageId, ...fields } = input;
    const slugChanged = input.slug !== undefined && input.slug !== existing.slug;
    const isLive = deriveState(existing.status, existing.publishedAt, new Date()) === 'live';
    await this.projects.update(
      id,
      {
        ...fields,
        ...(categoryIds && {
          categories: { set: categoryIds.map((categoryId) => ({ id: categoryId })) },
        }),
        coverImage: coverOnUpdate(coverImageId),
      },
      slugChanged && isLive ? existing.slug : undefined,
    );
    return this.getForAdmin(id);
  }

  async changeVisibility(id: number, action: PublishAction): Promise<AdminProject> {
    const existing = await this.projects.findByIdForAdmin(id);
    if (!existing) throw new NotFoundException('Project not found');
    const next = applyPublishActionOrThrow(existing, action, new Date());
    await this.projects.update(id, next);
    // Publishing now: run the go-live steps immediately instead of within the minute.
    if (action.action === 'publish') await this.launch.launchDue();
    return this.getForAdmin(id);
  }

  async remove(id: number): Promise<DeletedProject> {
    if (!(await this.projects.exists(id))) throw new NotFoundException('Project not found');
    return { deletedPosts: await this.projects.delete(id) };
  }

  // ---- Preview links ----

  /** The saved version in any state, as the public page would show it. */
  async getPreview(id: number): Promise<{ detail: ProjectDetail; previewVersion: number } | null> {
    const project = await this.projects.findByIdWithCategories(id);
    if (!project) return null;
    const series = await this.projects.findLiveSeries(project.id, new Date());
    return { detail: toProjectDetail(project, series), previewVersion: project.previewVersion };
  }

  async revokePreviews(id: number): Promise<void> {
    if (!(await this.projects.exists(id))) throw new NotFoundException('Project not found');
    await this.projects.bumpPreviewVersion(id);
  }

  /** Used by posts to validate a series link. */
  exists(id: number): Promise<boolean> {
    return this.projects.exists(id);
  }
}

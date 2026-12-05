import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  slugify,
  type AdminCategory,
  type CategoryWithCounts,
  type CreateCategoryInput,
  type UpdateCategoryInput,
} from '@portfolio/shared';
import { toAdminCategory, toCategoryWithCounts } from './categories.mapper.js';
import { CategoriesRepository } from './categories.repository.js';

@Injectable()
export class CategoriesService {
  constructor(private readonly categories: CategoriesRepository) {}

  /** Public: categories with at least one live project or post. */
  async listLive(): Promise<CategoryWithCounts[]> {
    const categories = await this.categories.findAllWithLiveCounts(new Date());
    return categories
      .map(toCategoryWithCounts)
      .filter((category) => category.projectCount + category.postCount > 0);
  }

  async getLive(slug: string): Promise<CategoryWithCounts> {
    const category = (await this.listLive()).find((item) => item.slug === slug);
    if (!category) throw new NotFoundException(`Category "${slug}" not found`);
    return category;
  }

  async listAll(): Promise<AdminCategory[]> {
    return (await this.categories.findAllWithCounts()).map(toAdminCategory);
  }

  async create(input: CreateCategoryInput): Promise<AdminCategory> {
    const slug = input.slug ?? slugify(input.name);
    if (!slug) throw new BadRequestException('The name needs at least one letter or digit');
    const created = await this.categories.create({ ...input, slug });
    return this.getAdmin(created.id);
  }

  async update(id: number, input: UpdateCategoryInput): Promise<AdminCategory> {
    await this.categories.update(id, input);
    return this.getAdmin(id);
  }

  async remove(id: number): Promise<void> {
    const category = await this.categories.findById(id);
    if (!category) throw new NotFoundException('Category not found');
    if (category._count.projects + category._count.posts > 0) {
      throw new ConflictException('This category is in use. Merge it into another one instead.');
    }
    await this.categories.delete(id);
  }

  async merge(id: number, intoId: number): Promise<AdminCategory> {
    if (id === intoId) throw new BadRequestException('Pick a different category to merge into');
    const [from, into] = await Promise.all([
      this.categories.findById(id),
      this.categories.findById(intoId),
    ]);
    if (!from || !into) throw new NotFoundException('Category not found');
    await this.categories.merge(id, intoId);
    return this.getAdmin(intoId);
  }

  /** Rejects unknown ids with a 400 before they reach a relation update. */
  async assertExist(ids: number[] | undefined): Promise<void> {
    if (!ids?.length) return;
    const unique = [...new Set(ids)];
    if ((await this.categories.countByIds(unique)) !== unique.length) {
      throw new BadRequestException('One or more categories do not exist');
    }
  }

  private async getAdmin(id: number): Promise<AdminCategory> {
    const category = await this.categories.findById(id);
    if (!category) throw new NotFoundException('Category not found');
    return toAdminCategory(category);
  }
}

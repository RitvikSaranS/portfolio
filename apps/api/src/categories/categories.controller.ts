import { Controller, Get, Param } from '@nestjs/common';
import { slugSchema, type CategoryWithCounts } from '@portfolio/shared';
import { CategoriesService } from './categories.service.js';

/** Public: technologies with counts of live projects and posts. */
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  list(): Promise<CategoryWithCounts[]> {
    return this.categoriesService.listLive();
  }

  @Get(':slug')
  get(@Param('slug', { schema: slugSchema }) slug: string): Promise<CategoryWithCounts> {
    return this.categoriesService.getLive(slug);
  }
}

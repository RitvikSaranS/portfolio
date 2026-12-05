import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import {
  createCategorySchema,
  idSchema,
  mergeCategorySchema,
  updateCategorySchema,
  type AdminCategory,
  type CreateCategoryInput,
  type MergeCategoryInput,
  type UpdateCategoryInput,
} from '@portfolio/shared';
import { Audited } from '../audit/audited.decorator.js';
import { AdminOnly } from '../common/decorators/admin-only.decorator.js';
import { CategoriesService } from './categories.service.js';

@Controller('admin/categories')
@AdminOnly()
export class AdminCategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  list(): Promise<AdminCategory[]> {
    return this.categoriesService.listAll();
  }

  @Post()
  @Audited({ entity: 'category', action: 'CREATE' })
  create(
    @Body({ schema: createCategorySchema }) input: CreateCategoryInput,
  ): Promise<AdminCategory> {
    return this.categoriesService.create(input);
  }

  @Patch(':id')
  @Audited({ entity: 'category', action: 'UPDATE' })
  update(
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: updateCategorySchema }) input: UpdateCategoryInput,
  ): Promise<AdminCategory> {
    return this.categoriesService.update(id, input);
  }

  @Delete(':id')
  @Audited({ entity: 'category', action: 'DELETE' })
  @HttpCode(204)
  remove(@Param('id', { schema: idSchema }) id: number): Promise<void> {
    return this.categoriesService.remove(id);
  }

  @Post(':id/merge')
  @Audited({ entity: 'category', action: 'MERGE' })
  @HttpCode(200)
  merge(
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: mergeCategorySchema }) input: MergeCategoryInput,
  ): Promise<AdminCategory> {
    return this.categoriesService.merge(id, input.intoId);
  }
}

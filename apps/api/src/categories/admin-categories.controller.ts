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
  create(
    @Body({ schema: createCategorySchema }) input: CreateCategoryInput,
  ): Promise<AdminCategory> {
    return this.categoriesService.create(input);
  }

  @Patch(':id')
  update(
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: updateCategorySchema }) input: UpdateCategoryInput,
  ): Promise<AdminCategory> {
    return this.categoriesService.update(id, input);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', { schema: idSchema }) id: number): Promise<void> {
    return this.categoriesService.remove(id);
  }

  @Post(':id/merge')
  @HttpCode(200)
  merge(
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: mergeCategorySchema }) input: MergeCategoryInput,
  ): Promise<AdminCategory> {
    return this.categoriesService.merge(id, input.intoId);
  }
}

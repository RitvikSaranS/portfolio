import type {
  AdminCategory,
  CategoryRef,
  CategoryWithCounts as CategoryWithCountsDto,
} from '@portfolio/shared';
import type { Category } from '../generated/prisma/client.js';
import type { CategoryWithCounts } from './categories.repository.js';

export function toCategoryRef(category: Category): CategoryRef {
  return { slug: category.slug, name: category.name, group: category.group };
}

export function toCategoryWithCounts(category: CategoryWithCounts): CategoryWithCountsDto {
  return {
    ...toCategoryRef(category),
    projectCount: category._count.projects,
    postCount: category._count.posts,
  };
}

export function toAdminCategory(category: CategoryWithCounts): AdminCategory {
  return { id: category.id, ...toCategoryWithCounts(category) };
}

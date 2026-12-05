import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module.js';
import { ProjectsModule } from '../projects/projects.module.js';
import { AdminPostsController } from './admin-posts.controller.js';
import { PostsController } from './posts.controller.js';
import { PostsRepository } from './posts.repository.js';
import { PostsService } from './posts.service.js';

@Module({
  imports: [CategoriesModule, ProjectsModule],
  controllers: [PostsController, AdminPostsController],
  providers: [PostsService, PostsRepository],
})
export class PostsModule {}

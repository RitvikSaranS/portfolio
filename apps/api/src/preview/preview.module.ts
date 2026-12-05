import { Module } from '@nestjs/common';
import { PostsModule } from '../posts/posts.module.js';
import { ProjectsModule } from '../projects/projects.module.js';
import { AdminPreviewController, PreviewController } from './preview.controller.js';
import { PreviewService } from './preview.service.js';

@Module({
  imports: [ProjectsModule, PostsModule],
  controllers: [PreviewController, AdminPreviewController],
  providers: [PreviewService],
})
export class PreviewModule {}

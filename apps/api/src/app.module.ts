import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import type { Request } from 'express';
import { AuditModule } from './audit/audit.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { MilestonesModule } from './milestones/milestones.module.js';
import { isInternalRequest } from './common/http/internal-request.js';
import { validateEnv, type Env } from './config/env.js';
import { EmailModule } from './email/email.module.js';
import { HealthController } from './health/health.controller.js';
import { LaunchModule } from './launch/launch.module.js';
import { MediaModule } from './media/media.module.js';
import { NewsletterModule } from './newsletter/newsletter.module.js';
import { PostsModule } from './posts/posts.module.js';
import { PreviewModule } from './preview/preview.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ProjectsModule } from './projects/projects.module.js';
import { RedirectsModule } from './redirects/redirects.module.js';
import { ViewsModule } from './views/views.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true, validate: validateEnv }),
    // Per IP. Public reads: 300 a minute; routes override with @Throttle (spec 001, 11.6).
    // The website's own server-side requests are exempt (they share one IP).
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        throttlers: [{ name: 'default', ttl: 60_000, limit: 300 }],
        skipIf: (context) =>
          !config.get('RATE_LIMIT_ENABLED', { infer: true }) ||
          isInternalRequest(
            context.switchToHttp().getRequest<Request>(),
            config.get('INTERNAL_SECRET', { infer: true }),
          ),
      }),
    }),
    ScheduleModule.forRoot(),
    PrismaModule,
    AuditModule,
    AuthModule,
    LaunchModule,
    EmailModule,
    CategoriesModule,
    MilestonesModule,
    ViewsModule,
    ProjectsModule,
    PostsModule,
    MediaModule,
    PreviewModule,
    NewsletterModule,
    RedirectsModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}

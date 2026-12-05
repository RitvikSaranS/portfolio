import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { cacheTags } from '@portfolio/shared';
import { AuditService } from '../audit/audit.service.js';
import type { Env } from '../config/env.js';
import { LaunchRepository, type DueItem } from './launch.repository.js';
import { WebCacheService } from './web-cache.service.js';

/** Runs after an item goes live, e.g. the newsletter announcing it (Phase 6). */
export type LaunchListener = (item: DueItem) => Promise<void>;

/** Website cache tags that change when an item goes live. */
export function launchTags(item: DueItem): string[] {
  const tags: string[] = [cacheTags.categories];
  if (item.entity === 'project') tags.push(cacheTags.projects, cacheTags.project(item.slug));
  else tags.push(cacheTags.posts, cacheTags.post(item.slug));
  if (item.projectSlug) tags.push(cacheTags.project(item.projectSlug));
  return tags;
}

/**
 * Spec 001, 6.4. Every minute (and right after "Publish now"), find items that
 * became live, claim each one exactly once, refresh the website and notify listeners.
 */
@Injectable()
export class LaunchService {
  private readonly logger = new Logger(LaunchService.name);
  private readonly listeners: LaunchListener[] = [];
  private readonly jobsEnabled: boolean;
  private running: Promise<DueItem[]> | null = null;

  constructor(
    private readonly launches: LaunchRepository,
    private readonly webCache: WebCacheService,
    private readonly audit: AuditService,
    config: ConfigService<Env, true>,
  ) {
    this.jobsEnabled = config.get('JOBS_ENABLED', { infer: true });
  }

  onLaunch(listener: LaunchListener): void {
    this.listeners.push(listener);
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async scheduled(): Promise<void> {
    if (this.jobsEnabled) await this.launchDue();
  }

  /** Launches everything due. Overlapping calls share one run. */
  launchDue(now = new Date()): Promise<DueItem[]> {
    this.running ??= this.run(now).finally(() => (this.running = null));
    return this.running;
  }

  private async run(now: Date): Promise<DueItem[]> {
    const launched: DueItem[] = [];
    for (const item of await this.launches.findDue(now)) {
      if (!(await this.launches.claim(item.entity, item.id, now))) continue;
      launched.push(item);
      await this.audit.record({ action: 'LAUNCHED', entity: item.entity, entityId: item.id });
      for (const listener of this.listeners) {
        await listener(item).catch((error: unknown) =>
          this.logger.error(`Launch listener failed for ${item.entity} ${item.id}`, error as Error),
        );
      }
    }
    if (launched.length) {
      await this.webCache.refresh([...new Set(launched.flatMap(launchTags))]);
      this.logger.log(`Launched ${launched.length} item(s)`);
    }
    return launched;
  }
}

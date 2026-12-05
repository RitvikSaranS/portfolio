import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import type {
  AdminSubscriber,
  ListSubscribersQuery,
  Paginated,
  SubscribeInput,
  SubscriberCounts,
  TestEmailResult,
} from '@portfolio/shared';
import type { Env } from '../config/env.js';
import { paginate, toSkipTake } from '../common/utils/pagination.js';
import { EmailService } from '../email/email.service.js';
import type { AnnouncementPayload } from '../email/templates/announcement.js';
import type { Unsubscribe } from '../email/templates/layout.js';
import { LaunchService } from '../launch/launch.service.js';
import type { DueItem, LaunchEntity } from '../launch/launch.repository.js';
import { mediaPath } from '../media/media.mapper.js';
import { readingMinutes } from '../posts/reading-time.js';
import { AnnouncementsRepository } from './announcements.repository.js';
import {
  hashConfirmToken,
  newConfirmToken,
  unsubscribeToken,
  verifyUnsubscribeToken,
} from './newsletter-tokens.js';
import { toAdminSubscriber } from './newsletter.mapper.js';
import { SubscribersRepository } from './subscribers.repository.js';

const HOUR_MS = 60 * 60 * 1000;
export const CONFIRM_TTL_HOURS = 48;
/** At most one confirmation email per address per 10 minutes. */
const CONFIRM_RESEND_MS = 10 * 60 * 1000;
const PENDING_TTL_MS = 7 * 24 * HOUR_MS;

/** Double opt-in, unsubscribe, and announcing new content (spec 001, 7). */
@Injectable()
export class NewsletterService implements OnModuleInit {
  private readonly logger = new Logger(NewsletterService.name);
  private readonly siteOrigin: string;
  private readonly tokenSecret: string;
  private readonly jobsEnabled: boolean;

  constructor(
    private readonly subscribers: SubscribersRepository,
    private readonly content: AnnouncementsRepository,
    private readonly email: EmailService,
    private readonly launch: LaunchService,
    config: ConfigService<Env, true>,
  ) {
    this.siteOrigin = config.get('SITE_ORIGIN', { infer: true });
    this.tokenSecret = config.get('NEWSLETTER_TOKEN_SECRET', { infer: true });
    this.jobsEnabled = config.get('JOBS_ENABLED', { infer: true });
  }

  onModuleInit(): void {
    this.launch.onLaunch(async (item) => {
      await this.announce(item);
    });
  }

  // ---- Subscribing ----

  /**
   * Always resolves the same way, whatever the address's state, so the response
   * never reveals who is subscribed. A filled honeypot is silently ignored.
   */
  async subscribe(input: SubscribeInput, ip: string | null, now = new Date()): Promise<void> {
    if (input.website) return;
    const existing = await this.subscribers.findByEmail(input.email);
    if (existing?.status === 'ACTIVE') return;
    if (
      existing?.confirmSentAt &&
      now.getTime() - existing.confirmSentAt.getTime() < CONFIRM_RESEND_MS
    ) {
      return;
    }

    const { token, hash } = newConfirmToken();
    const confirmation = {
      status: 'PENDING' as const,
      confirmTokenHash: hash,
      confirmExpiresAt: new Date(now.getTime() + CONFIRM_TTL_HOURS * HOUR_MS),
      confirmSentAt: now,
      consentAt: now,
      consentIp: ip,
    };
    const subscriber = existing
      ? await this.subscribers.update(existing.id, { ...confirmation, unsubscribedAt: null })
      : await this.subscribers.create({ email: input.email, ...confirmation });

    await this.email.queue([
      {
        dedupeKey: `confirm:sub:${subscriber.id}:${now.getTime()}`,
        to: subscriber.email,
        template: 'confirm',
        payload: {
          confirmUrl: `${this.siteOrigin}/newsletter/confirm?token=${token}`,
          expiresInHours: CONFIRM_TTL_HOURS,
        },
        subscriberId: subscriber.id,
      },
    ]);
  }

  /** Single use, within 48 hours. Sends the welcome email. */
  async confirm(token: string, now = new Date()): Promise<void> {
    const subscriber = await this.subscribers.confirm(hashConfirmToken(token), now);
    if (!subscriber) throw new BadRequestException('This link has expired or was already used');

    const posts = await this.content.findLatestLivePosts(3, now);
    await this.email.queue([
      {
        dedupeKey: `welcome:sub:${subscriber.id}:${now.getTime()}`,
        to: subscriber.email,
        template: 'welcome',
        payload: {
          siteUrl: this.siteOrigin,
          latestPosts: posts.map((post) => ({
            title: post.title,
            excerpt: post.excerpt,
            url: `${this.siteOrigin}/blog/${post.slug}`,
          })),
          unsubscribe: this.unsubscribeLinks(subscriber.id),
        },
        subscriberId: subscriber.id,
      },
    ]);
  }

  /** Idempotent. Unsubscribed addresses are kept, so they're never emailed again. */
  async unsubscribe(token: string, now = new Date()): Promise<void> {
    const id = verifyUnsubscribeToken(this.tokenSecret, token);
    if (!id) throw new BadRequestException('This unsubscribe link is not valid');
    const subscriber = await this.subscribers.findById(id);
    if (subscriber && subscriber.status !== 'UNSUBSCRIBED') {
      await this.subscribers.update(id, {
        status: 'UNSUBSCRIBED',
        unsubscribedAt: now,
        confirmTokenHash: null,
        confirmExpiresAt: null,
      });
    }
  }

  // ---- Announcing ----

  /** Launch listener: one email per active subscriber, once per item (dedupe key). */
  async announce(item: DueItem): Promise<number> {
    if (!item.notifySubscribers) return 0;
    const payload = await this.announcement(item.entity, item.id);
    if (!payload) return 0;
    const subscribers = await this.subscribers.findActive();
    const queued = await this.email.queue(
      subscribers.map((subscriber) => ({
        dedupeKey: `announce:${item.entity}:${item.id}:sub:${subscriber.id}`,
        to: subscriber.email,
        template: item.entity === 'post' ? 'new-post' : 'new-project',
        payload: { ...payload, unsubscribe: this.unsubscribeLinks(subscriber.id) },
        subscriberId: subscriber.id,
      })),
    );
    this.logger.log(`Queued ${queued} announcement(s) for ${item.entity} ${item.id}`);
    return queued;
  }

  /** The announcement for any state (drafts too), sent only to the owner. */
  async sendTest(entity: LaunchEntity, id: number, to: string): Promise<TestEmailResult> {
    const payload = await this.announcement(entity, id);
    if (!payload)
      throw new NotFoundException(`${entity === 'post' ? 'Post' : 'Project'} not found`);
    await this.email.queue([
      {
        dedupeKey: `test:${entity}:${id}:${Date.now()}`,
        to,
        template: 'test',
        payload: { ...payload, test: true },
      },
    ]);
    return { to };
  }

  private async announcement(
    entity: LaunchEntity,
    id: number,
  ): Promise<AnnouncementPayload | null> {
    const cover = (media: { key: string; alt: string; status: string } | null) =>
      media?.status === 'READY'
        ? { url: `${this.siteOrigin}${mediaPath(media.key)}`, alt: media.alt }
        : null;

    if (entity === 'post') {
      const post = await this.content.findPost(id);
      if (!post) return null;
      const part =
        post.project && post.seriesOrder
          ? ` · Part ${post.seriesOrder} of ${post.project.title}`
          : '';
      return {
        kind: 'post',
        title: post.title,
        teaser: post.excerpt,
        url: `${this.siteOrigin}/blog/${post.slug}`,
        meta: `${readingMinutes(post.content)} min read${part}`,
        categories: post.categories.map((category) => category.name),
        highlights: [],
        cover: cover(post.coverImage),
      };
    }
    const project = await this.content.findProject(id);
    if (!project) return null;
    const type = project.type === 'PROFESSIONAL' ? 'Professional project' : 'Personal project';
    return {
      kind: 'project',
      title: project.title,
      teaser: project.summary,
      url: `${this.siteOrigin}/projects/${project.slug}`,
      meta: project.company ? `${type} · ${project.company}` : type,
      categories: project.categories.map((category) => category.name),
      highlights: project.highlights.slice(0, 3),
      cover: cover(project.coverImage),
    };
  }

  private unsubscribeLinks(subscriberId: number): Unsubscribe {
    const token = unsubscribeToken(this.tokenSecret, subscriberId);
    return {
      pageUrl: `${this.siteOrigin}/newsletter/unsubscribe?token=${token}`,
      oneClickUrl: `${this.siteOrigin}/api/newsletter/unsubscribe/one-click?token=${token}`,
    };
  }

  // ---- Admin ----

  async list(query: ListSubscribersQuery): Promise<Paginated<AdminSubscriber>> {
    const [items, total] = await this.subscribers.findPage(
      { status: query.status, q: query.q },
      toSkipTake(query),
    );
    return paginate(items.map(toAdminSubscriber), total, query);
  }

  async counts(): Promise<SubscriberCounts> {
    const counts = await this.subscribers.countByStatus();
    return { pending: counts.PENDING, active: counts.ACTIVE, unsubscribed: counts.UNSUBSCRIBED };
  }

  async remove(id: number): Promise<void> {
    if (!(await this.subscribers.findById(id))) throw new NotFoundException('Subscriber not found');
    await this.subscribers.delete(id);
  }

  /** CSV of every subscriber (email, status and consent dates). */
  async exportCsv(): Promise<string> {
    const rows = (await this.subscribers.findAll()).map(toAdminSubscriber);
    const header = 'email,status,consent_at,confirmed_at,unsubscribed_at';
    const quote = (value: string | null) =>
      value === null ? '' : `"${value.replaceAll('"', '""')}"`;
    return [
      header,
      ...rows.map((row) =>
        [row.email, row.status, row.consentAt, row.confirmedAt, row.unsubscribedAt]
          .map(quote)
          .join(','),
      ),
    ].join('\n');
  }

  /** Daily: forget addresses that never confirmed. */
  @Cron(CronExpression.EVERY_DAY_AT_4AM)
  async cleanupPending(now = new Date()): Promise<number> {
    if (!this.jobsEnabled) return 0;
    return this.subscribers.deleteStalePending(new Date(now.getTime() - PENDING_TTL_MS));
  }
}

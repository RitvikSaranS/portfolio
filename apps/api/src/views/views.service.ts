import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { RecordViewInput, ViewStats } from '@portfolio/shared';
import type { Env } from '../config/env.js';
import { ViewsRepository } from './views.repository.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const TOP = 20;

/** Crawlers, previews and monitors: not people reading. */
const BOT =
  /bot|crawl|spider|slurp|preview|monitor|headless|lighthouse|curl|wget|python|axios|node-fetch/i;

function startOfDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

@Injectable()
export class ViewsService {
  private readonly siteHost: string;

  constructor(
    private readonly views: ViewsRepository,
    config: ConfigService<Env, true>,
  ) {
    this.siteHost = new URL(config.get('SITE_ORIGIN', { infer: true })).hostname;
  }

  /** Counts a view unless it comes from a bot. Returns whether it was counted. */
  async record(
    input: RecordViewInput,
    userAgent: string | undefined,
    now = new Date(),
  ): Promise<boolean> {
    if (!userAgent || BOT.test(userAgent)) return false;
    await this.views.record(input.path, this.referrerHost(input.referrer), startOfDay(now));
    return true;
  }

  /** The referring site's host name, without "www."; null for none, this site, or junk. */
  referrerHost(referrer: string): string | null {
    if (!referrer) return null;
    try {
      const url = new URL(referrer);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
      const host = url.hostname.replace(/^www\./, '').slice(0, 100);
      return host && host !== this.siteHost.replace(/^www\./, '') ? host : null;
    } catch {
      return null;
    }
  }

  async stats(days: number, now = new Date()): Promise<ViewStats> {
    const since = new Date(startOfDay(now).getTime() - (days - 1) * DAY_MS);
    const [daily, pages, referrers] = await Promise.all([
      this.views.daily(since),
      this.views.topPages(since, TOP),
      this.views.topReferrers(since, TOP),
    ]);

    const byDay = new Map(daily.map((row) => [row.day.toISOString().slice(0, 10), row.views]));
    const series = Array.from({ length: days }, (_, index) => {
      const day = new Date(since.getTime() + index * DAY_MS).toISOString().slice(0, 10);
      return { day, views: byDay.get(day) ?? 0 };
    });

    return {
      days,
      total: series.reduce((sum, row) => sum + row.views, 0),
      daily: series,
      pages,
      referrers,
    };
  }
}

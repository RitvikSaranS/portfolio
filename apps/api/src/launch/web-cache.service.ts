import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { INTERNAL_SECRET_HEADER } from '../common/http/internal-request.js';

const TIMEOUT_MS = 5000;

/**
 * Tells the website to drop cached pages after a change it didn't make itself
 * (a scheduled item going live). If the call fails, the site's cacheLife is the safety net.
 */
@Injectable()
export class WebCacheService {
  private readonly logger = new Logger(WebCacheService.name);
  private readonly url: string;
  private readonly secret: string;

  constructor(config: ConfigService<Env, true>) {
    this.url = new URL(
      '/internal/revalidate',
      config.get('WEB_INTERNAL_URL', { infer: true }),
    ).href;
    this.secret = config.get('INTERNAL_SECRET', { infer: true });
  }

  async refresh(tags: string[]): Promise<boolean> {
    try {
      const response = await fetch(this.url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', [INTERNAL_SECRET_HEADER]: this.secret },
        body: JSON.stringify({ tags }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return true;
    } catch (error) {
      this.logger.warn(`Could not refresh the website cache: ${(error as Error).message}`);
      return false;
    }
  }
}

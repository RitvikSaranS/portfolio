import { Body, Controller, HttpCode, Post, Query, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  newsletterTokenSchema,
  subscribeSchema,
  type NewsletterTokenInput,
  type SubscribeInput,
} from '@portfolio/shared';
import type { Request } from 'express';
import { clientInfo } from '../common/http/client-info.js';
import { NewsletterService } from './newsletter.service.js';

const MINUTE = 60_000;

/** Public: subscribe, confirm, unsubscribe (spec 001, 7.1–7.2). */
@Controller('newsletter')
@Throttle({ default: { limit: 20, ttl: MINUTE } })
export class NewsletterController {
  constructor(private readonly newsletter: NewsletterService) {}

  /** Always 202 with the same body, whatever the address's state. */
  @Post('subscribe')
  @HttpCode(202)
  @Throttle({ default: { limit: 5, ttl: 60 * MINUTE } })
  async subscribe(
    @Body({ schema: subscribeSchema }) input: SubscribeInput,
    @Req() request: Request,
  ): Promise<{ message: string }> {
    await this.newsletter.subscribe(input, clientInfo(request).ip);
    return { message: 'Check your inbox to confirm your subscription.' };
  }

  @Post('confirm')
  @HttpCode(200)
  async confirm(
    @Body({ schema: newsletterTokenSchema }) input: NewsletterTokenInput,
  ): Promise<{ message: string }> {
    await this.newsletter.confirm(input.token);
    return { message: "You're subscribed." };
  }

  @Post('unsubscribe')
  @HttpCode(200)
  async unsubscribe(
    @Body({ schema: newsletterTokenSchema }) input: NewsletterTokenInput,
  ): Promise<{ message: string }> {
    await this.newsletter.unsubscribe(input.token);
    return { message: "You're unsubscribed." };
  }

  /** RFC 8058: mail clients POST `List-Unsubscribe=One-Click` (form-encoded) to the header's URL. */
  @Post('unsubscribe/one-click')
  @HttpCode(200)
  async oneClick(
    @Query({ schema: newsletterTokenSchema }) query: NewsletterTokenInput,
  ): Promise<{ message: string }> {
    await this.newsletter.unsubscribe(query.token);
    return { message: "You're unsubscribed." };
  }
}

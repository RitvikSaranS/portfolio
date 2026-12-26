import { Body, Controller, HttpCode, Post, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { recordViewSchema, type RecordViewInput } from '@portfolio/shared';
import type { Request } from 'express';
import { ViewsService } from './views.service.js';

/** Public: the website's page-view beacon. Always 204, so it reveals nothing. */
@Controller('views')
export class ViewsController {
  constructor(private readonly viewsService: ViewsService) {}

  @Post()
  @HttpCode(204)
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  async record(
    @Body({ schema: recordViewSchema }) input: RecordViewInput,
    @Req() request: Request,
  ): Promise<void> {
    await this.viewsService.record(input, request.header('user-agent'));
  }
}

import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
import { createTransport } from 'nodemailer';
import type { Env } from '../config/env.js';
import { AdminEmailsController } from './admin-emails.controller.js';
import { EmailSender } from './email.sender.js';
import { EmailService } from './email.service.js';
import { NodemailerSender } from './nodemailer.sender.js';
import { OutboxRepository } from './outbox.repository.js';

/** Global: auth (sign-in alerts) and the newsletter both queue email. */
@Global()
@Module({
  controllers: [AdminEmailsController],
  providers: [
    EmailService,
    OutboxRepository,
    {
      provide: EmailSender,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        const transport =
          config.get('EMAIL_PROVIDER', { infer: true }) === 'ses'
            ? createTransport({
                SES: {
                  sesClient: new SESv2Client({ region: config.get('AWS_REGION', { infer: true }) }),
                  SendEmailCommand,
                },
              })
            : createTransport(config.get('SMTP_URL', { infer: true }));
        return new NodemailerSender(
          transport,
          config.get('EMAIL_FROM', { infer: true }),
          config.get('EMAIL_REPLY_TO', { infer: true }),
        );
      },
    },
  ],
  exports: [EmailService],
})
export class EmailModule {}

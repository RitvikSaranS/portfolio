import type { Transporter } from 'nodemailer';
import { EmailSender, type OutgoingEmail } from './email.sender.js';

/** Builds the MIME message with nodemailer and hands it to a transport (SMTP or SES). */
export class NodemailerSender extends EmailSender {
  constructor(
    private readonly transport: Transporter,
    private readonly from: string,
    private readonly replyTo: string,
  ) {
    super();
  }

  async send(email: OutgoingEmail): Promise<string | null> {
    const info = (await this.transport.sendMail({
      from: this.from,
      replyTo: this.replyTo,
      to: email.to,
      subject: email.subject,
      html: email.html,
      text: email.text,
      // Gmail and Yahoo require one-click unsubscribe for bulk mail (RFC 8058).
      ...(email.unsubscribe && {
        list: { unsubscribe: { url: email.unsubscribe.oneClickUrl, comment: 'Unsubscribe' } },
        headers: { 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
      }),
    })) as { messageId?: string };
    return info.messageId ?? null;
  }
}

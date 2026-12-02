import {
  Injectable,
  inject,
  type Lifecycle,
  LifecycleManager,
  type ReadyValue,
} from '@zeltjs/core';
import nodemailer, { type Transporter } from 'nodemailer';

import { TemporaryServerError } from '../../shared/server-error';
import { MailConfig } from './mail.config';

export type Mail = {
  readonly to: readonly string[];
  readonly subject: string;
  readonly text: string;
  /**
   * Stable per logical message. Delivery is at-least-once, so a resend carries the same
   * Message-ID and receivers can tell it is a duplicate.
   */
  readonly idempotencyKey: string;
};

type MailerReady = { readonly transporter: Transporter };

@Injectable()
export class MailerService implements Lifecycle<MailerReady> {
  private readonly ready: ReadyValue<MailerReady>;

  constructor(
    private readonly config = inject(MailConfig),
    lifecycle = inject(LifecycleManager),
  ) {
    this.ready = lifecycle.register(this);
  }

  startup(): MailerReady {
    return { transporter: nodemailer.createTransport(this.config.smtpUrl) };
  }

  shutdown(): void {
    this.ready.transporter.close();
  }

  /** @throws {TemporaryServerError} when the mail server does not accept the message. */
  async send(mail: Mail): Promise<void> {
    try {
      await this.ready.transporter.sendMail({
        from: this.config.from,
        to: [...mail.to],
        subject: mail.subject,
        text: mail.text,
        messageId: `<${mail.idempotencyKey}@${senderDomain(this.config.from)}>`,
      });
    } catch (error) {
      throw new TemporaryServerError(
        { kind: 'MAIL_UNAVAILABLE', code: smtpCode(error), operation: 'mail.send' },
        { cause: error },
      );
    }
  }
}

/** `App <noreply@example.com>` → `example.com`. */
const senderDomain = (from: string): string =>
  (from.split('@').at(-1) ?? from).replace('>', '').trim();

const smtpCode = (error: unknown): string =>
  error instanceof Error && 'code' in error && typeof error.code === 'string'
    ? error.code
    : 'UNKNOWN';

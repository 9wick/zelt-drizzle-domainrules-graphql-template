import { Config, Env, inject } from '@zeltjs/core';

@Config
export class MailConfig {
  constructor(private readonly env = inject(Env)) {}

  /** e.g. `smtp://user:pass@smtp.example.com:587`. */
  get smtpUrl(): string {
    return this.env.getStringOrThrow('SMTP_URL');
  }

  get from(): string {
    return this.env.getStringOrThrow('MAIL_FROM');
  }
}

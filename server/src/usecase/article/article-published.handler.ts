import { Result } from '@praha/byethrow';
import { Injectable, inject } from '@zeltjs/core';
import type { DomainEvent } from 'domain-rules';

import type { articleRules } from '../../domain/article/article.rules';
import { MailerService } from '../../infra/mail/mailer.service';
import { ArticleRepository } from '../../infra/repository/article/article.repository';
import { UserRepository } from '../../infra/repository/user/user.repository';
import { Panic } from '../../shared/server-error';

type ArticlePublished = Extract<DomainEvent<typeof articleRules>, { type: 'ARTICLE_PUBLISHED' }>;

/** Tells the administrators that an article went public, so they can review it. */
@Injectable()
export class ArticlePublishedHandler {
  constructor(
    private readonly articles = inject(ArticleRepository),
    private readonly users = inject(UserRepository),
    private readonly mailer = inject(MailerService),
  ) {}

  async handle(event: ArticlePublished, eventId: string): Promise<void> {
    const admins = await this.users.adminContacts();
    if (admins.length === 0) return;

    // The event carries IDs only; the mail shows the article as it is when the mail is sent.
    const [article, author] = await Promise.all([
      this.articles.findById(event.articleId).then((found) => Result.unwrap(found)),
      this.users.findContact(event.authorId),
    ]);
    // Articles and users are never deleted, so the event pointing nowhere is a bug.
    if (article === null || author === null)
      throw new Panic({ kind: 'EVENT_TARGET_MISSING', eventId });

    await this.mailer.send({
      to: admins.map((admin) => admin.email),
      subject: `記事が公開されました: ${article.title}`,
      text: `${author.name} さんの記事「${article.title}」が公開されました。`,
      idempotencyKey: eventId,
    });
  }
}

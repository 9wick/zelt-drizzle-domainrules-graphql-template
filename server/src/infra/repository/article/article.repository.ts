import { Result } from '@praha/byethrow';
import { Injectable, inject } from '@zeltjs/core';
import { open, type Persistable } from 'domain-rules';
import { eq } from 'drizzle-orm';
import * as v from 'valibot';

import {
  type Article,
  type ArticleId,
  ArticleIdSchema,
  type article,
} from '../../../domain/article/article.model';
import { toServerError } from '../../db/database-error';
import { DrizzleService } from '../../db/drizzle.service';
import { articles } from '../../db/schema';
import type { AppEvent } from '../../domain/domain.service';
import { OutboxRepository } from '../outbox/outbox.repository';

@Injectable()
export class ArticleRepository {
  constructor(
    private readonly db = inject(DrizzleService),
    private readonly outbox = inject(OutboxRepository),
  ) {}

  newId(): Result.Result<ArticleId, never> {
    return Result.succeed(v.parse(ArticleIdSchema, crypto.randomUUID()));
  }

  async findById(id: ArticleId): Result.ResultAsync<Article | null, never> {
    const [row] = await this.db.client
      .select({
        id: articles.id,
        authorId: articles.authorId,
        title: articles.title,
        body: articles.body,
        status: articles.status,
      })
      .from(articles)
      .where(eq(articles.id, id));
    return Result.succeed(row ?? null);
  }

  /** Saves the article together with the events its rules raised, or neither. */
  async save(
    persistable: Persistable<typeof article, 'create' | 'update'>,
    events: readonly AppEvent[],
  ): Result.ResultAsync<void, never> {
    const { pre, next } = open(persistable);
    const values = { title: next.title, body: next.body, status: next.status };
    try {
      await this.db.client.transaction(async (tx) => {
        if (pre === null) {
          await tx.insert(articles).values({ id: next.id, authorId: next.authorId, ...values });
        } else {
          await tx.update(articles).set(values).where(eq(articles.id, next.id));
        }
        await this.outbox.append(tx, events);
      });
      return Result.succeed();
    } catch (error) {
      throw toServerError(error, 'article.save');
    }
  }
}

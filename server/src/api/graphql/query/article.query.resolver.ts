import { inject } from '@zeltjs/core';
import { Query, Resolver } from '@zeltjs/graphql';
import { desc, eq } from 'drizzle-orm';

import { type Article, GeneratedArticleResolver } from '../../../generated/drizzle-graphql';
import { DrizzleService } from '../../../infra/db/drizzle.service';
import { articles } from '../../../infra/db/schema';

@Resolver()
export class ArticleQueryResolver extends GeneratedArticleResolver {
  constructor(private readonly db = inject(DrizzleService)) {
    super();
  }

  /** Published articles, most recently updated first. */
  @Query()
  async publishedArticles(): Promise<readonly Pick<Article, 'id'>[]> {
    return this.db.client
      .select({ id: articles.id })
      .from(articles)
      .where(eq(articles.status, 'PUBLISHED'))
      .orderBy(desc(articles.updatedAt));
  }
}

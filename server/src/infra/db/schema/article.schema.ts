import 'drizzle-metadata/register';
import '@zeltjs/graphql-drizzle/metadata';
import { index, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import type { ArticleId } from '../../../domain/article/article.model';
import type { UserId } from '../../../domain/user/user.id';
import { user } from './auth.schema';

export const articleStatus = pgEnum('article_status', ['DRAFT', 'PUBLISHED']);

export const articles = pgTable(
  'article',
  {
    id: uuid('id').primaryKey().$type<ArticleId>(),
    authorId: text('author_id')
      .notNull()
      .references(() => user.id)
      .$type<UserId>(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    status: articleStatus('status').notNull().meta({ graphqlHidden: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .meta({ graphqlHidden: true }),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date())
      .meta({ graphqlHidden: true }),
  },
  (table) => [index('article_author_id_idx').on(table.authorId)],
).meta({ graphqlName: 'Article' });

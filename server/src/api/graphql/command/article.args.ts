import * as v from 'valibot';

import { ArticleIdSchema, ArticleValueSchema } from '../../../domain/article/article.model';

export const WriteArticleArgs = v.pick(ArticleValueSchema, ['title', 'body']);

export const PublishArticleArgs = v.object({ id: ArticleIdSchema });

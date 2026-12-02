import { port } from 'domain-rules';

import type { Article, ArticleId } from './article.model';

export const findArticle = port('findArticle').of<(id: ArticleId) => Article | null, never>();
export const newArticleId = port('newArticleId').of<() => ArticleId, never>();

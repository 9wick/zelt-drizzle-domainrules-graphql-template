import type { Persisted, Value } from 'domain-rules';
import * as v from 'valibot';

import { model } from '../domain.kit';
import { UserIdSchema } from '../user/user.id';

export const ArticleIdSchema = v.pipe(v.string(), v.uuid(), v.brand('ArticleId'));
export type ArticleId = v.InferOutput<typeof ArticleIdSchema>;

export const ArticleStatusSchema = v.picklist(['DRAFT', 'PUBLISHED']);
export type ArticleStatus = v.InferOutput<typeof ArticleStatusSchema>;

export const ArticleKeySchema = v.object({ id: v.optional(ArticleIdSchema) });
export const ArticleValueSchema = v.object({
  title: v.pipe(v.string(), v.minLength(1), v.maxLength(200)),
  body: v.pipe(v.string(), v.maxLength(100_000)),
  status: v.optional(ArticleStatusSchema),
});

export const article = model({
  name: 'article',
  schema: {
    key: ArticleKeySchema,
    value: ArticleValueSchema,
    persisted: v.object({
      ...ArticleValueSchema.entries,
      id: ArticleIdSchema,
      status: ArticleStatusSchema,
      authorId: UserIdSchema,
    }),
  },
});

export type ArticleValue = Value<typeof article>;
export type Article = Persisted<typeof article>;

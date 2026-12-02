import { Result } from '@praha/byethrow';
import { always, defaultFields, emit, modelRules, rule, ruleset } from 'domain-rules';

import { type Article, article, type ArticleStatus } from './article.model';
import { findArticle, newArticleId } from './article.ports';

const articleDefaults = defaultFields(article.onSave, { status: 'DRAFT' });

const authorOnly = rule(article.onSave, {
  id: 'authorOnly',
  description: '記事を変更できるのは書いた本人か管理者だけ',
  when: (s) => s.pre !== null,
  check: ({ pre, actor }) =>
    pre === null || pre.authorId === actor.id || actor.role === 'admin'
      ? Result.succeed()
      : Result.fail({ code: 'NOT_ARTICLE_AUTHOR', $authorId: pre.authorId, $actorId: actor.id }),
});

const authoredByActor = rule(article.onSave, {
  id: 'authoredByActor',
  description: '著者は作成した人で、後から変わらない',
  when: always,
  check: ({ pre, actor }) =>
    Result.succeed({
      next: { authorId: pre?.authorId ?? actor.id } satisfies Pick<Article, 'authorId'>,
    }),
});

const articleIdAssigned = rule(article.onSave, {
  id: 'articleIdAssigned',
  description: '既存の記事は ID を引き継ぎ、新しい記事には ID を採番する',
  requires: { newArticleId },
  when: always,
  check: async ({ pre }, { newArticleId }) => {
    if (pre !== null) return Result.succeed({ next: { id: pre.id } });
    const id = await newArticleId();
    if (Result.isFailure(id)) return id;
    return Result.succeed({ next: { id: id.value } satisfies Pick<Article, 'id'> });
  },
});

type Assigned = {
  readonly next: { readonly status: ArticleStatus } & Pick<Article, 'id' | 'authorId'>;
};

const articlePublished = emit(article.onSave.assuming<Assigned>(), {
  id: 'articlePublished',
  description: '公開されたことを知らせる (下書きからの公開と、最初から公開した作成の両方)',
  when: (s) => s.next.status === 'PUBLISHED' && s.pre?.status !== 'PUBLISHED',
  event: ({ next, actor }) =>
    ({
      type: 'ARTICLE_PUBLISHED',
      articleId: next.id,
      authorId: next.authorId,
      publishedBy: actor.id,
    }) as const,
});

export const articleRules = modelRules(article)
  .load({
    requires: { findArticle },
    fetch: async ({ input }, { findArticle }) => {
      const found = await findArticle(input.id);
      if (Result.isFailure(found)) return found;
      return found.value === null
        ? Result.fail({ code: 'ARTICLE_NOT_FOUND', $articleId: input.id })
        : Result.succeed(found.value);
    },
  })
  .save(
    ruleset(authorOnly)
      .add(articleDefaults)
      .add(authoredByActor)
      .add(articleIdAssigned)
      .add(articlePublished),
  );

import { Result } from '@praha/byethrow';
import { bind, clock, provide } from 'domain-rules';
import * as v from 'valibot';
import { describe, expect, it } from 'vite-plus/test';

import type { AppActor } from '../domain.kit';
import { UserIdSchema } from '../user/user.id';
import { type Article, ArticleIdSchema } from './article.model';
import { findArticle, newArticleId } from './article.ports';
import { articleRules } from './article.rules';

const author: AppActor = { id: v.parse(UserIdSchema, 'author'), role: 'user' };
const stranger: AppActor = { id: v.parse(UserIdSchema, 'stranger'), role: 'user' };
const newId = v.parse(ArticleIdSchema, crypto.randomUUID());
const draft: Article = {
  id: v.parse(ArticleIdSchema, crypto.randomUUID()),
  authorId: author.id,
  title: 'Hello',
  body: 'World',
  status: 'DRAFT',
};

const domainWith = (stored: Article | null) =>
  bind([articleRules], {
    providers: [
      provide.value(findArticle, stored),
      provide.value(newArticleId, newId),
      provide.value(clock, Date.now()),
    ],
  }).article;

const eventsOf = <T>(result: Result.Result<{ readonly events: readonly T[] }, unknown>) =>
  Result.isSuccess(result) ? result.value.events : result;

describe('article rules', () => {
  it('saves a new article as a draft without announcing it', async () => {
    const created = await domainWith(null).create({
      input: { title: 'Draft', body: '' },
      actor: author,
    });
    expect(eventsOf(created)).toEqual([]);
  });

  it('announces the transition from draft to published', async () => {
    const published = await domainWith(draft).update({
      input: { id: draft.id, status: 'PUBLISHED' },
      actor: author,
    });
    expect(eventsOf(published)).toEqual([
      {
        type: 'ARTICLE_PUBLISHED',
        articleId: draft.id,
        authorId: author.id,
        publishedBy: author.id,
      },
    ]);
  });

  it('announces an article created as already published', async () => {
    const created = await domainWith(null).create({
      input: { title: 'Launch', body: '', status: 'PUBLISHED' },
      actor: author,
    });
    expect(eventsOf(created)).toEqual([
      { type: 'ARTICLE_PUBLISHED', articleId: newId, authorId: author.id, publishedBy: author.id },
    ]);
  });

  it('does not announce edits to an article that is already published', async () => {
    const edited = await domainWith({ ...draft, status: 'PUBLISHED' }).update({
      input: { id: draft.id, title: 'Typo fixed' },
      actor: author,
    });
    expect(eventsOf(edited)).toEqual([]);
  });

  it('does not let another member publish the article', async () => {
    const published = await domainWith(draft).update({
      input: { id: draft.id, status: 'PUBLISHED' },
      actor: stranger,
    });
    expect(published).toEqual(
      Result.fail({
        step: 'authorOnly',
        error: { code: 'NOT_ARTICLE_AUTHOR', $authorId: author.id, $actorId: stranger.id },
      }),
    );
  });
});

import { onTest, shutdownAll } from '@zeltjs/testing';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vite-plus/test';

import { zeltPrebuilt } from '../../../.zelt/prebuilt';
import { app } from '../../app';
import { TestSession } from '../../test/test-client';
import { OutboxRelayUsecase } from '../../usecase/event/outbox-relay.usecase';

type Runtime = Awaited<ReturnType<typeof app.createRuntime>>;
type CommandResult = {
  __typename: string;
  value?: { id: string };
  error?: { code: string };
};
type MailpitMessage = {
  readonly MessageID: string;
  readonly Subject: string;
  readonly To: readonly { readonly Address: string }[];
};

const WRITE_ARTICLE = /* GraphQL */ `
  mutation ($title: String!, $body: String!) {
    writeArticle(title: $title, body: $body) {
      __typename
      ... on WriteArticleSuccess {
        value {
          id
        }
      }
    }
  }
`;

const PUBLISH_ARTICLE = /* GraphQL */ `
  mutation ($id: String!) {
    publishArticle(id: $id) {
      __typename
      ... on PublishArticleSuccess {
        value {
          id
        }
      }
      ... on PublishArticleFailure {
        error {
          code
        }
      }
    }
  }
`;

const PUBLISHED_ARTICLES = /* GraphQL */ `
  query {
    publishedArticles {
      id
      title
    }
  }
`;

/** Mail Mailpit received with exactly this subject. */
const mailsWithSubject = async (subject: string): Promise<readonly MailpitMessage[]> => {
  const query = new URLSearchParams({ query: `subject:"${subject}"` });
  const res = await fetch(`${inject('mailpitUrl')}/api/v1/search?${query.toString()}`);
  const body: { messages: readonly MailpitMessage[] } = JSON.parse(await res.text());
  return body.messages.filter((message) => message.Subject === subject);
};

describe('publishing an article notifies administrators by mail', () => {
  let runtime: Runtime;
  let relay: OutboxRelayUsecase;
  let author: TestSession;
  let stranger: TestSession;
  let articleId: string;

  const title = `Release notes ${crypto.randomUUID()}`;
  const subject = `記事が公開されました: ${title}`;

  const publish = (session: TestSession) =>
    session
      .graphql<{ publishArticle: CommandResult }>(PUBLISH_ARTICLE, { id: articleId })
      .then((data) => data.publishArticle);

  beforeAll(async () => {
    runtime = await onTest(app, { prebuilt: zeltPrebuilt });
    relay = await runtime.get(OutboxRelayUsecase);
    await TestSession.signUp(runtime.http, { email: 'editor@example.com', name: 'Editor' });
    author = await TestSession.signUp(runtime.http, {
      email: 'writer@example.com',
      name: 'Writer',
    });
    stranger = await TestSession.signUp(runtime.http, { email: 'eve@example.com', name: 'Eve' });

    const written = await author.graphql<{ writeArticle: CommandResult }>(WRITE_ARTICLE, {
      title,
      body: 'What changed',
    });
    articleId = written.writeArticle.value?.id ?? '';
  });

  afterAll(() => shutdownAll());

  it('sends nothing while the article is a draft', async () => {
    expect((await relay.relayPending()).failed).toEqual([]);
    expect(await mailsWithSubject(subject)).toEqual([]);
  });

  it('does not let another member publish the article', async () => {
    expect(await publish(stranger)).toEqual({
      __typename: 'PublishArticleFailure',
      error: { code: 'NOT_ARTICLE_AUTHOR' },
    });
  });

  it('mails the administrators once the publication is saved', async () => {
    expect((await publish(author)).__typename).toBe('PublishArticleSuccess');

    const { delivered, failed } = await relay.relayPending();
    expect(failed).toEqual([]);
    expect(delivered).toHaveLength(1);

    const mails = await mailsWithSubject(subject);
    expect(mails).toHaveLength(1);
    expect(mails[0]?.To.map((to) => to.Address)).toContain('editor@example.com');
    expect(mails[0]?.MessageID).toBe(`${delivered[0]}@example.com`);

    const { publishedArticles } = await author.graphql<{
      publishedArticles: readonly { id: string; title: string }[];
    }>(PUBLISHED_ARTICLES);
    expect(publishedArticles).toContainEqual({ id: articleId, title });
  });

  it('does not send again for a delivered event or a repeated publish', async () => {
    expect((await publish(author)).__typename).toBe('PublishArticleSuccess');
    expect(await relay.relayPending()).toEqual({ delivered: [], failed: [] });
    expect(await mailsWithSubject(subject)).toHaveLength(1);
  });
});

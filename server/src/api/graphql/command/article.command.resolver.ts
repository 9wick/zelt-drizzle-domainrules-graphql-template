import { Result } from '@praha/byethrow';
import { inject } from '@zeltjs/core';
import { args, Mutation, Resolver } from '@zeltjs/graphql';

import { ArticleUsecase } from '../../../usecase/article/article.usecase';
import { currentActor } from '../actor';
import { PublishArticleArgs, WriteArticleArgs } from './article.args';
import type { CommandFailure, CommandSuccess } from './command-result';
import { toPublicError } from './public-error';

// Zelt names GraphQL union members after these aliases, so each command declares its own pair.
type WriteArticleSuccess = CommandSuccess;
type WriteArticleFailure = CommandFailure<ArticleUsecase['writeArticle']>;
type WriteArticleResult = WriteArticleSuccess | WriteArticleFailure;

type PublishArticleSuccess = CommandSuccess;
type PublishArticleFailure = CommandFailure<ArticleUsecase['publishArticle']>;
type PublishArticleResult = PublishArticleSuccess | PublishArticleFailure;

@Resolver()
export class ArticleCommandResolver {
  constructor(private readonly articles = inject(ArticleUsecase)) {}

  @Mutation()
  writeArticle(input = args(WriteArticleArgs)): Promise<WriteArticleResult> {
    return Result.pipe(
      this.articles.writeArticle(input, currentActor()),
      Result.mapError(toPublicError),
    );
  }

  @Mutation()
  publishArticle(input = args(PublishArticleArgs)): Promise<PublishArticleResult> {
    return Result.pipe(
      this.articles.publishArticle(input, currentActor()),
      Result.mapError(toPublicError),
    );
  }
}

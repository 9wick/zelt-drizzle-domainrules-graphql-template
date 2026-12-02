import { Result } from '@praha/byethrow';
import { Injectable, inject } from '@zeltjs/core';
import { open } from 'domain-rules';

import type { ArticleId, ArticleValue } from '../../domain/article/article.model';
import type { AppActor } from '../../domain/domain.kit';
import { DomainService } from '../../infra/domain/domain.service';
import { ArticleRepository } from '../../infra/repository/article/article.repository';
import { toCommandError } from '../shared/command-error';

export type WriteArticleInput = Pick<ArticleValue, 'title' | 'body'>;
export type PublishArticleInput = { readonly id: ArticleId };

@Injectable()
export class ArticleUsecase {
  constructor(
    private readonly domainService = inject(DomainService),
    private readonly articles = inject(ArticleRepository),
  ) {}

  writeArticle(input: WriteArticleInput, actor: AppActor) {
    return Result.pipe(
      this.domainService.domain.article.create({ input, actor }),
      Result.andThrough(({ persistable, events }) => this.articles.save(persistable, events)),
      Result.mapError(toCommandError),
      Result.map(({ persistable }) => ({ id: open(persistable).next.id })),
    );
  }

  publishArticle(input: PublishArticleInput, actor: AppActor) {
    return Result.pipe(
      this.domainService.domain.article.update({
        input: { id: input.id, status: 'PUBLISHED' },
        actor,
      }),
      Result.andThrough(({ persistable, events }) => this.articles.save(persistable, events)),
      Result.mapError(toCommandError),
      Result.map(({ persistable }) => ({ id: open(persistable).next.id })),
    );
  }
}

import { Injectable, inject } from '@zeltjs/core';

import type { AppEvent } from '../../infra/domain/domain.service';
import { ArticlePublishedHandler } from '../article/article-published.handler';

/** Routes each event to its handler; the switch fails to compile when an event has none. */
@Injectable()
export class DomainEventDispatcher {
  constructor(private readonly articlePublished = inject(ArticlePublishedHandler)) {}

  dispatch(event: AppEvent, eventId: string): Promise<void> {
    switch (event.type) {
      case 'ARTICLE_PUBLISHED':
        return this.articlePublished.handle(event, eventId);
    }
  }
}

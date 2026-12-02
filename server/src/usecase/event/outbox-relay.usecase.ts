import { Injectable, inject } from '@zeltjs/core';

import { toServerError } from '../../infra/db/database-error';
import {
  type OutboxEventId,
  OutboxRepository,
} from '../../infra/repository/outbox/outbox.repository';
import type { ServerError } from '../../shared/server-error';
import { DomainEventDispatcher } from './domain-event.dispatcher';

const BATCH_SIZE = 100;

export type RelayReport = {
  readonly delivered: readonly OutboxEventId[];
  readonly failed: readonly { readonly id: OutboxEventId; readonly error: ServerError }[];
};

/**
 * Delivers recorded events to their handlers, at least once. A failed event stays pending for the
 * next run and does not hold back the others.
 */
@Injectable()
export class OutboxRelayUsecase {
  constructor(
    private readonly outbox = inject(OutboxRepository),
    private readonly dispatcher = inject(DomainEventDispatcher),
  ) {}

  async relayPending(): Promise<RelayReport> {
    const delivered: OutboxEventId[] = [];
    const failed: { id: OutboxEventId; error: ServerError }[] = [];
    for (const id of await this.outbox.pendingIds(BATCH_SIZE)) {
      try {
        const done = await this.outbox.deliver(id, (event, eventId) =>
          this.dispatcher.dispatch(event, eventId),
        );
        if (done) delivered.push(id);
      } catch (error) {
        failed.push({ id, error: toServerError(error, 'outbox.deliver') });
      }
    }
    return { delivered, failed };
  }
}

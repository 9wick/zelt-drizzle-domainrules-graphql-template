import { Every, inject, Logger, Scheduled } from '@zeltjs/core';

import { toServerError } from '../../infra/db/database-error';
import { Panic, type ServerError } from '../../shared/server-error';
import { OutboxRelayUsecase } from '../../usecase/event/outbox-relay.usecase';

/**
 * Sends recorded domain events in the background. Like the HTTP error handler, this is the
 * boundary that logs failures; nothing may escape it because Zelt does not catch a rejected job
 * (issues/zelt-scheduler-unhandled-rejection.md).
 */
@Scheduled()
export class OutboxRelayScheduler {
  constructor(
    private readonly relay = inject(OutboxRelayUsecase),
    private readonly logger = inject(Logger),
  ) {}

  @Every({ seconds: 10 })
  async deliverPendingEvents(): Promise<void> {
    try {
      const { failed } = await this.relay.relayPending();
      for (const { id, error } of failed) this.log(error, { eventId: id });
    } catch (error) {
      this.log(toServerError(error, 'outbox.relay'), {});
    }
  }

  private log(error: ServerError, context: Record<string, unknown>): void {
    const entry = { ...context, detail: error.detail, cause: error.cause, stack: error.stack };
    if (error instanceof Panic) this.logger.error(error.message, entry);
    else this.logger.warn(error.message, entry);
  }
}

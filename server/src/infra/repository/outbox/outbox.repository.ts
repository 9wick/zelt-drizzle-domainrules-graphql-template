import { Injectable, inject } from '@zeltjs/core';
import { and, asc, eq, isNull } from 'drizzle-orm';

import { type DatabaseTransaction, DrizzleService } from '../../db/drizzle.service';
import { outboxEvents } from '../../db/schema';
import type { AppEvent } from '../../domain/domain.service';

export type OutboxEventId = string;

@Injectable()
export class OutboxRepository {
  constructor(private readonly db = inject(DrizzleService)) {}

  /** Records events in the caller's transaction so they exist exactly when the change they describe does. */
  async append(tx: DatabaseTransaction, events: readonly AppEvent[]): Promise<void> {
    if (events.length === 0) return;
    await tx.insert(outboxEvents).values(events.map((event) => ({ event })));
  }

  /** Oldest undelivered events first. */
  async pendingIds(limit: number): Promise<readonly OutboxEventId[]> {
    const rows = await this.db.client
      .select({ id: outboxEvents.id })
      .from(outboxEvents)
      .where(isNull(outboxEvents.deliveredAt))
      .orderBy(asc(outboxEvents.createdAt))
      .limit(limit);
    return rows.map((row) => row.id);
  }

  /**
   * Hands one event to `deliver` and marks it delivered once that resolves. The row stays locked
   * meanwhile, so another process skips it instead of sending it twice; if `deliver` throws, the
   * lock is released with the event still pending. Returns false when the event was already
   * delivered or is being delivered elsewhere.
   */
  async deliver(
    id: OutboxEventId,
    deliver: (event: AppEvent, id: OutboxEventId) => Promise<void>,
  ): Promise<boolean> {
    return this.db.client.transaction(async (tx) => {
      const [row] = await tx
        .select({ event: outboxEvents.event })
        .from(outboxEvents)
        .where(and(eq(outboxEvents.id, id), isNull(outboxEvents.deliveredAt)))
        .for('update', { skipLocked: true });
      if (row === undefined) return false;
      await deliver(row.event, id);
      await tx.update(outboxEvents).set({ deliveredAt: new Date() }).where(eq(outboxEvents.id, id));
      return true;
    });
  }
}

import 'drizzle-metadata/register';
import '@zeltjs/graphql-drizzle/metadata';
import { sql } from 'drizzle-orm';
import { index, jsonb, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';

import type { AppEvent } from '../../domain/domain.service';

/**
 * Domain events recorded in the same transaction as the state that raised them, so an event is
 * delivered exactly when its change was saved. Rows stay after delivery as the record of what was sent.
 */
export const outboxEvents = pgTable(
  'outbox_event',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    event: jsonb('event').notNull().$type<AppEvent>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),
  },
  (table) => [
    index('outbox_event_pending_idx')
      .on(table.createdAt)
      .where(sql`${table.deliveredAt} is null`),
  ],
).meta({ graphqlHidden: true });

import 'drizzle-metadata/register';
import '@zeltjs/graphql-drizzle/metadata';
import { index, integer, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import type { RoomId } from '../../../domain/room/room.model';
import type { ReservationId } from '../../../domain/reservation/reservation.model';
import type { UserId } from '../../../domain/user/user.id';
import { user } from './auth.schema';
import { rooms } from './room.schema';

export const reservationStatus = pgEnum('reservation_status', ['CONFIRMED', 'CANCELLED']);

// The no-overlap exclusion constraint is added by a hand-written migration because drizzle-kit
// cannot express EXCLUDE constraints.
export const reservations = pgTable(
  'reservation',
  {
    id: uuid('id').primaryKey().$type<ReservationId>(),
    roomId: uuid('room_id')
      .notNull()
      .references(() => rooms.id)
      .$type<RoomId>(),
    reservedBy: text('reserved_by')
      .notNull()
      .references(() => user.id)
      .$type<UserId>(),
    title: text('title').notNull(),
    startAt: timestamp('start_at', { withTimezone: true }).notNull().meta({ graphqlHidden: true }),
    endAt: timestamp('end_at', { withTimezone: true }).notNull().meta({ graphqlHidden: true }),
    attendees: integer('attendees').notNull(),
    status: reservationStatus('status').notNull().meta({ graphqlHidden: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .meta({ graphqlHidden: true }),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date())
      .meta({ graphqlHidden: true }),
  },
  (table) => [
    index('reservation_room_id_start_at_idx').on(table.roomId, table.startAt),
    index('reservation_reserved_by_idx').on(table.reservedBy),
  ],
).meta({ graphqlName: 'Reservation' });

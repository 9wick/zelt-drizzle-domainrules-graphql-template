import 'drizzle-metadata/register';
import '@zeltjs/graphql-drizzle/metadata';
import { integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import type { RoomId } from '../../../domain/room/room.model';

export const rooms = pgTable('room', {
  id: uuid('id').primaryKey().$type<RoomId>(),
  name: text('name').notNull(),
  capacity: integer('capacity').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .meta({ graphqlHidden: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())
    .meta({ graphqlHidden: true }),
}).meta({ graphqlName: 'Room' });

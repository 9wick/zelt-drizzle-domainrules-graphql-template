import { relations } from 'drizzle-orm';

import { reservations } from './reservation.schema';
import { rooms } from './room.schema';

export const roomsRelations = relations(rooms, ({ many }) => ({
  reservations: many(reservations),
}));

export const reservationsRelations = relations(reservations, ({ one }) => ({
  room: one(rooms, { fields: [reservations.roomId], references: [rooms.id] }),
}));

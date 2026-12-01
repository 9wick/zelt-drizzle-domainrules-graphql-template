import * as v from 'valibot';

import {
  ReservationIdSchema,
  ReservationValueSchema,
} from '../../../domain/reservation/reservation.model';

const { roomId, title, attendees } = ReservationValueSchema.entries;

/** GraphQL carries instants as ISO 8601 strings; resolvers turn them into epoch milliseconds. */
const Instant = v.pipe(v.string(), v.isoTimestamp());

export const ReserveRoomArgs = v.object({
  roomId,
  title,
  attendees,
  startAt: Instant,
  endAt: Instant,
});

export const ChangeReservationArgs = v.object({
  id: ReservationIdSchema,
  roomId: v.optional(roomId),
  title: v.optional(title),
  attendees: v.optional(attendees),
  startAt: v.optional(Instant),
  endAt: v.optional(Instant),
});

export const CancelReservationArgs = v.object({ id: ReservationIdSchema });

import { port } from 'domain-rules';

import type { RoomId } from '../room/room.model';
import type { Reservation, ReservationId } from './reservation.model';

export const findReservation = port('findReservation').of<
  (id: ReservationId) => Reservation | null,
  never
>();

/** Confirmed reservations in the room whose period intersects [startAt, endAt). */
export const findOverlappingReservations = port('findOverlappingReservations').of<
  (roomId: RoomId, startAt: number, endAt: number) => readonly Pick<Reservation, 'id'>[],
  never
>();

export const newReservationId = port('newReservationId').of<() => ReservationId, never>();

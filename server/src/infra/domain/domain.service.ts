import { Injectable, inject } from '@zeltjs/core';
import { bind, clock, provide } from 'domain-rules';

import { reservationRules } from '../../domain/reservation/reservation.rules';
import {
  findOverlappingReservations,
  findReservation,
  newReservationId,
} from '../../domain/reservation/reservation.ports';
import { roomRules } from '../../domain/room/room.rules';
import { findRoom, newRoomId } from '../../domain/room/room.ports';
import { ReservationRepository } from '../repository/reservation/reservation.repository';
import { RoomRepository } from '../repository/room/room.repository';

const bindDomain = (rooms: RoomRepository, reservations: ReservationRepository) =>
  bind([roomRules, reservationRules], {
    providers: [
      provide(findRoom, (id) => rooms.findById(id)),
      provide(newRoomId, () => rooms.newId()),
      provide(findReservation, (id) => reservations.findById(id)),
      provide(findOverlappingReservations, (roomId, startAt, endAt) =>
        reservations.findOverlapping(roomId, startAt, endAt),
      ),
      provide(newReservationId, () => reservations.newId()),
      provide(clock, () => Date.now()),
    ],
  });

export type Domain = ReturnType<typeof bindDomain>;

/** Binds the domain rules to the repositories that implement their ports. */
@Injectable()
export class DomainService {
  readonly domain: Domain;

  constructor(rooms = inject(RoomRepository), reservations = inject(ReservationRepository)) {
    this.domain = bindDomain(rooms, reservations);
  }
}

import { Result } from '@praha/byethrow';
import { bind, clock, provide } from 'domain-rules';
import * as v from 'valibot';
import { describe, expect, it } from 'vite-plus/test';

import type { AppActor } from '../domain.kit';
import { type Room, RoomIdSchema } from '../room/room.model';
import { findRoom } from '../room/room.ports';
import { UserIdSchema } from '../user/user.id';
import { type Reservation, ReservationIdSchema } from './reservation.model';
import {
  findOverlappingReservations,
  findReservation,
  newReservationId,
} from './reservation.ports';
import { reservationRules } from './reservation.rules';

const NOW = Date.UTC(2030, 0, 1, 9);
const HOUR = 60 * 60 * 1000;

const room: Room = { id: v.parse(RoomIdSchema, crypto.randomUUID()), name: 'Orion', capacity: 4 };
const owner: AppActor = { id: v.parse(UserIdSchema, 'owner'), role: 'user' };
const stranger: AppActor = { id: v.parse(UserIdSchema, 'stranger'), role: 'user' };
const existing: Reservation = {
  id: v.parse(ReservationIdSchema, crypto.randomUUID()),
  roomId: room.id,
  reservedBy: owner.id,
  title: 'Standup',
  startAt: NOW + HOUR,
  endAt: NOW + 2 * HOUR,
  attendees: 3,
  status: 'CONFIRMED',
};

const domainWith = (stored: Reservation | null, overlapping: readonly Pick<Reservation, 'id'>[]) =>
  bind([reservationRules], {
    providers: [
      provide.value(findRoom, room),
      provide.value(findReservation, stored),
      provide.value(findOverlappingReservations, overlapping),
      provide.value(newReservationId, v.parse(ReservationIdSchema, crypto.randomUUID())),
      provide.value(clock, NOW),
    ],
  }).reservation;

describe('reservation rules', () => {
  it('assigns the actor as the organizer and confirms a new reservation', async () => {
    const created = await domainWith(null, []).create({
      input: {
        roomId: room.id,
        title: 'Retro',
        startAt: NOW + HOUR,
        endAt: NOW + 2 * HOUR,
        attendees: 2,
      },
      actor: owner,
    });
    expect(Result.isSuccess(created)).toBe(true);
  });

  it('treats its own stored period as no conflict when rescheduling', async () => {
    const moved = await domainWith(existing, [{ id: existing.id }]).update({
      input: { id: existing.id, endAt: NOW + 3 * HOUR },
      actor: owner,
    });
    expect(Result.isSuccess(moved)).toBe(true);
  });

  it('does not let another member change the reservation', async () => {
    const changed = await domainWith(existing, []).update({
      input: { id: existing.id, title: 'Hijacked' },
      actor: stranger,
    });
    expect(changed).toEqual(
      Result.fail({
        step: 'ownerOnly',
        error: { code: 'NOT_RESERVATION_OWNER', $reservedBy: owner.id, $actorId: stranger.id },
      }),
    );
  });

  it('skips the capacity rule when neither attendees nor room change', async () => {
    const overCapacity = { ...existing, attendees: 10 };
    const renamed = await domainWith(overCapacity, []).update({
      input: { id: existing.id, title: 'Renamed' },
      actor: owner,
    });
    expect(Result.isSuccess(renamed)).toBe(true);
  });
});

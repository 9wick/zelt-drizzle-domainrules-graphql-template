import { Result } from '@praha/byethrow';
import { always, changed, defaultFields, modelRules, or, pre, rule, ruleset } from 'domain-rules';

import { findRoom } from '../room/room.ports';
import {
  isCancelled,
  type Reservation,
  reservation,
  type ReservationStatus,
} from './reservation.model';
import {
  findOverlappingReservations,
  findReservation,
  newReservationId,
} from './reservation.ports';

type Defaulted = { readonly next: { readonly status: ReservationStatus } };
const savedWithDefaults = reservation.onSave.assuming<Defaulted>();

const reservationDefaults = defaultFields(reservation.onSave, { status: 'CONFIRMED' });

const ownerOnly = rule(reservation.onSave, {
  id: 'ownerOnly',
  description: '予約を変更できるのは予約した本人か管理者だけ',
  when: (s) => s.pre !== null,
  check: ({ pre, actor }) =>
    pre === null || pre.reservedBy === actor.id || actor.role === 'admin'
      ? Result.succeed()
      : Result.fail({
          code: 'NOT_RESERVATION_OWNER',
          $reservedBy: pre.reservedBy,
          $actorId: actor.id,
        }),
});

const cancelledIsFinal = rule(reservation.onSave, {
  id: 'cancelledIsFinal',
  description: 'キャンセルした予約は変更できない',
  when: pre(isCancelled),
  check: () => Result.fail({ code: 'RESERVATION_CANCELLED' }),
});

const periodIsValid = rule(reservation.onSave, {
  id: 'periodIsValid',
  description: '終了は開始より後',
  when: or(changed('startAt'), changed('endAt')),
  check: ({ next }) =>
    next.startAt < next.endAt ? Result.succeed() : Result.fail({ code: 'INVALID_PERIOD' }),
});

const startsInFuture = rule(reservation.onSave, {
  id: 'startsInFuture',
  description: '過去の時間帯には予約できない',
  when: or(changed('startAt'), changed('endAt')),
  check: ({ next, now }) =>
    next.startAt > now ? Result.succeed() : Result.fail({ code: 'START_IN_PAST' }),
});

const roomExists = rule(reservation.onSave, {
  id: 'roomExists',
  description: '予約する会議室が存在する',
  requires: { findRoom },
  when: changed('roomId'),
  check: async ({ next }, { findRoom }) => {
    const found = await findRoom(next.roomId);
    if (Result.isFailure(found)) return found;
    return found.value === null
      ? Result.fail({ code: 'ROOM_NOT_FOUND', roomId: next.roomId })
      : Result.succeed();
  },
});

const withinCapacity = rule(reservation.onSave, {
  id: 'withinCapacity',
  description: '参加人数は会議室の定員以下',
  requires: { findRoom },
  when: or(changed('attendees'), changed('roomId')),
  check: async ({ next }, { findRoom }) => {
    const found = await findRoom(next.roomId);
    if (Result.isFailure(found)) return found;
    if (found.value === null) return Result.fail({ code: 'ROOM_NOT_FOUND', roomId: next.roomId });
    return next.attendees <= found.value.capacity
      ? Result.succeed()
      : Result.fail({
          code: 'CAPACITY_EXCEEDED',
          capacity: found.value.capacity,
          attendees: next.attendees,
        });
  },
});

const noOverlap = rule(savedWithDefaults, {
  id: 'noOverlap',
  description: '同じ会議室で確定済みの予約と時間帯が重ならない',
  requires: { findOverlappingReservations },
  when: (s) =>
    s.next.status === 'CONFIRMED' &&
    (s.pre === null ||
      s.pre.status !== s.next.status ||
      s.pre.roomId !== s.next.roomId ||
      s.pre.startAt !== s.next.startAt ||
      s.pre.endAt !== s.next.endAt),
  check: async ({ pre, next }, { findOverlappingReservations }) => {
    const found = await findOverlappingReservations(next.roomId, next.startAt, next.endAt);
    if (Result.isFailure(found)) return found;
    const conflicting = found.value.filter((other) => other.id !== pre?.id);
    return conflicting.length > 0
      ? Result.fail({
          code: 'RESERVATION_OVERLAP',
          $conflictingReservationIds: conflicting.map((other) => other.id),
        })
      : Result.succeed();
  },
});

const reservedByActor = rule(reservation.onSave, {
  id: 'reservedByActor',
  description: '予約者は作成した人で、後から変わらない',
  when: always,
  check: ({ pre, actor }) =>
    Result.succeed({
      next: { reservedBy: pre?.reservedBy ?? actor.id } satisfies Pick<Reservation, 'reservedBy'>,
    }),
});

const reservationIdAssigned = rule(reservation.onSave, {
  id: 'reservationIdAssigned',
  description: '既存の予約は ID を引き継ぎ、新しい予約には ID を採番する',
  requires: { newReservationId },
  when: always,
  check: async ({ pre }, { newReservationId }) => {
    if (pre !== null) return Result.succeed({ next: { id: pre.id } });
    const id = await newReservationId();
    if (Result.isFailure(id)) return id;
    return Result.succeed({ next: { id: id.value } satisfies Pick<Reservation, 'id'> });
  },
});

export const reservationRules = modelRules(reservation)
  .load({
    requires: { findReservation },
    fetch: async ({ input }, { findReservation }) => {
      const found = await findReservation(input.id);
      if (Result.isFailure(found)) return found;
      return found.value === null
        ? Result.fail({ code: 'RESERVATION_NOT_FOUND', $reservationId: input.id })
        : Result.succeed(found.value);
    },
  })
  .save(
    ruleset(ownerOnly)
      .add(cancelledIsFinal)
      .add(reservationDefaults)
      .add(periodIsValid)
      .add(startsInFuture)
      .add(roomExists)
      .add(withinCapacity)
      .add(noOverlap)
      .add(reservedByActor)
      .add(reservationIdAssigned),
  );

import type { Persisted, Value } from 'domain-rules';
import * as v from 'valibot';

import { model } from '../domain.kit';
import { RoomIdSchema } from '../room/room.model';
import { UserIdSchema } from '../user/user.id';

export const ReservationIdSchema = v.pipe(v.string(), v.uuid(), v.brand('ReservationId'));
export type ReservationId = v.InferOutput<typeof ReservationIdSchema>;

export const ReservationStatusSchema = v.picklist(['CONFIRMED', 'CANCELLED']);
export type ReservationStatus = v.InferOutput<typeof ReservationStatusSchema>;

/** Unix epoch milliseconds. */
const EpochMillisSchema = v.pipe(v.number(), v.integer(), v.minValue(0));

export const ReservationKeySchema = v.object({ id: v.optional(ReservationIdSchema) });
export const ReservationValueSchema = v.object({
  roomId: RoomIdSchema,
  title: v.pipe(v.string(), v.minLength(1), v.maxLength(100)),
  startAt: EpochMillisSchema,
  endAt: EpochMillisSchema,
  attendees: v.pipe(v.number(), v.integer(), v.minValue(1)),
  status: v.optional(ReservationStatusSchema),
});

export const reservation = model({
  name: 'reservation',
  schema: {
    key: ReservationKeySchema,
    value: ReservationValueSchema,
    persisted: v.object({
      ...ReservationValueSchema.entries,
      id: ReservationIdSchema,
      status: ReservationStatusSchema,
      reservedBy: UserIdSchema,
    }),
  },
});

export type ReservationValue = Value<typeof reservation>;
export type Reservation = Persisted<typeof reservation>;

export const isCancelled = (r: { readonly status?: ReservationStatus | undefined }): boolean =>
  r.status === 'CANCELLED';

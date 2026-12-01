import type { Persisted, Value } from 'domain-rules';
import * as v from 'valibot';

import { model } from '../domain.kit';

export const RoomIdSchema = v.pipe(v.string(), v.uuid(), v.brand('RoomId'));
export type RoomId = v.InferOutput<typeof RoomIdSchema>;

export const RoomKeySchema = v.object({ id: v.optional(RoomIdSchema) });
export const RoomValueSchema = v.object({
  name: v.pipe(v.string(), v.minLength(1), v.maxLength(50)),
  capacity: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(1000)),
});

export const room = model({
  name: 'room',
  schema: {
    key: RoomKeySchema,
    value: RoomValueSchema,
    persisted: v.object({ ...RoomValueSchema.entries, id: RoomIdSchema }),
  },
});

export type RoomValue = Value<typeof room>;
export type Room = Persisted<typeof room>;

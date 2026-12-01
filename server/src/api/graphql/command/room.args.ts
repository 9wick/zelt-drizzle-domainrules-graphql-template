import * as v from 'valibot';

import { RoomIdSchema, RoomValueSchema } from '../../../domain/room/room.model';

export const CreateRoomArgs = v.pick(RoomValueSchema, ['name', 'capacity']);

export const UpdateRoomArgs = v.object({
  id: RoomIdSchema,
  ...v.partial(v.pick(RoomValueSchema, ['name', 'capacity'])).entries,
});

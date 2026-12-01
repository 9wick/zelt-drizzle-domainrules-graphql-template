import * as v from 'valibot';

import { RoomIdSchema } from '../../../domain/room/room.model';

export const RoomArgs = v.object({ id: RoomIdSchema });

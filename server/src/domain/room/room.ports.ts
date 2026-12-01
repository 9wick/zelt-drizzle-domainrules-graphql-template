import { cached, port } from 'domain-rules';

import type { Room, RoomId } from './room.model';

export const findRoom = cached(port('findRoom').of<(id: RoomId) => Room | null, never>());
export const newRoomId = port('newRoomId').of<() => RoomId, never>();

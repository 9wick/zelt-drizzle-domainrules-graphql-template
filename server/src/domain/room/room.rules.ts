import { Result } from '@praha/byethrow';
import { always, modelRules, rule, ruleset } from 'domain-rules';

import { type Room, room } from './room.model';
import { findRoom, newRoomId } from './room.ports';

const adminManagesRooms = rule(room.onSave, {
  id: 'adminManagesRooms',
  description: '会議室を登録・変更できるのは管理者だけ',
  when: always,
  check: ({ actor }) =>
    actor.role === 'admin'
      ? Result.succeed()
      : Result.fail({ code: 'NOT_ADMIN', $actorId: actor.id, $actorRole: actor.role }),
});

const roomIdAssigned = rule(room.onSave, {
  id: 'roomIdAssigned',
  description: '既存の会議室は ID を引き継ぎ、新しい会議室には ID を採番する',
  requires: { newRoomId },
  when: always,
  check: async ({ pre }, { newRoomId }) => {
    if (pre !== null) return Result.succeed({ next: { id: pre.id } });
    const id = await newRoomId();
    if (Result.isFailure(id)) return id;
    return Result.succeed({ next: { id: id.value } satisfies Pick<Room, 'id'> });
  },
});

export const roomRules = modelRules(room)
  .load({
    requires: { findRoom },
    fetch: async ({ input }, { findRoom }) => {
      const found = await findRoom(input.id);
      if (Result.isFailure(found)) return found;
      return found.value === null
        ? Result.fail({ code: 'ROOM_NOT_FOUND', roomId: input.id })
        : Result.succeed(found.value);
    },
  })
  .save(ruleset(adminManagesRooms).add(roomIdAssigned));

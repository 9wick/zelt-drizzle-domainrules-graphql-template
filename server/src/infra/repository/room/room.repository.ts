import { Result } from '@praha/byethrow';
import { Injectable, inject } from '@zeltjs/core';
import { open, type Persistable } from 'domain-rules';
import { eq } from 'drizzle-orm';
import * as v from 'valibot';

import { type Room, type RoomId, RoomIdSchema, type room } from '../../../domain/room/room.model';
import { toServerError } from '../../db/database-error';
import { DrizzleService } from '../../db/drizzle.service';
import { rooms } from '../../db/schema';

@Injectable()
export class RoomRepository {
  constructor(private readonly db = inject(DrizzleService)) {}

  newId(): Result.Result<RoomId, never> {
    return Result.succeed(v.parse(RoomIdSchema, crypto.randomUUID()));
  }

  async findById(id: RoomId): Result.ResultAsync<Room | null, never> {
    const [row] = await this.db.client
      .select({ id: rooms.id, name: rooms.name, capacity: rooms.capacity })
      .from(rooms)
      .where(eq(rooms.id, id));
    return Result.succeed(row ?? null);
  }

  async save(
    persistable: Persistable<typeof room, 'create' | 'update'>,
  ): Result.ResultAsync<void, never> {
    const { pre, next } = open(persistable);
    const values = { name: next.name, capacity: next.capacity };
    try {
      if (pre === null) {
        await this.db.client.insert(rooms).values({ id: next.id, ...values });
      } else {
        await this.db.client.update(rooms).set(values).where(eq(rooms.id, next.id));
      }
      return Result.succeed();
    } catch (error) {
      throw toServerError(error, 'room.save');
    }
  }
}

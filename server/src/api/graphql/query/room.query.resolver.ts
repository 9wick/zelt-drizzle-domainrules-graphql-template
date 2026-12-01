import { inject } from '@zeltjs/core';
import { args, Query, Resolver } from '@zeltjs/graphql';
import { asc, eq } from 'drizzle-orm';

import { GeneratedRoomResolver, type Room } from '../../../generated/drizzle-graphql';
import { DrizzleService } from '../../../infra/db/drizzle.service';
import { rooms } from '../../../infra/db/schema';
import { RoomArgs } from './room.args';

@Resolver()
export class RoomQueryResolver extends GeneratedRoomResolver {
  constructor(private readonly db = inject(DrizzleService)) {
    super();
  }

  @Query()
  async rooms(): Promise<readonly Pick<Room, 'id'>[]> {
    return this.db.client.select({ id: rooms.id }).from(rooms).orderBy(asc(rooms.name));
  }

  @Query()
  async room(input = args(RoomArgs)): Promise<Pick<Room, 'id'> | null> {
    const [row] = await this.db.client
      .select({ id: rooms.id })
      .from(rooms)
      .where(eq(rooms.id, input.id));
    return row ?? null;
  }
}

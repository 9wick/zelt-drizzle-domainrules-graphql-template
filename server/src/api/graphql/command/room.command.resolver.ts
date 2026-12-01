import { inject } from '@zeltjs/core';
import { args, Mutation, Resolver } from '@zeltjs/graphql';

import { RoomUsecase } from '../../../usecase/room/room.usecase';
import { currentActor } from '../actor';
import type { CommandFailure, CommandSuccess } from './command-result';
import { CreateRoomArgs, UpdateRoomArgs } from './room.args';

// Zelt names GraphQL union members after these aliases, so each command declares its own pair.
type CreateRoomSuccess = CommandSuccess;
type CreateRoomFailure = CommandFailure<RoomUsecase['createRoom']>;
type CreateRoomResult = CreateRoomSuccess | CreateRoomFailure;

type UpdateRoomSuccess = CommandSuccess;
type UpdateRoomFailure = CommandFailure<RoomUsecase['updateRoom']>;
type UpdateRoomResult = UpdateRoomSuccess | UpdateRoomFailure;

@Resolver()
export class RoomCommandResolver {
  constructor(private readonly rooms = inject(RoomUsecase)) {}

  @Mutation()
  createRoom(input = args(CreateRoomArgs)): Promise<CreateRoomResult> {
    return this.rooms.createRoom(input, currentActor());
  }

  @Mutation()
  updateRoom(input = args(UpdateRoomArgs)): Promise<UpdateRoomResult> {
    return this.rooms.updateRoom(input, currentActor());
  }
}

import { Result } from '@praha/byethrow';
import { Injectable, inject } from '@zeltjs/core';
import { open } from 'domain-rules';

import type { AppActor } from '../../domain/domain.kit';
import type { RoomId, RoomValue } from '../../domain/room/room.model';
import { DomainService } from '../../infra/domain/domain.service';
import { RoomRepository } from '../../infra/repository/room/room.repository';
import { toCommandError } from '../shared/command-error';
import type { Patch } from '../shared/patch';

export type CreateRoomInput = Pick<RoomValue, 'name' | 'capacity'>;
export type UpdateRoomInput = { readonly id: RoomId } & Patch<CreateRoomInput>;

@Injectable()
export class RoomUsecase {
  constructor(
    private readonly domainService = inject(DomainService),
    private readonly rooms = inject(RoomRepository),
  ) {}

  createRoom(input: CreateRoomInput, actor: AppActor) {
    return Result.pipe(
      this.domainService.domain.room.create({ input, actor }),
      Result.andThrough(({ persistable }) => this.rooms.save(persistable)),
      Result.mapError(toCommandError),
      Result.map(({ persistable }) => ({ id: open(persistable).next.id })),
    );
  }

  updateRoom(input: UpdateRoomInput, actor: AppActor) {
    return Result.pipe(
      this.domainService.domain.room.update({ input, actor }),
      Result.andThrough(({ persistable }) => this.rooms.save(persistable)),
      Result.mapError(toCommandError),
      Result.map(({ persistable }) => ({ id: open(persistable).next.id })),
    );
  }
}

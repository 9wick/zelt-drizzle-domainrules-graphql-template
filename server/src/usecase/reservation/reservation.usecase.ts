import { Result } from '@praha/byethrow';
import { Injectable, inject } from '@zeltjs/core';
import { open } from 'domain-rules';

import type { AppActor } from '../../domain/domain.kit';
import type { ReservationId, ReservationValue } from '../../domain/reservation/reservation.model';
import { DomainService } from '../../infra/domain/domain.service';
import { ReservationRepository } from '../../infra/repository/reservation/reservation.repository';
import { toCommandError } from '../shared/command-error';
import type { Patch } from '../shared/patch';

type Details = Pick<ReservationValue, 'roomId' | 'title' | 'startAt' | 'endAt' | 'attendees'>;

export type ReserveRoomInput = Details;
export type ChangeReservationInput = { readonly id: ReservationId } & Patch<Details>;
export type CancelReservationInput = { readonly id: ReservationId };

@Injectable()
export class ReservationUsecase {
  constructor(
    private readonly domainService = inject(DomainService),
    private readonly reservations = inject(ReservationRepository),
  ) {}

  reserveRoom(input: ReserveRoomInput, actor: AppActor) {
    return Result.pipe(
      this.domainService.domain.reservation.create({ input, actor }),
      Result.andThrough(({ persistable }) => this.reservations.save(persistable)),
      Result.mapError(toCommandError),
      Result.map(({ persistable }) => ({ id: open(persistable).next.id })),
    );
  }

  changeReservation(input: ChangeReservationInput, actor: AppActor) {
    return Result.pipe(
      this.domainService.domain.reservation.update({ input, actor }),
      Result.andThrough(({ persistable }) => this.reservations.save(persistable)),
      Result.mapError(toCommandError),
      Result.map(({ persistable }) => ({ id: open(persistable).next.id })),
    );
  }

  cancelReservation(input: CancelReservationInput, actor: AppActor) {
    return Result.pipe(
      this.domainService.domain.reservation.update({
        input: { id: input.id, status: 'CANCELLED' },
        actor,
      }),
      Result.andThrough(({ persistable }) => this.reservations.save(persistable)),
      Result.mapError(toCommandError),
      Result.map(({ persistable }) => ({ id: open(persistable).next.id })),
    );
  }
}

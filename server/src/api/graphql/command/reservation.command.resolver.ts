import { Result } from '@praha/byethrow';
import { inject } from '@zeltjs/core';
import { args, Mutation, Resolver } from '@zeltjs/graphql';

import { ReservationUsecase } from '../../../usecase/reservation/reservation.usecase';
import { currentActor } from '../actor';
import type { CommandFailure, CommandSuccess } from './command-result';
import { toPublicError } from './public-error';
import { CancelReservationArgs, ChangeReservationArgs, ReserveRoomArgs } from './reservation.args';

// Zelt names GraphQL union members after these aliases, so each command declares its own pair.
type ReserveRoomSuccess = CommandSuccess;
type ReserveRoomFailure = CommandFailure<ReservationUsecase['reserveRoom']>;
type ReserveRoomResult = ReserveRoomSuccess | ReserveRoomFailure;

type ChangeReservationSuccess = CommandSuccess;
type ChangeReservationFailure = CommandFailure<ReservationUsecase['changeReservation']>;
type ChangeReservationResult = ChangeReservationSuccess | ChangeReservationFailure;

type CancelReservationSuccess = CommandSuccess;
type CancelReservationFailure = CommandFailure<ReservationUsecase['cancelReservation']>;
type CancelReservationResult = CancelReservationSuccess | CancelReservationFailure;

@Resolver()
export class ReservationCommandResolver {
  constructor(private readonly reservations = inject(ReservationUsecase)) {}

  @Mutation()
  reserveRoom(input = args(ReserveRoomArgs)): Promise<ReserveRoomResult> {
    return Result.pipe(
      this.reservations.reserveRoom(
        { ...input, startAt: Date.parse(input.startAt), endAt: Date.parse(input.endAt) },
        currentActor(),
      ),
      Result.mapError(toPublicError),
    );
  }

  @Mutation()
  changeReservation(input = args(ChangeReservationArgs)): Promise<ChangeReservationResult> {
    return Result.pipe(
      this.reservations.changeReservation(
        {
          ...input,
          startAt: input.startAt === undefined ? undefined : Date.parse(input.startAt),
          endAt: input.endAt === undefined ? undefined : Date.parse(input.endAt),
        },
        currentActor(),
      ),
      Result.mapError(toPublicError),
    );
  }

  @Mutation()
  cancelReservation(input = args(CancelReservationArgs)): Promise<CancelReservationResult> {
    return Result.pipe(
      this.reservations.cancelReservation(input, currentActor()),
      Result.mapError(toPublicError),
    );
  }
}

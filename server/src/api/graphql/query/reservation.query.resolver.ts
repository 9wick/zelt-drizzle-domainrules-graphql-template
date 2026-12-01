import { inject } from '@zeltjs/core';
import { Query, ResolveField, Resolver } from '@zeltjs/graphql';
import { and, asc, eq, gte, inArray } from 'drizzle-orm';

import { isCancelled } from '../../../domain/reservation/reservation.model';
import { GeneratedReservationResolver, type Reservation } from '../../../generated/drizzle-graphql';
import { DrizzleService } from '../../../infra/db/drizzle.service';
import { reservations, user } from '../../../infra/db/schema';
import { currentActor } from '../actor';

declare module '../../../generated/drizzle-graphql' {
  interface Reservation {
    /** ISO 8601. */
    readonly startAt: string;
    /** ISO 8601. */
    readonly endAt: string;
    readonly isCancelled: boolean;
    readonly reservedByName: string;
    readonly isMine: boolean;
  }
}

@Resolver()
export class ReservationQueryResolver extends GeneratedReservationResolver {
  constructor(private readonly db = inject(DrizzleService)) {
    super();
  }

  /** The signed-in user's confirmed reservations that have not ended yet, soonest first. */
  @Query()
  async myReservations(): Promise<readonly Pick<Reservation, 'id'>[]> {
    return this.db.client
      .select({ id: reservations.id })
      .from(reservations)
      .where(
        and(
          eq(reservations.reservedBy, currentActor().id),
          eq(reservations.status, 'CONFIRMED'),
          gte(reservations.endAt, new Date()),
        ),
      )
      .orderBy(asc(reservations.startAt));
  }

  @ResolveField()
  startAt(reservation: Pick<Reservation, '$startAt'>): string {
    return reservation.$startAt.toISOString();
  }

  @ResolveField()
  endAt(reservation: Pick<Reservation, '$endAt'>): string {
    return reservation.$endAt.toISOString();
  }

  @ResolveField()
  isCancelled(reservation: Pick<Reservation, '$status'>): boolean {
    return isCancelled({ status: reservation.$status });
  }

  @ResolveField()
  isMine(reservation: Pick<Reservation, 'reservedBy'>): boolean {
    return reservation.reservedBy === currentActor().id;
  }

  /** Batched over every reservation in the operation so a list costs one query. */
  @ResolveField()
  async reservedByName(
    parents: readonly Pick<Reservation, 'id' | 'reservedBy'>[],
  ): Promise<ReadonlyMap<Reservation['id'], string>> {
    const ids = [...new Set(parents.map((parent) => parent.reservedBy))];
    const users =
      ids.length === 0
        ? []
        : await this.db.client
            .select({ id: user.id, name: user.name })
            .from(user)
            .where(inArray(user.id, ids));
    const names = new Map(users.map((row) => [row.id, row.name]));
    return new Map(parents.map((parent) => [parent.id, names.get(parent.reservedBy) ?? '']));
  }
}

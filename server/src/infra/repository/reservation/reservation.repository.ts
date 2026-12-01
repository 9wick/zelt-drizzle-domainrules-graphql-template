import { Result } from '@praha/byethrow';
import { Injectable, inject } from '@zeltjs/core';
import { open, type Persistable } from 'domain-rules';
import { and, eq, gt, lt } from 'drizzle-orm';
import * as v from 'valibot';

import {
  type Reservation,
  type ReservationId,
  ReservationIdSchema,
  type reservation,
} from '../../../domain/reservation/reservation.model';
import type { RoomId } from '../../../domain/room/room.model';
import { DrizzleService } from '../../db/drizzle.service';
import { reservations } from '../../db/schema';
import { isExclusionViolation, toServerError } from '../../db/database-error';
import type { SaveFailure } from '../save-failure';

const NO_OVERLAP_CONSTRAINT = 'reservation_no_overlap';

const toDomain = (row: typeof reservations.$inferSelect): Reservation => ({
  id: row.id,
  roomId: row.roomId,
  reservedBy: row.reservedBy,
  title: row.title,
  startAt: row.startAt.getTime(),
  endAt: row.endAt.getTime(),
  attendees: row.attendees,
  status: row.status,
});

@Injectable()
export class ReservationRepository {
  constructor(private readonly db = inject(DrizzleService)) {}

  newId(): Result.Result<ReservationId, never> {
    return Result.succeed(v.parse(ReservationIdSchema, crypto.randomUUID()));
  }

  async findById(id: ReservationId): Result.ResultAsync<Reservation | null, never> {
    const [row] = await this.db.client.select().from(reservations).where(eq(reservations.id, id));
    return Result.succeed(row === undefined ? null : toDomain(row));
  }

  async findOverlapping(
    roomId: RoomId,
    startAt: number,
    endAt: number,
  ): Result.ResultAsync<readonly Pick<Reservation, 'id'>[], never> {
    const rows = await this.db.client
      .select({ id: reservations.id })
      .from(reservations)
      .where(
        and(
          eq(reservations.roomId, roomId),
          eq(reservations.status, 'CONFIRMED'),
          lt(reservations.startAt, new Date(endAt)),
          gt(reservations.endAt, new Date(startAt)),
        ),
      );
    return Result.succeed(rows);
  }

  /**
   * The noOverlap rule reads the table before saving, so a concurrent request can slip in between.
   * The exclusion constraint is the final guard and is reported as the same error as the rule.
   */
  async save(
    persistable: Persistable<typeof reservation, 'create' | 'update'>,
  ): Result.ResultAsync<
    void,
    SaveFailure<{ readonly code: 'RESERVATION_OVERLAP'; readonly $constraint: string }>
  > {
    const { pre, next } = open(persistable);
    const values = {
      roomId: next.roomId,
      title: next.title,
      startAt: new Date(next.startAt),
      endAt: new Date(next.endAt),
      attendees: next.attendees,
      status: next.status,
    };
    try {
      if (pre === null) {
        await this.db.client
          .insert(reservations)
          .values({ id: next.id, reservedBy: next.reservedBy, ...values });
      } else {
        await this.db.client.update(reservations).set(values).where(eq(reservations.id, next.id));
      }
      return Result.succeed();
    } catch (error) {
      if (isExclusionViolation(error, NO_OVERLAP_CONSTRAINT))
        return Result.fail({
          step: 'save',
          error: { code: 'RESERVATION_OVERLAP', $constraint: NO_OVERLAP_CONSTRAINT },
        });
      throw toServerError(error, 'reservation.save');
    }
  }
}

import { Result } from '@praha/byethrow';
import { onTest, shutdownAll } from '@zeltjs/testing';
import { open } from 'domain-rules';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';
import * as v from 'valibot';

import { zeltPrebuilt } from '../../../../.zelt/prebuilt';
import { app } from '../../../app';
import type { AppActor } from '../../../domain/domain.kit';
import type { RoomId } from '../../../domain/room/room.model';
import { UserIdSchema } from '../../../domain/user/user.id';
import { DrizzleService } from '../../db/drizzle.service';
import { user } from '../../db/schema';
import { DomainService } from '../../domain/domain.service';
import { RoomRepository } from '../room/room.repository';
import { ReservationRepository } from './reservation.repository';

const HOUR = 60 * 60 * 1000;

describe('ReservationRepository.save', () => {
  let domain: DomainService['domain'];
  let reservations: ReservationRepository;
  let actor: AppActor;
  let roomId: RoomId;

  beforeAll(async () => {
    const runtime = await onTest(app, { prebuilt: zeltPrebuilt });
    domain = (await runtime.get(DomainService)).domain;
    reservations = await runtime.get(ReservationRepository);

    const db = await runtime.get(DrizzleService);
    const id = v.parse(UserIdSchema, crypto.randomUUID());
    await db.client.insert(user).values({ id, name: 'Repo', email: `${id}@example.com` });
    actor = { id, role: 'admin' };

    const room = await domain.room.create({ input: { name: 'Repo room', capacity: 2 }, actor });
    if (Result.isFailure(room)) throw new Error(JSON.stringify(room.error));
    await (await runtime.get(RoomRepository)).save(room.value.persistable);
    roomId = open(room.value.persistable).next.id;
  });

  afterAll(() => shutdownAll());

  it('reports a slot taken after the rules passed as the same error as the rule', async () => {
    const startAt = Math.ceil(Date.now() / HOUR) * HOUR + 48 * HOUR;
    const input = { roomId, title: 'Race', attendees: 1, startAt, endAt: startAt + HOUR };

    // Both pass the noOverlap rule because neither has been saved yet.
    const first = await domain.reservation.create({ input, actor });
    const second = await domain.reservation.create({ input, actor });
    if (Result.isFailure(first) || Result.isFailure(second)) throw new Error('rules rejected');

    expect(await reservations.save(first.value.persistable)).toEqual(Result.succeed());
    expect(await reservations.save(second.value.persistable)).toEqual(
      Result.fail({
        step: 'save',
        error: { code: 'RESERVATION_OVERLAP', $constraint: 'reservation_no_overlap' },
      }),
    );
  });
});

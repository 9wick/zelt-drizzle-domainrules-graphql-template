import { onTest, shutdownAll } from '@zeltjs/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';

import { zeltPrebuilt } from '../../../.zelt/prebuilt';
import { app } from '../../app';
import { graphqlRequest, TestSession } from '../../test/test-client';

type Runtime = Awaited<ReturnType<typeof app.createRuntime>>;
type CommandError = { code: string; capacity?: number | null; attendees?: number | null };
type CommandResult = { __typename: string; value?: { id: string }; error?: CommandError };

const HOUR = 60 * 60 * 1000;
const at = (hoursFromNow: number): string => {
  const base = Math.ceil(Date.now() / HOUR) * HOUR + 24 * HOUR;
  return new Date(base + hoursFromNow * HOUR).toISOString();
};

const CREATE_ROOM = /* GraphQL */ `
  mutation ($name: String!, $capacity: Int!) {
    createRoom(name: $name, capacity: $capacity) {
      __typename
      ... on CreateRoomSuccess {
        value {
          id
        }
      }
      ... on CreateRoomFailure {
        error {
          code
        }
      }
    }
  }
`;

const RESERVE_ROOM = /* GraphQL */ `
  mutation (
    $roomId: String!
    $title: String!
    $attendees: Int!
    $startAt: String!
    $endAt: String!
  ) {
    reserveRoom(
      roomId: $roomId
      title: $title
      attendees: $attendees
      startAt: $startAt
      endAt: $endAt
    ) {
      __typename
      ... on ReserveRoomSuccess {
        value {
          id
        }
      }
      ... on ReserveRoomFailure {
        error {
          code
          capacity
          attendees
        }
      }
    }
  }
`;

const CANCEL_RESERVATION = /* GraphQL */ `
  mutation ($id: String!) {
    cancelReservation(id: $id) {
      __typename
      ... on CancelReservationSuccess {
        value {
          id
        }
      }
      ... on CancelReservationFailure {
        error {
          code
        }
      }
    }
  }
`;

const MY_RESERVATIONS = /* GraphQL */ `
  query {
    myReservations {
      id
      title
      startAt
      endAt
      isCancelled
      isMine
      reservedByName
      room {
        name
      }
    }
  }
`;

describe('meeting room reservations over GraphQL', () => {
  let runtime: Runtime;
  let admin: TestSession;
  let alice: TestSession;
  let bob: TestSession;
  let roomId: string;

  const reserve = (session: TestSession, input: Record<string, unknown>) =>
    session
      .graphql<{ reserveRoom: CommandResult }>(RESERVE_ROOM, {
        roomId,
        title: 'Standup',
        attendees: 3,
        startAt: at(0),
        endAt: at(1),
        ...input,
      })
      .then((data) => data.reserveRoom);

  beforeAll(async () => {
    runtime = await onTest(app, { prebuilt: zeltPrebuilt });
    admin = await TestSession.signUp(runtime.http, { email: 'admin@example.com', name: 'Admin' });
    alice = await TestSession.signUp(runtime.http, { email: 'alice@example.com', name: 'Alice' });
    bob = await TestSession.signUp(runtime.http, { email: 'bob@example.com', name: 'Bob' });
  });

  afterAll(() => shutdownAll());

  it('rejects GraphQL requests without a session', async () => {
    const res = await graphqlRequest(runtime.http, MY_RESERVATIONS);
    expect(res.status).toBe(401);
  });

  it('lets only administrators register rooms', async () => {
    const denied = await alice.graphql<{ createRoom: CommandResult }>(CREATE_ROOM, {
      name: 'Orion',
      capacity: 4,
    });
    expect(denied.createRoom).toEqual({
      __typename: 'CreateRoomFailure',
      error: { code: 'NOT_ADMIN' },
    });

    const created = await admin.graphql<{ createRoom: CommandResult }>(CREATE_ROOM, {
      name: 'Orion',
      capacity: 4,
    });
    expect(created.createRoom.__typename).toBe('CreateRoomSuccess');
    roomId = created.createRoom.value?.id ?? '';
  });

  it('reserves a free slot and shows it on the query side', async () => {
    const reserved = await reserve(alice, {});
    expect(reserved.__typename).toBe('ReserveRoomSuccess');

    const { myReservations } = await alice.graphql<{
      myReservations: readonly Record<string, unknown>[];
    }>(MY_RESERVATIONS);
    expect(myReservations).toEqual([
      {
        id: reserved.value?.id,
        title: 'Standup',
        startAt: at(0),
        endAt: at(1),
        isCancelled: false,
        isMine: true,
        reservedByName: 'Alice',
        room: { name: 'Orion' },
      },
    ]);
  });

  it('returns the rule that rejected the reservation as a typed error', async () => {
    expect(await reserve(bob, { startAt: at(0.5), endAt: at(1.5) })).toEqual({
      __typename: 'ReserveRoomFailure',
      error: { code: 'RESERVATION_OVERLAP', capacity: null, attendees: null },
    });
    expect(await reserve(bob, { startAt: at(2), endAt: at(3), attendees: 5 })).toMatchObject({
      error: { code: 'CAPACITY_EXCEEDED', capacity: 4, attendees: 5 },
    });
    expect(await reserve(bob, { startAt: at(3), endAt: at(2) })).toMatchObject({
      error: { code: 'INVALID_PERIOD' },
    });
    expect(
      await reserve(bob, {
        startAt: new Date(Date.now() - HOUR).toISOString(),
        endAt: new Date(Date.now() + HOUR).toISOString(),
      }),
    ).toMatchObject({ error: { code: 'START_IN_PAST' } });
  });

  it('lets only the owner cancel, and only once', async () => {
    const reserved = await reserve(alice, { startAt: at(4), endAt: at(5) });
    const cancel = (session: TestSession) =>
      session
        .graphql<{ cancelReservation: CommandResult }>(CANCEL_RESERVATION, {
          id: reserved.value?.id,
        })
        .then((data) => data.cancelReservation);

    expect(await cancel(bob)).toMatchObject({ error: { code: 'NOT_RESERVATION_OWNER' } });
    expect(await cancel(alice)).toMatchObject({ __typename: 'CancelReservationSuccess' });
    expect(await cancel(alice)).toMatchObject({ error: { code: 'RESERVATION_CANCELLED' } });

    // The slot is free again once cancelled.
    expect(await reserve(bob, { startAt: at(4), endAt: at(5) })).toMatchObject({
      __typename: 'ReserveRoomSuccess',
    });
  });
});

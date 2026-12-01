import { onTest, shutdownAll } from '@zeltjs/testing';
import postgres from 'postgres';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vite-plus/test';

import { zeltPrebuilt } from '../../../.zelt/prebuilt';
import { app } from '../../app';
import { TestSession } from '../../test/test-client';

type Runtime = Awaited<ReturnType<typeof app.createRuntime>>;

const MY_RESERVATIONS = /* GraphQL */ `
  query {
    myReservations {
      id
    }
  }
`;

describe('errors thrown while serving GraphQL', () => {
  let runtime: Runtime;
  let session: TestSession;
  // A connection outside the app, standing in for an operator or a concurrent transaction.
  let admin: postgres.Sql;

  const databaseName = async (): Promise<string> => {
    const [row] = await admin<{ name: string }[]>`select current_database() as name`;
    if (row === undefined) throw new Error('current_database() returned no row');
    return row.name;
  };

  beforeAll(async () => {
    admin = postgres(process.env['DATABASE_URL'] ?? '', { max: 2, onnotice: () => {} });
    // Applies to the app's connections, which open after this; a blocked query then times out.
    await admin.unsafe(`alter database "${await databaseName()}" set statement_timeout = '500ms'`);

    runtime = await onTest(app, { prebuilt: zeltPrebuilt });
    session = await TestSession.signUp(runtime.http, {
      email: 'errors@example.com',
      name: 'Errors',
    });
  });

  afterEach(async () => {
    await admin`alter table if exists reservation_hidden rename to reservation`;
  });

  afterAll(async () => {
    await shutdownAll();
    await admin.unsafe(`alter database "${await databaseName()}" reset statement_timeout`);
    await admin.end();
  });

  const query = (): Promise<Response> => session.request(MY_RESERVATIONS);

  it('answers a bug with 500 and keeps the SQL on the server', async () => {
    await admin`alter table reservation rename to reservation_hidden`;

    const res = await query();
    const body = await res.text();

    expect(res.status).toBe(500);
    expect(JSON.parse(body)).toEqual({ code: 'INTERNAL_ERROR', message: 'Internal server error' });
    expect(body).not.toContain('select');
  });

  it('answers a failure that may pass with 503', async () => {
    const res = await admin.begin(async (tx) => {
      await tx`lock table reservation in access exclusive mode`;
      return query();
    });

    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({
      code: 'TEMPORARY_SERVER_ERROR',
      message: 'Temporarily unavailable, try again later',
    });
  });
});

import { createApp, http, scheduler } from '@zeltjs/core';

import { BetterAuthMiddleware } from './api/auth/better-auth.middleware';
import { graphqlEndpoint } from './api/graphql/graphql.endpoint';
import { ServerErrorHandler } from './api/http/server-error.handler';
import { OutboxRelayScheduler } from './api/scheduler/outbox-relay.scheduler';

export const app = createApp([
  http({
    middlewares: [BetterAuthMiddleware],
    errorHandlers: [ServerErrorHandler],
    children: [graphqlEndpoint],
  }),
  scheduler([OutboxRelayScheduler]),
]);

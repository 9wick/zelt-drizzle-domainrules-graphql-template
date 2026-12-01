import { createApp, http } from '@zeltjs/core';

import { BetterAuthMiddleware } from './api/auth/better-auth.middleware';
import { graphqlEndpoint } from './api/graphql/graphql.endpoint';
import { LogUnhandledErrorHandler } from './api/http/log-unhandled.error-handler';

export const app = createApp([
  http({
    middlewares: [BetterAuthMiddleware],
    errorHandlers: [LogUnhandledErrorHandler],
    children: [graphqlEndpoint],
  }),
]);

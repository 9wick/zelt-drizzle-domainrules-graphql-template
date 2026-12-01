import { http } from '@zeltjs/core';
import { graphql } from '@zeltjs/graphql';

import { RequireSessionMiddleware } from '../auth/require-session.middleware';

import { ReservationCommandResolver } from './command/reservation.command.resolver';
import { RoomCommandResolver } from './command/room.command.resolver';
import { ReservationQueryResolver } from './query/reservation.query.resolver';
import { RoomQueryResolver } from './query/room.query.resolver';

export const graphqlEndpoint = http({
  path: '/graphql',
  middlewares: [RequireSessionMiddleware],
  children: [
    graphql({
      path: '/',
      resolvers: [
        RoomQueryResolver,
        ReservationQueryResolver,
        RoomCommandResolver,
        ReservationCommandResolver,
      ],
    }),
  ],
});

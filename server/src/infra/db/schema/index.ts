import 'drizzle-metadata/register';
import '@zeltjs/graphql-drizzle/metadata';

import { account, session, user, verification } from './auth.schema';

// Better Auth owns these tables and regenerates auth.schema.ts, so they are hidden from GraphQL
// here instead of in the generated file.
for (const table of [user, session, account, verification]) table.meta({ graphqlHidden: true });

export * from './auth.schema';
export * from './room.schema';
export * from './reservation.schema';
export * from './article.schema';
export * from './outbox.schema';
export * from './relations';

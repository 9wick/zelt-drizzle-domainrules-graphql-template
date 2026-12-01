import { drizzle } from 'drizzle-orm/postgres-js';

import * as schema from '../db/schema';
import { createAuth } from './auth';

// Entry for `pnpm auth:generate`, which only reads the configuration to emit the Drizzle schema.
export const auth = createAuth(drizzle.mock({ schema }), {
  secret: 'schema-generation-only',
  baseUrl: 'http://localhost',
  trustedOrigins: [],
  adminEmails: [],
});

import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { admin } from 'better-auth/plugins';

import type { Database } from '../db/drizzle.service';
import * as schema from '../db/schema';

export type AuthOptions = {
  readonly secret: string;
  readonly baseUrl: string;
  readonly trustedOrigins: readonly string[];
  readonly adminEmails: readonly string[];
};

export const AUTH_BASE_PATH = '/api/auth';

export const createAuth = (db: Database, options: AuthOptions) =>
  betterAuth({
    secret: options.secret,
    baseURL: options.baseUrl,
    basePath: AUTH_BASE_PATH,
    trustedOrigins: [...options.trustedOrigins],
    database: drizzleAdapter(db, { provider: 'pg', schema }),
    emailAndPassword: { enabled: true },
    plugins: [admin()],
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({
            data: {
              ...user,
              role: options.adminEmails.includes(user.email.toLowerCase()) ? 'admin' : 'user',
            },
          }),
        },
      },
    },
  });

export type Auth = ReturnType<typeof createAuth>;

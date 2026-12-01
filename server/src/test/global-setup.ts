import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import type { TestProject } from 'vite-plus/test/node';

let container: StartedPostgreSqlContainer | undefined;

/** One disposable PostgreSQL with the real migrations applied, shared by every test file. */
export async function setup(project: TestProject): Promise<void> {
  container = await new PostgreSqlContainer('postgres:17.2').start();
  const url = container.getConnectionUri();
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  await migrate(drizzle(sql), { migrationsFolder: './drizzle' });
  await sql.end();

  project.provide('env', {
    DATABASE_URL: url,
    BETTER_AUTH_SECRET: 'test-secret-at-least-32-characters-long',
    BETTER_AUTH_URL: 'http://localhost',
    TRUSTED_ORIGINS: 'http://localhost',
    ADMIN_EMAILS: 'admin@example.com',
    NODE_ENV: 'development',
  });
}

export async function teardown(): Promise<void> {
  await container?.stop();
}

declare module 'vite-plus/test' {
  export interface ProvidedContext {
    readonly env: Readonly<Record<string, string>>;
  }
}

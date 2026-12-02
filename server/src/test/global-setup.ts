import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { GenericContainer, type StartedTestContainer, Wait } from 'testcontainers';
import type { TestProject } from 'vite-plus/test/node';

let container: StartedPostgreSqlContainer | undefined;
let mailpit: StartedTestContainer | undefined;

const SMTP_PORT = 1025;
const MAILPIT_API_PORT = 8025;

/**
 * One disposable PostgreSQL with the real migrations applied, and one Mailpit that accepts mail
 * over real SMTP so tests can read what was sent. Both are shared by every test file.
 */
export async function setup(project: TestProject): Promise<void> {
  [container, mailpit] = await Promise.all([
    new PostgreSqlContainer('postgres:17.2').start(),
    new GenericContainer('axllent/mailpit:v1.33.1')
      .withExposedPorts(SMTP_PORT, MAILPIT_API_PORT)
      .withWaitStrategy(Wait.forHttp('/readyz', MAILPIT_API_PORT))
      .start(),
  ]);
  const url = container.getConnectionUri();
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  await migrate(drizzle(sql), { migrationsFolder: './drizzle' });
  await sql.end();

  project.provide('env', {
    DATABASE_URL: url,
    BETTER_AUTH_SECRET: 'test-secret-at-least-32-characters-long',
    BETTER_AUTH_URL: 'http://localhost',
    TRUSTED_ORIGINS: 'http://localhost',
    ADMIN_EMAILS: 'admin@example.com,editor@example.com',
    SMTP_URL: `smtp://${mailpit.getHost()}:${mailpit.getMappedPort(SMTP_PORT)}`,
    MAIL_FROM: 'App <noreply@example.com>',
    NODE_ENV: 'development',
  });
  project.provide(
    'mailpitUrl',
    `http://${mailpit.getHost()}:${mailpit.getMappedPort(MAILPIT_API_PORT)}`,
  );
}

export async function teardown(): Promise<void> {
  await Promise.all([container?.stop(), mailpit?.stop()]);
}

declare module 'vite-plus/test' {
  export interface ProvidedContext {
    readonly env: Readonly<Record<string, string>>;
    readonly mailpitUrl: string;
  }
}

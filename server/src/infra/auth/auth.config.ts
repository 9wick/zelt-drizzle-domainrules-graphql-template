import { Config, Env, inject } from '@zeltjs/core';

@Config
export class AuthConfig {
  constructor(private readonly env = inject(Env)) {}

  get secret(): string {
    return this.env.getStringOrThrow('BETTER_AUTH_SECRET');
  }

  /** Public origin of this server; Better Auth builds callback URLs from it. */
  get baseUrl(): string {
    return this.env.getStringOrThrow('BETTER_AUTH_URL');
  }

  /** Origins allowed to call the auth endpoints with cookies (the front app). */
  get trustedOrigins(): readonly string[] {
    return this.env
      .getStringOrThrow('TRUSTED_ORIGINS')
      .split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin !== '');
  }

  /** Users who sign up with these addresses become administrators. */
  get adminEmails(): readonly string[] {
    return this.env
      .getString('ADMIN_EMAILS')
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter((email) => email !== '');
  }
}

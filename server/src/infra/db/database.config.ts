import { Config, Env, inject } from '@zeltjs/core';

@Config
export class DatabaseConfig {
  constructor(private readonly env = inject(Env)) {}

  get url(): string {
    return this.env.getStringOrThrow('DATABASE_URL');
  }
}

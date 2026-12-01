import {
  Injectable,
  inject,
  type Lifecycle,
  LifecycleManager,
  type ReadyValue,
} from '@zeltjs/core';

import { DrizzleService } from '../db/drizzle.service';
import { type Auth, createAuth } from './auth';
import { AuthConfig } from './auth.config';

type AuthReady = { readonly auth: Auth };

/** Owns the Better Auth instance, created once the database connection is ready. */
@Injectable()
export class AuthService implements Lifecycle<AuthReady> {
  private readonly ready: ReadyValue<AuthReady>;

  constructor(
    private readonly db = inject(DrizzleService),
    private readonly config = inject(AuthConfig),
    lifecycle = inject(LifecycleManager),
  ) {
    this.ready = lifecycle.register(this);
  }

  startup(): AuthReady {
    return {
      auth: createAuth(this.db.client, {
        secret: this.config.secret,
        baseUrl: this.config.baseUrl,
        trustedOrigins: this.config.trustedOrigins,
        adminEmails: this.config.adminEmails,
      }),
    };
  }

  shutdown(): void {}

  get auth(): Auth {
    return this.ready.auth;
  }
}

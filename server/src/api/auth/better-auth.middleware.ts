import {
  captureContext,
  inject,
  Middleware,
  type Next,
  requestContext,
  setUser,
} from '@zeltjs/core';

import { AUTH_BASE_PATH } from '../../infra/auth/auth';
import { AuthService } from '../../infra/auth/auth.service';

/**
 * Connects Better Auth to Zelt: serves its endpoints (sign-up, sign-in, sessions) and puts the
 * signed-in user into Zelt's auth context for everything else.
 */
@Middleware
export class BetterAuthMiddleware {
  constructor(private readonly authService = inject(AuthService)) {}

  async use(
    next: Next,
    raw = requestContext().req.raw,
    context = captureContext(),
  ): Promise<Response | undefined> {
    if (new URL(raw.url).pathname.startsWith(`${AUTH_BASE_PATH}/`)) {
      return this.authService.auth.handler(raw);
    }
    const session = await this.authService.auth.api.getSession({ headers: raw.headers });
    if (session !== null) {
      // The ambient context is gone after the await in sync mode; restore the captured one.
      context.run(() => setUser({ id: session.user.id, role: session.user.role ?? 'user' }));
    }
    await next();
    return undefined;
  }
}

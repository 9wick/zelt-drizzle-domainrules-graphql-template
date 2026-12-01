import { currentUser, Middleware, type Next } from '@zeltjs/core';

/** Rejects requests without a signed-in user; mount it in front of endpoints that need one. */
@Middleware
export class RequireSessionMiddleware {
  async use(next: Next): Promise<Response | undefined> {
    if (currentUser() === undefined) {
      return Response.json({ message: 'Sign-in required' }, { status: 401 });
    }
    await next();
    return undefined;
  }
}

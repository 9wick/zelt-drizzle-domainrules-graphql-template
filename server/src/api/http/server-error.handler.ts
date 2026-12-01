import { ErrorHandler, HTTPException, inject, Logger } from '@zeltjs/core';

import { toServerError } from '../../infra/db/database-error';
import { Panic } from '../../shared/server-error';

/**
 * The sentinel for everything thrown while serving a request. Throwers that know what failed send
 * `Panic` or `TemporaryServerError` with detail; anything else is classified here. Clients only
 * learn whether retrying may help.
 */
@ErrorHandler
export class ServerErrorHandler {
  constructor(private readonly logger = inject(Logger)) {}

  onError(error: Error): Response | undefined {
    if (error instanceof HTTPException) return undefined;
    const serverError = toServerError(error);
    const log = { detail: serverError.detail, cause: serverError.cause, stack: serverError.stack };

    if (serverError instanceof Panic) {
      this.logger.error(serverError.message, log);
      return Response.json(
        { code: 'INTERNAL_ERROR', message: 'Internal server error' },
        { status: 500 },
      );
    }
    this.logger.warn(serverError.message, log);
    return Response.json(
      { code: 'TEMPORARY_SERVER_ERROR', message: 'Temporarily unavailable, try again later' },
      { status: 503 },
    );
  }
}

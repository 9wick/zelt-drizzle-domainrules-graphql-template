import { ErrorHandler, HTTPException, inject, Logger } from '@zeltjs/core';

import { Panic } from '../../usecase/shared/command-error';

/** Records errors nothing handled before the default handler turns them into a bare 500. */
@ErrorHandler
export class LogUnhandledErrorHandler {
  constructor(private readonly logger = inject(Logger)) {}

  onError(error: Error): undefined {
    if (error instanceof HTTPException) return undefined;
    this.logger.error(error.message, {
      name: error.name,
      stack: error.stack,
      ...(error instanceof Panic ? { detail: error.detail } : {}),
    });
    return undefined;
  }
}

import { ErrorHandler, HTTPException, inject, Logger } from '@zeltjs/core';

/** Records errors nothing handled before the default handler turns them into a bare 500. */
@ErrorHandler
export class LogUnhandledErrorHandler {
  constructor(private readonly logger = inject(Logger)) {}

  onError(error: Error): undefined {
    if (!(error instanceof HTTPException)) {
      this.logger.error(error.stack ?? `${error.name}: ${error.message}`);
    }
    return undefined;
  }
}

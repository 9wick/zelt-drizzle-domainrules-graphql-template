/**
 * The only errors the server throws. Every other failure is a `Result`. Both carry structured
 * detail for logs; their message names only the kind, so nothing internal leaks if one is shown.
 */

/** Where in the server a failure was noticed, when the thrower knows it. */
type Operation = { readonly operation?: string | undefined };

type PanicDetail =
  | {
      readonly kind: 'DOMAIN_REJECTED_VALIDATED_INPUT';
      readonly issues: readonly { readonly path: string; readonly message: string }[];
    }
  | ({
      readonly kind: 'UNMAPPED_CONSTRAINT_VIOLATION';
      readonly sqlstate: string;
      readonly constraint: string | undefined;
    } & Operation)
  | { readonly kind: 'EVENT_TARGET_MISSING'; readonly eventId: string }
  | ({ readonly kind: 'UNCLASSIFIED' } & Operation);

/** A bug: the program reached a state it must never reach. Retrying cannot help. */
export class Panic extends Error {
  override readonly name = 'Panic';

  constructor(
    readonly detail: PanicDetail,
    options?: ErrorOptions,
  ) {
    super(`Panic: ${detail.kind}`, options);
  }
}

type TemporaryServerErrorDetail = {
  readonly kind: 'DB_UNAVAILABLE' | 'DB_CONFLICT' | 'MAIL_UNAVAILABLE';
  readonly code: string;
} & Operation;

/** The program is correct but something it depends on failed; the same request may succeed later. */
export class TemporaryServerError extends Error {
  override readonly name = 'TemporaryServerError';

  constructor(
    readonly detail: TemporaryServerErrorDetail,
    options?: ErrorOptions,
  ) {
    super(`TemporaryServerError: ${detail.kind}`, options);
  }
}

export type ServerError = Panic | TemporaryServerError;

export const isServerError = (error: unknown): error is ServerError =>
  error instanceof Panic || error instanceof TemporaryServerError;

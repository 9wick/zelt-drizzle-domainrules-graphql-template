import type { InputFailure } from 'domain-rules';

type Failure = { readonly step: string; readonly error: unknown };

type PanicDetail = {
  readonly kind: 'DOMAIN_REJECTED_VALIDATED_INPUT';
  readonly issues: readonly { readonly path: string; readonly message: string }[];
};

/**
 * Thrown for states the program must never reach; nothing recovers from it. The message names only
 * the kind because GraphQL returns it to the client; the structured detail stays on the server.
 */
export class Panic extends Error {
  override readonly name = 'Panic';

  constructor(readonly detail: PanicDetail) {
    super(`Panic: ${detail.kind}`);
  }
}

type IssuePath = InputFailure['error']['issues'][number]['path'];

const fieldPath = (path: IssuePath): string =>
  path === undefined
    ? '(root)'
    : path.map((segment) => String(typeof segment === 'object' ? segment.key : segment)).join('.');

const isInputFailure = (failure: Failure): failure is InputFailure => failure.step === 'input';

/**
 * Turns a domain or save failure into the structured error the command returns.
 *
 * Input failures panic: the API validates arguments with the domain's own schemas and
 * cross-field constraints are rules, so the domain rejecting input means the two disagree.
 */
export const toCommandError = <F extends Failure>(
  failure: F,
): Exclude<F, InputFailure>['error'] => {
  if (isInputFailure(failure)) {
    throw new Panic({
      kind: 'DOMAIN_REJECTED_VALIDATED_INPUT',
      issues: failure.error.issues.map((issue) => ({
        path: fieldPath(issue.path),
        message: issue.message,
      })),
    });
  }
  return failure.error;
};

import type { InputFailure } from 'domain-rules';

type Failure = { readonly step: string; readonly error: unknown };

/** Thrown for states the program must never reach; nothing recovers from it. */
export class Panic extends Error {
  override readonly name = 'Panic';
}

type IssuePath = InputFailure['error']['issues'][number]['path'];

const fieldPath = (path: IssuePath): string =>
  path === undefined
    ? '(root)'
    : path.map((segment) => String(typeof segment === 'object' ? segment.key : segment)).join('.');

const isInputFailure = (failure: Failure): failure is InputFailure => failure.step === 'input';

/**
 * Turns a domain or save failure into the error code the command returns.
 *
 * Input failures panic: the API validates arguments with the domain's own schemas and
 * cross-field constraints are rules, so the domain rejecting input means the two disagree.
 */
export const toCommandError = <F extends Failure>(
  failure: F,
): Exclude<F, InputFailure>['error'] => {
  if (isInputFailure(failure)) {
    const paths = failure.error.issues.map((issue) => fieldPath(issue.path)).join(', ');
    // GraphQL returns a thrown message to the client, so it names fields, never values.
    throw new Panic(`Domain rejected input that passed API validation: ${paths}`);
  }
  return failure.error;
};

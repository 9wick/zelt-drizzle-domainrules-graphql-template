import type { TypedDocumentString } from '../generated/graphql/graphql';

type GraphqlResponse<T> = {
  readonly data?: T;
  readonly errors?: readonly { readonly message: string }[];
};

/** The session ended; the auth layout sends the user back to sign-in. */
export class UnauthenticatedError extends Error {
  override readonly name = 'UnauthenticatedError';
}

/**
 * Runs a generated GraphQL document. Expected command failures arrive as data (the `...Failure`
 * union members); anything in `errors` is a bug on one side of the contract and is thrown.
 */
export const execute = async <TResult, TVariables>(
  document: TypedDocumentString<TResult, TVariables>,
  ...[variables]: TVariables extends Record<string, never> ? [] : [TVariables]
): Promise<TResult> => {
  const res = await fetch('/graphql', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/graphql-response+json',
    },
    body: JSON.stringify({ query: document.toString(), variables }),
  });
  if (res.status === 401) throw new UnauthenticatedError();
  // The generated document types are the contract for the response shape.
  const body = (await res.json()) as GraphqlResponse<TResult>;
  if (body.errors !== undefined || body.data === undefined) {
    throw new Error(`GraphQL request failed: ${JSON.stringify(body.errors)}`);
  }
  return body.data;
};

/** Fields whose name starts with `$` carry server-side detail for logs and never leave the API. */
type PrivateKey = `$${string}`;

/** A structured error without its private fields; distributes over unions of errors. */
export type PublicError<E> = E extends object
  ? { readonly [K in keyof E as K extends PrivateKey ? never : K]: E[K] }
  : never;

const isPublicKey = (key: string): boolean => !key.startsWith('$');

export const toPublicError = <E extends object>(error: E): PublicError<E> =>
  // Object.fromEntries loses the key types; the filter is exactly the PrivateKey exclusion above.
  Object.fromEntries(Object.entries(error).filter(([key]) => isPublicKey(key))) as PublicError<E>;

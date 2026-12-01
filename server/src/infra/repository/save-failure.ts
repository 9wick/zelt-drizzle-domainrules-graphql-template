/** A failure detected while saving, shaped like a domain failure so usecases handle both alike. */
export type SaveFailure<E> = { readonly step: 'save'; readonly error: E };

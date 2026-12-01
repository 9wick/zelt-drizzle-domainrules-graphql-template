/** Fields to change; an omitted or `undefined` field keeps its stored value (domain-rules merge). */
export type Patch<T> = { readonly [K in keyof T]?: T[K] | undefined };

import type { Result } from '@praha/byethrow';
import type * as v from 'valibot';

import type { PublicError } from './public-error';

/**
 * What a successful command returns over GraphQL. Commands only acknowledge with the target's ID;
 * clients read the new state through queries. The ID is a plain string because Zelt's code-first
 * schema cannot express branded strings inside union members.
 */
export type CommandSuccess = Result.Success<{ readonly id: string }>;

type KeysOf<E> = E extends unknown ? keyof E : never;
type FieldOf<E, K extends PropertyKey> = E extends unknown
  ? K extends keyof E
    ? E[K]
    : never
  : never;

/**
 * Every error of a command as one GraphQL object: `code` becomes an enum and the other fields are
 * nullable, present for the codes that carry them. Zelt cannot yet emit a union discriminated by
 * `code`, so the per-error shapes are merged here.
 */
type GraphqlError<E> = {
  readonly [K in KeysOf<E>]?: Unbranded<FieldOf<E, K>> | null;
} & { readonly code: FieldOf<E, 'code'> };

/** Zelt's schema cannot express branded scalars inside union members; clients see the base type. */
type Unbranded<T> =
  T extends v.Brand<string | number | symbol>
    ? T extends string
      ? string
      : T extends number
        ? number
        : T
    : T;

type UsecaseMethod = (
  ...args: never[]
) => Result.ResultMaybeAsync<unknown, { readonly code: string }>;

/** The failure half of a usecase's result as clients see it: public fields only, merged. */
export type CommandFailure<U extends UsecaseMethod> = Result.Failure<
  GraphqlError<PublicError<Result.InferFailure<U>>>
>;

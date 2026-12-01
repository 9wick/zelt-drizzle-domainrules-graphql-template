import type { Result } from '@praha/byethrow';

/**
 * What a successful command returns over GraphQL. Commands only acknowledge with the target's ID;
 * clients read the new state through queries. The ID is a plain string because Zelt's code-first
 * schema cannot express branded strings inside union members.
 */
export type CommandSuccess = Result.Success<{ readonly id: string }>;

/** The failure half of a usecase's result, carried over GraphQL as is. */
export type CommandFailure<
  U extends (...args: never[]) => Result.ResultMaybeAsync<unknown, unknown>,
> = Result.Failure<Result.InferFailure<U>>;

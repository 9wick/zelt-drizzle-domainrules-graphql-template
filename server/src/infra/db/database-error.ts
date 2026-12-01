import postgres from 'postgres';

import {
  isServerError,
  Panic,
  type ServerError,
  TemporaryServerError,
} from '../../shared/server-error';

const EXCLUSION_VIOLATION = '23P01';

/** Drizzle wraps driver errors in `DrizzleQueryError`; the driver's error is its `cause`. */
const driverError = (error: unknown): unknown =>
  error instanceof Error && error.cause !== undefined ? error.cause : error;

export const isExclusionViolation = (error: unknown, constraint: string): boolean => {
  const cause = driverError(error);
  return (
    cause instanceof postgres.PostgresError &&
    cause.code === EXCLUSION_VIOLATION &&
    cause.constraint_name === constraint
  );
};

/** postgres.js reports a lost or unreachable server with these codes instead of a SQLSTATE. */
const CONNECTION_CODES = new Set([
  'CONNECTION_CLOSED',
  'CONNECTION_DESTROYED',
  'CONNECTION_ENDED',
  'CONNECT_TIMEOUT',
  'CANCEL_UNANSWERED',
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
  'ENOTFOUND',
]);

/** SQLSTATE classes the database uses when it cannot serve the request right now. */
const UNAVAILABLE_CLASSES = new Set([
  '08', // connection exception
  '53', // insufficient resources
  '57', // operator intervention, including statement timeouts and shutdowns
]);

// serialization failure, deadlock, lock not available
const CONFLICT_CODES = new Set(['40001', '40P01', '55P03']);

const INTEGRITY_CLASS = '23';

const errorCode = (error: unknown): string | undefined => {
  if (!(error instanceof Error) || !('code' in error)) return undefined;
  return typeof error.code === 'string' ? error.code : undefined;
};

/**
 * Repositories map the constraint violations their rules guard into `Result`s first, so any
 * integrity violation reaching here is a constraint the domain has no rule for: a bug.
 */
const classifyDatabaseError = (error: unknown, operation?: string): ServerError | undefined => {
  const cause = driverError(error);
  const code = errorCode(cause);
  if (code === undefined) return undefined;
  const options = { cause: error };

  if (cause instanceof postgres.PostgresError) {
    if (CONFLICT_CODES.has(code))
      return new TemporaryServerError({ kind: 'DB_CONFLICT', code, operation }, options);
    if (UNAVAILABLE_CLASSES.has(code.slice(0, 2)))
      return new TemporaryServerError({ kind: 'DB_UNAVAILABLE', code, operation }, options);
    if (code.startsWith(INTEGRITY_CLASS))
      return new Panic(
        {
          kind: 'UNMAPPED_CONSTRAINT_VIOLATION',
          sqlstate: code,
          constraint: cause.constraint_name,
          operation,
        },
        options,
      );
    return undefined;
  }
  return CONNECTION_CODES.has(code)
    ? new TemporaryServerError({ kind: 'DB_UNAVAILABLE', code, operation }, options)
    : undefined;
};

/**
 * Turns anything thrown into one of the two errors the server may throw. Errors nobody recognises
 * are treated as bugs, so an unexpected failure is never reported as something retrying can fix.
 */
export const toServerError = (error: unknown, operation?: string): ServerError =>
  isServerError(error)
    ? error
    : (classifyDatabaseError(error, operation) ??
      new Panic({ kind: 'UNCLASSIFIED', operation }, { cause: error }));

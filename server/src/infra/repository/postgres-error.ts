import postgres from 'postgres';

const EXCLUSION_VIOLATION = '23P01';

export const isExclusionViolation = (error: unknown, constraint: string): boolean => {
  const cause = error instanceof Error && error.cause !== undefined ? error.cause : error;
  return (
    cause instanceof postgres.PostgresError &&
    cause.code === EXCLUSION_VIOLATION &&
    cause.constraint_name === constraint
  );
};

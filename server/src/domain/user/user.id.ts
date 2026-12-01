import * as v from 'valibot';

export const UserIdSchema = v.pipe(v.string(), v.minLength(1), v.brand('UserId'));
export type UserId = v.InferOutput<typeof UserIdSchema>;

import { describe, expect, it } from 'vite-plus/test';

import { toPublicError } from './public-error';

describe('toPublicError', () => {
  it('drops private fields and keeps the rest', () => {
    const error = { code: 'CAPACITY_EXCEEDED', capacity: 4, $actorId: 'u1' } as const;
    expect(toPublicError(error)).toEqual({ code: 'CAPACITY_EXCEEDED', capacity: 4 });
  });
});

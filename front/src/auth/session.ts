import { queryOptions } from '@tanstack/react-query';

import { authClient } from '../lib/auth-client';

export const sessionQueryOptions = queryOptions({
  queryKey: ['session'],
  queryFn: async () => {
    const { data, error } = await authClient.getSession();
    if (error !== null) throw new Error(error.message ?? 'Failed to load the session');
    return data;
  },
});

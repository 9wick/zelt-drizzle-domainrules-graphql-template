import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';

import { sessionQueryOptions } from '../auth/session';

/** Sign-in and sign-up pages; a signed-in user goes straight to the app. */
export const Route = createFileRoute('/_auth')({
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.query({
      ...sessionQueryOptions,
      staleTime: 'static',
    });
    if (session !== null) throw redirect({ to: '/' });
  },
  component: () => (
    <main className="auth-page">
      <h1 className="brand">会議室予約</h1>
      <Outlet />
    </main>
  ),
});

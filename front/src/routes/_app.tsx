import { useQueryClient } from '@tanstack/react-query';
import {
  createFileRoute,
  Link,
  Outlet,
  redirect,
  useNavigate,
  useRouter,
} from '@tanstack/react-router';

import { sessionQueryOptions } from '../auth/session';
import { authClient } from '../lib/auth-client';
import { UnauthenticatedError } from '../lib/graphql';

/** Everything behind sign-in. */
export const Route = createFileRoute('/_app')({
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.query({
      ...sessionQueryOptions,
      staleTime: 'static',
    });
    if (session === null) throw redirect({ to: '/login' });
    return { user: session.user };
  },
  component: AppLayout,
  errorComponent: ({ error, reset }) => {
    const router = useRouter();
    if (error instanceof UnauthenticatedError) {
      void router.navigate({ to: '/login' });
      return null;
    }
    return (
      <main className="page">
        <p className="error">
          読み込みに失敗しました: {error instanceof Error ? error.message : String(error)}
        </p>
        <button type="button" onClick={reset}>
          再試行
        </button>
      </main>
    );
  },
});

function AppLayout() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const signOut = async () => {
    await authClient.signOut();
    queryClient.clear();
    await navigate({ to: '/login' });
  };

  return (
    <>
      <header className="header">
        <Link to="/" className="brand">
          会議室予約
        </Link>
        <nav className="nav">
          <Link to="/" activeOptions={{ exact: true }}>
            会議室
          </Link>
          <Link to="/my-reservations">自分の予約</Link>
        </nav>
        <span className="muted">{user.name}</span>
        <button type="button" className="secondary" onClick={signOut}>
          サインアウト
        </button>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </>
  );
}

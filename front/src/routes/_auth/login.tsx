import { useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';

import { authClient } from '../../lib/auth-client';
import { textField } from '../../lib/form';

export const Route = createFileRoute('/_auth/login')({
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const signIn = async (form: FormData) => {
    const { error } = await authClient.signIn.email({
      email: textField(form, 'email'),
      password: textField(form, 'password'),
    });
    if (error !== null) {
      setError(error.message ?? 'サインインできませんでした');
      return;
    }
    await queryClient.invalidateQueries();
    await navigate({ to: '/' });
  };

  return (
    <form className="card form" action={signIn}>
      <h2>サインイン</h2>
      <label>
        メールアドレス
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label>
        パスワード
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {error !== null && <p className="error">{error}</p>}
      <button type="submit">サインイン</button>
      <p className="muted">
        アカウントがない場合は <Link to="/signup">登録</Link>
      </p>
    </form>
  );
}

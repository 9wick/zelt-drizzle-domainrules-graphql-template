import { useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';

import { authClient } from '../../lib/auth-client';
import { textField } from '../../lib/form';

export const Route = createFileRoute('/_auth/signup')({
  component: SignupPage,
});

function SignupPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const signUp = async (form: FormData) => {
    const { error } = await authClient.signUp.email({
      name: textField(form, 'name'),
      email: textField(form, 'email'),
      password: textField(form, 'password'),
    });
    if (error !== null) {
      setError(error.message ?? '登録できませんでした');
      return;
    }
    await queryClient.invalidateQueries();
    await navigate({ to: '/' });
  };

  return (
    <form className="card form" action={signUp}>
      <h2>アカウント登録</h2>
      <label>
        名前
        <input name="name" autoComplete="name" required />
      </label>
      <label>
        メールアドレス
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label>
        パスワード (8文字以上)
        <input name="password" type="password" autoComplete="new-password" minLength={8} required />
      </label>
      {error !== null && <p className="error">{error}</p>}
      <button type="submit">登録する</button>
      <p className="muted">
        登録済みの場合は <Link to="/login">サインイン</Link>
      </p>
    </form>
  );
}

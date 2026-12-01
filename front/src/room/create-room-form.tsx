import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { textField } from '../lib/form';
import { execute } from '../lib/graphql';
import { CreateRoomMutation } from './room.graphql';

export function CreateRoomForm() {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const createRoom = useMutation({
    mutationFn: (input: { name: string; capacity: number }) => execute(CreateRoomMutation, input),
  });

  const submit = async (form: FormData) => {
    const { createRoom: result } = await createRoom.mutateAsync({
      name: textField(form, 'name'),
      capacity: Number(textField(form, 'capacity')),
    });
    switch (result.__typename) {
      case 'CreateRoomSuccess':
        setError(null);
        await queryClient.invalidateQueries({ queryKey: ['rooms'] });
        return;
      case 'CreateRoomFailure':
        setError(
          result.error.code === 'NOT_ADMIN'
            ? '会議室を登録できるのは管理者だけです。'
            : result.error.code,
        );
        return;
    }
  };

  return (
    <form className="card form" action={submit}>
      <h2>会議室を登録</h2>
      <label>
        名前
        <input name="name" maxLength={50} required />
      </label>
      <label>
        定員
        <input name="capacity" type="number" min={1} max={1000} defaultValue={4} required />
      </label>
      {error !== null && <p className="error">{error}</p>}
      <button type="submit" disabled={createRoom.isPending}>
        登録する
      </button>
    </form>
  );
}

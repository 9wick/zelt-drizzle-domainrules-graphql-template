import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import type { ReserveRoomMutationVariables } from '../generated/graphql/graphql';
import { localInputToIso } from '../lib/datetime';
import { textField } from '../lib/form';
import { execute } from '../lib/graphql';
import { reservationErrorMessages } from './reservation-errors';
import { ReserveRoomMutation } from './reservation.graphql';

export function ReserveForm({ roomId }: { readonly roomId: string }) {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);
  const reserve = useMutation({
    mutationFn: (input: ReserveRoomMutationVariables) => execute(ReserveRoomMutation, input),
  });

  const submit = async (form: FormData) => {
    const { reserveRoom: result } = await reserve.mutateAsync({
      roomId,
      title: textField(form, 'title'),
      attendees: Number(textField(form, 'attendees')),
      startAt: localInputToIso(textField(form, 'startAt')),
      endAt: localInputToIso(textField(form, 'endAt')),
    });
    switch (result.__typename) {
      case 'ReserveRoomSuccess':
        setMessage({ kind: 'ok', text: '予約しました。' });
        await queryClient.invalidateQueries({ queryKey: ['room', roomId] });
        await queryClient.invalidateQueries({ queryKey: ['my-reservations'] });
        return;
      case 'ReserveRoomFailure':
        setMessage({ kind: 'error', text: reservationErrorMessages[result.error] });
        return;
    }
  };

  return (
    <form className="card form" action={submit}>
      <h2>予約する</h2>
      <label>
        用件
        <input name="title" maxLength={100} required />
      </label>
      <div className="row">
        <label>
          開始
          <input name="startAt" type="datetime-local" step={900} required />
        </label>
        <label>
          終了
          <input name="endAt" type="datetime-local" step={900} required />
        </label>
        <label>
          参加人数
          <input name="attendees" type="number" min={1} defaultValue={2} required />
        </label>
      </div>
      {message !== null && (
        <p className={message.kind === 'error' ? 'error' : 'ok'}>{message.text}</p>
      )}
      <button type="submit" disabled={reserve.isPending}>
        予約する
      </button>
    </form>
  );
}

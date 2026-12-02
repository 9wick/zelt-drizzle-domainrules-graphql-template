import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';

import { formatPeriod } from '../../lib/datetime';
import { execute } from '../../lib/graphql';
import { reservationErrorMessage } from '../../reservation/reservation-errors';
import {
  CancelReservationMutation,
  MyReservationsQuery,
} from '../../reservation/reservation.graphql';

const myReservationsQueryOptions = queryOptions({
  queryKey: ['my-reservations'],
  queryFn: () => execute(MyReservationsQuery),
});

export const Route = createFileRoute('/_app/my-reservations')({
  loader: ({ context }) =>
    context.queryClient.query({ ...myReservationsQueryOptions, staleTime: 'static' }),
  component: MyReservationsPage,
});

function MyReservationsPage() {
  const { data } = useSuspenseQuery(myReservationsQueryOptions);
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const cancel = useMutation({
    mutationFn: (id: string) => execute(CancelReservationMutation, { id }),
  });

  const cancelReservation = async (id: string) => {
    const { cancelReservation: result } = await cancel.mutateAsync(id);
    switch (result.__typename) {
      case 'CancelReservationSuccess':
        setError(null);
        await queryClient.invalidateQueries();
        return;
      case 'CancelReservationFailure':
        setError(reservationErrorMessage(result.error));
        return;
    }
  };

  return (
    <section>
      <h1>自分の予約</h1>
      {error !== null && <p className="error">{error}</p>}
      {data.myReservations.length === 0 ? (
        <p className="muted">予約はありません。</p>
      ) : (
        <ul className="list">
          {data.myReservations.map((r) => (
            <li key={r.id} className="card row">
              <span className="title">{r.title}</span>
              <span>{formatPeriod(r.startAt, r.endAt)}</span>
              <Link to="/rooms/$roomId" params={{ roomId: r.room.id }}>
                {r.room.name}
              </Link>
              <button
                type="button"
                className="secondary"
                disabled={cancel.isPending}
                onClick={() => cancelReservation(r.id)}
              >
                キャンセル
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

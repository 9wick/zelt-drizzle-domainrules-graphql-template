import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, notFound } from '@tanstack/react-router';
import { useState } from 'react';

import { formatPeriod } from '../../../lib/datetime';
import { execute } from '../../../lib/graphql';
import { ReserveForm } from '../../../reservation/reserve-form';
import { RoomQuery } from '../../../room/room.graphql';

export const roomQueryOptions = (id: string) =>
  queryOptions({
    queryKey: ['room', id],
    queryFn: () => execute(RoomQuery, { id }),
  });

export const Route = createFileRoute('/_app/rooms/$roomId')({
  loader: async ({ context, params }) => {
    const data = await context.queryClient.ensureQueryData(roomQueryOptions(params.roomId));
    if (data.room === null) throw notFound();
  },
  component: RoomPage,
});

function RoomPage() {
  const { roomId } = Route.useParams();
  const { data } = useSuspenseQuery(roomQueryOptions(roomId));
  const [now] = useState(Date.now);
  if (data.room === null) return null;
  const room = data.room;
  const upcoming = room.reservations
    .filter((r) => !r.isCancelled && Date.parse(r.endAt) > now)
    .toSorted((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));

  return (
    <section>
      <h1>{room.name}</h1>
      <p className="muted">定員 {room.capacity} 名</p>
      <h2>予約状況</h2>
      {upcoming.length === 0 ? (
        <p className="muted">これからの予約はありません。</p>
      ) : (
        <ul className="list">
          {upcoming.map((r) => (
            <li key={r.id} className={r.isMine ? 'card row mine' : 'card row'}>
              <span className="title">{r.title}</span>
              <span>{formatPeriod(r.startAt, r.endAt)}</span>
              <span className="muted">
                {r.reservedByName} ・ {r.attendees} 名
              </span>
            </li>
          ))}
        </ul>
      )}
      <ReserveForm roomId={room.id} />
    </section>
  );
}

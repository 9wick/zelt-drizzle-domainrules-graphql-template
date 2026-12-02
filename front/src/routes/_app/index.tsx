import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';

import { execute } from '../../lib/graphql';
import { CreateRoomForm } from '../../room/create-room-form';
import { RoomsQuery } from '../../room/room.graphql';

export const roomsQueryOptions = queryOptions({
  queryKey: ['rooms'],
  queryFn: () => execute(RoomsQuery),
});

export const Route = createFileRoute('/_app/')({
  loader: ({ context }) => context.queryClient.query({ ...roomsQueryOptions, staleTime: 'static' }),
  component: RoomsPage,
});

function RoomsPage() {
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(roomsQueryOptions);

  return (
    <section>
      <h1>会議室</h1>
      {data.rooms.length === 0 ? (
        <p className="muted">まだ会議室がありません。</p>
      ) : (
        <ul className="list">
          {data.rooms.map((room) => (
            <li key={room.id} className="card row">
              <Link to="/rooms/$roomId" params={{ roomId: room.id }} className="title">
                {room.name}
              </Link>
              <span className="muted">定員 {room.capacity} 名</span>
            </li>
          ))}
        </ul>
      )}
      {user.role === 'admin' && <CreateRoomForm />}
    </section>
  );
}

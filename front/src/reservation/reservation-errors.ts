import type {
  CancelReservationFailureError,
  ReserveRoomFailureError,
} from '../generated/graphql/graphql';

/** Keyed by the generated error enums, so a new domain error fails type checking until handled. */
export const reservationErrorMessages: Record<
  ReserveRoomFailureError | CancelReservationFailureError,
  string
> = {
  ROOM_NOT_FOUND: '会議室が見つかりません。',
  RESERVATION_NOT_FOUND: '予約が見つかりません。',
  NOT_RESERVATION_OWNER: '予約した本人だけが変更できます。',
  RESERVATION_CANCELLED: 'この予約はキャンセル済みです。',
  INVALID_PERIOD: '終了時刻は開始時刻より後にしてください。',
  START_IN_PAST: '過去の時間帯は予約できません。',
  CAPACITY_EXCEEDED: '参加人数が会議室の定員を超えています。',
  RESERVATION_OVERLAP: 'その時間帯はすでに予約されています。',
};

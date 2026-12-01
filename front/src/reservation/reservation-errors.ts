import type {
  CancelReservationFailureErrorCode,
  ReserveRoomFailureErrorCode,
} from '../generated/graphql/graphql';

type ReservationError = {
  readonly code: ReserveRoomFailureErrorCode | CancelReservationFailureErrorCode;
  readonly capacity?: number | null;
  readonly attendees?: number | null;
};

/** Keyed by the generated error codes, so a new domain error fails type checking until handled. */
const messages: Record<ReservationError['code'], (error: ReservationError) => string> = {
  ROOM_NOT_FOUND: () => '会議室が見つかりません。',
  RESERVATION_NOT_FOUND: () => '予約が見つかりません。',
  NOT_RESERVATION_OWNER: () => '予約した本人だけが変更できます。',
  RESERVATION_CANCELLED: () => 'この予約はキャンセル済みです。',
  INVALID_PERIOD: () => '終了時刻は開始時刻より後にしてください。',
  START_IN_PAST: () => '過去の時間帯は予約できません。',
  CAPACITY_EXCEEDED: ({ capacity, attendees }) =>
    `参加人数 (${attendees ?? '?'} 名) が会議室の定員 (${capacity ?? '?'} 名) を超えています。`,
  RESERVATION_OVERLAP: () => 'その時間帯はすでに予約されています。',
};

export const reservationErrorMessage = (error: ReservationError): string =>
  messages[error.code](error);

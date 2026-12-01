import { graphql } from '../generated/graphql';

export const MyReservationsQuery = graphql(`
  query MyReservations {
    myReservations {
      id
      title
      startAt
      endAt
      attendees
      room {
        id
        name
      }
    }
  }
`);

export const ReserveRoomMutation = graphql(`
  mutation ReserveRoom(
    $roomId: String!
    $title: String!
    $attendees: Int!
    $startAt: String!
    $endAt: String!
  ) {
    reserveRoom(
      roomId: $roomId
      title: $title
      attendees: $attendees
      startAt: $startAt
      endAt: $endAt
    ) {
      __typename
      ... on ReserveRoomSuccess {
        value {
          id
        }
      }
      ... on ReserveRoomFailure {
        error {
          code
          capacity
          attendees
        }
      }
    }
  }
`);

export const CancelReservationMutation = graphql(`
  mutation CancelReservation($id: String!) {
    cancelReservation(id: $id) {
      __typename
      ... on CancelReservationSuccess {
        value {
          id
        }
      }
      ... on CancelReservationFailure {
        error {
          code
        }
      }
    }
  }
`);

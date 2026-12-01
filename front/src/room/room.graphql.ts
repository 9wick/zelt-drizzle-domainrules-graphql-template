import { graphql } from '../generated/graphql';

export const RoomsQuery = graphql(`
  query Rooms {
    rooms {
      id
      name
      capacity
    }
  }
`);

export const RoomQuery = graphql(`
  query Room($id: String!) {
    room(id: $id) {
      id
      name
      capacity
      reservations {
        id
        title
        startAt
        endAt
        attendees
        isCancelled
        isMine
        reservedByName
      }
    }
  }
`);

export const CreateRoomMutation = graphql(`
  mutation CreateRoom($name: String!, $capacity: Int!) {
    createRoom(name: $name, capacity: $capacity) {
      __typename
      ... on CreateRoomSuccess {
        value {
          id
        }
      }
      ... on CreateRoomFailure {
        error {
          code
        }
      }
    }
  }
`);

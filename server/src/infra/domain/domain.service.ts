import { Injectable, inject } from '@zeltjs/core';
import { bind, clock, type DomainEvent, provide } from 'domain-rules';

import { articleRules } from '../../domain/article/article.rules';
import { findArticle, newArticleId } from '../../domain/article/article.ports';
import { reservationRules } from '../../domain/reservation/reservation.rules';
import {
  findOverlappingReservations,
  findReservation,
  newReservationId,
} from '../../domain/reservation/reservation.ports';
import { roomRules } from '../../domain/room/room.rules';
import { findRoom, newRoomId } from '../../domain/room/room.ports';
import { ArticleRepository } from '../repository/article/article.repository';
import { ReservationRepository } from '../repository/reservation/reservation.repository';
import { RoomRepository } from '../repository/room/room.repository';

const bindDomain = (
  rooms: RoomRepository,
  reservations: ReservationRepository,
  articles: ArticleRepository,
) =>
  bind([roomRules, reservationRules, articleRules], {
    providers: [
      provide(findRoom, (id) => rooms.findById(id)),
      provide(newRoomId, () => rooms.newId()),
      provide(findReservation, (id) => reservations.findById(id)),
      provide(findOverlappingReservations, (roomId, startAt, endAt) =>
        reservations.findOverlapping(roomId, startAt, endAt),
      ),
      provide(newReservationId, () => reservations.newId()),
      provide(findArticle, (id) => articles.findById(id)),
      provide(newArticleId, () => articles.newId()),
      provide(clock, () => Date.now()),
    ],
  });

export type Domain = ReturnType<typeof bindDomain>;

/** Every event the domain can raise; adding an `emit` to any bound ruleset extends it. */
export type AppEvent = DomainEvent<Domain>;

/** Binds the domain rules to the repositories that implement their ports. */
@Injectable()
export class DomainService {
  readonly domain: Domain;

  constructor(
    rooms = inject(RoomRepository),
    reservations = inject(ReservationRepository),
    articles = inject(ArticleRepository),
  ) {
    this.domain = bindDomain(rooms, reservations, articles);
  }
}

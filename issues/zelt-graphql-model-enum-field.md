# Code-first: model のフィールドに文字列リテラルの union (enum) を置けない

- 対象: zeltjs/zelt `@zeltjs/graphql` 0.15.0-canary.0 (`@zeltjs/graphql-drizzle` と組み合わせて発生)
- 回避策: `Reservation.status` の代わりに `isCancelled: Boolean!` を公開 (`server/src/api/graphql/query/reservation.query.resolver.ts`)

## 再現

graphql-drizzle の model に `declare module` でフィールドを足し、`@ResolveField` で enum を返す。

```ts
declare module '../../../generated/drizzle-graphql' {
  interface Reservation {
    readonly status: 'CONFIRMED' | 'CANCELLED';
  }
}

@ResolveField()
status(reservation: Pick<Reservation, '$status'>): 'CONFIRMED' | 'CANCELLED' {
  return reservation.$status;
}
```

`ReservationQueryResolver.status: Reservation.status is not a scalar field; resolve model references with @Relation` で失敗する。

## 期待

root の戻り値や `@QueryData` と同じく、文字列リテラルの union は GraphQL の enum として扱われる。あわせて graphql-drizzle で、`pgEnum` の列や `$type<'A' | 'B'>()` の列を `graphqlHidden` なしで公開できると、状態を持つ model をそのまま出せる。

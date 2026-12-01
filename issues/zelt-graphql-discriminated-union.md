# Code-first: `code` などのリテラルで判別する union を出せない

- 対象: zeltjs/zelt `@zeltjs/graphql` 0.15.0-canary.0
- 回避策: エラーの union を1つのオブジェクト型に平らにしている (`server/src/api/graphql/command/command-result.ts` の `GraphqlError`)。`code` を enum に、各エラー固有のフィールドを nullable にする

## 背景

構造化エラーは `code` で判別する union として書くのが自然です。

```ts
type ReserveRoomError =
  | { readonly code: 'CAPACITY_EXCEEDED'; readonly capacity: number; readonly attendees: number }
  | { readonly code: 'RESERVATION_OVERLAP' }
  | { readonly code: 'START_IN_PAST' };
```

GraphQL では `union ReserveRoomError = CapacityExceeded | ReservationOverlap | StartInPast` として出し、クライアントが `__typename` で分岐できるのが理想です。

## 現状

次の2点のため、この形を出せません。

1. **named union の判定が構文に依存する。** union の型エイリアスが `A | B` という構文で書かれ、各メンバーも名前付きの型参照である場合だけ named union になる。usecase の戻り値から `Result.InferFailure<…>` で導出した union や、`Result.Failure<E>` の中の `E` は `GraphQL output union support is limited to nullable values and string enums` で失敗する。エラーの型を ruleset から導出する (手で列挙しない) 設計と両立しない。
2. **実行時のメンバー判別がフィールドの集合だけで行われる。** `attachUnionResolvers` は、値が持つフィールドがちょうど1つのメンバーに一致するかで型を決める。`{ code: 'RESERVATION_OVERLAP' }` と `{ code: 'START_IN_PAST' }` のように詳細のないエラーはフィールドの集合が同じなので、判別できない。

## 期待

- 共通のリテラルのプロパティ (`code`、`kind`、`type` など) を持つオブジェクトの union を、判別可能な union として扱う。メンバーの GraphQL 型名は、名前付き型ならその名前、無名ならリテラルの値から導出する (`CAPACITY_EXCEEDED` → `CapacityExceeded` など)。
- 実行時の `resolveType` は、判別に使ったプロパティの値でメンバーを決める。
- 計算で得た union 型 (条件型や `infer` の結果) でも、メンバーがオブジェクトであれば同じように扱う。

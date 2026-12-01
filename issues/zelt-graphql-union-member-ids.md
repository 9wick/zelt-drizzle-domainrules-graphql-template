# Code-first: union メンバーの中で `ID`・branded string・model 参照が使えない

- 対象: zeltjs/zelt `@zeltjs/graphql` 0.15.0-canary.0
- 回避策: command の成功値を `{ readonly id: string }` にし、エラーの詳細フィールドは `Unbranded` で brand を外している (`server/src/api/graphql/command/command-result.ts`)

## 再現

errors-as-data の mutation で、成功側に作成した model を返そうとする。

```ts
type CreateRoomSuccess = { readonly value: Pick<Room, 'id'> }; // Room は graphql-drizzle の生成 model
type CreateRoomFailure = { readonly error: 'NOT_ADMIN' | 'ROOM_NOT_FOUND' };
```

`Unsupported GraphQL unknown output type` で失敗する。`value: { readonly id: ID }` や `value: { readonly id: RoomId }` (valibot の brand) でも同じ。`value: { readonly id: string }` なら通る。

## 期待

- union メンバー (およびその中のオブジェクト) のフィールドで、root の戻り値と同じ型規則が効く。`ID<T>` は `ID!`、branded string は `String!` になる。
- model 参照 (`Pick<Model, 'id'>`) を置け、その先が model の resolver で解決される。

成功側で model を返せると、クライアントは mutation の応答だけで画面を更新でき、Apollo / urql の正規化キャッシュもそのまま効く。

# Code-first: 値が1つの文字列リテラルが enum にならず `String` になる

- 対象: zeltjs/zelt `@zeltjs/graphql` 0.15.0-canary.0
- 回避策: なし (`createRoom` の `error.code` が `String!` になっている)

## 再現

```ts
type CreateRoomFailure = { readonly error: { readonly code: 'NOT_ADMIN' } };
```

生成される SDL では `code: String!` になる。値が2つ以上 (`'NOT_ADMIN' | 'ROOM_NOT_FOUND'`) なら `enum CreateRoomFailureError` になる。

## 期待

値が1つの文字列リテラルも enum として生成する。エラーコードの union はルールを足すと増え、減らすと1つになる。数によって GraphQL の型の種類が変わると、クライアントの生成型 (`Record<CreateRoomFailureError, string>` のような網羅チェック) がその瞬間に壊れる。

# Code-first: `Promise<A | B>` を返す resolver で named union が生成されない

- 対象: zeltjs/zelt `@zeltjs/graphql` 0.15.0-canary.0
- 回避策: `patches/@zeltjs__graphql@0.15.0-canary.0.patch`

## 再現

```ts
type CreateRoomSuccess = { readonly value: { readonly id: string } };
type CreateRoomFailure = { readonly error: 'NOT_ADMIN' | 'ROOM_NOT_FOUND' };
type CreateRoomResult = CreateRoomSuccess | CreateRoomFailure;

@Resolver()
class RoomCommandResolver {
  @Mutation()
  async createRoom(): Promise<CreateRoomResult> {
    /* ... */
  }
}
```

`zelt build` が `GraphQL output union support is limited to nullable values and string enums` で失敗する。戻り値の型注釈を `CreateRoomResult` (Promise なし) にすると `union CreateRoomResult = CreateRoomSuccess | CreateRoomFailure` が生成される。

## 原因

`graphql-sdl-generator.lib.ts` の `getMethodTypeNames` は、`baseReturnType` を Promise を外した型として受け取る一方、型ノードには `methodNode.type` (`Promise<CreateRoomResult>` のまま) を渡している。`getUnionTypeNode` が `Promise<…>` の参照から union の構文を見つけられず、named union の判定 (`isNamedObjectUnion`) に入らない。

## 期待

`baseReturnType.kind !== 'promise'` のときは、型ノードも `getPromiseInnerTypeNode(methodNode.type)` で中身に揃え、TS の型も `unwrapPromiseType` で揃える。パッチはこの2点だけを変えている。mutation はほぼ非同期なので、errors-as-data の union を返す用途ではこの経路が既定になる。

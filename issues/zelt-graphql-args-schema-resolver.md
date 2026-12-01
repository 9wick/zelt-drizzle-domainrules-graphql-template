# CLI: args スキーマのモジュールを TypeScript として読み込めない

- 対象: zeltjs/zelt `@zeltjs/graphql` / `@zeltjs/cli` 0.15.0-canary.0
- 回避策: `server/zelt.config.ts` の `schemaResolver` (tsx の `tsImport`)、args を `*.args.ts` に分離

## 再現

resolver で `args(CreateRoomArgs)` を使い、`CreateRoomArgs` を別ファイルから拡張子なしで import する (Zelt の例と同じ書き方)。

```ts
// room.args.ts
import { RoomValueSchema } from '../../../domain/room/room.model';
export const CreateRoomArgs = v.pick(RoomValueSchema, ['name', 'capacity']);
```

`zelt build` が次のどちらかで失敗する。

- `ERR_MODULE_NOT_FOUND: Cannot find module '.../room.model'` (拡張子なしの import)
- `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX: TypeScript parameter property is not supported in strip-only mode` (スキーマを resolver と同じファイルに置き、コンストラクタで `private readonly x = inject(...)` を使ったとき)

## 原因

`analyze-gql-args.lib.ts` の `defaultSchemaResolver` が Node の素の `import()` でモジュールを読む。Node の型除去は strip-only で、拡張子なしの相対 import もパラメータプロパティも扱えない。`graphql-drizzle` のプラグインは `BuildContext.loadModule` を使うので、こちらは問題なく読めている。

## 期待

`graphqlPlugin` の既定の `schemaResolver` (と `scalarResolver`) が `BuildContext.loadModule` を使う。少なくとも、ドキュメントにある通常の書き方 (拡張子なし import、`inject()` のパラメータプロパティ) で `zelt build` が通る。

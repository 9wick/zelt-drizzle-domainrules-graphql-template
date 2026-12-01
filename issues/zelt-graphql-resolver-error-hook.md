# Resolver で投げた例外を記録・整形するフックがない

- 対象: zeltjs/zelt `@zeltjs/graphql` 0.15.0-canary.0
- 回避策: `Panic` のメッセージには種類だけを書き、詳細は `detail` に構造化して持たせる (`server/src/usecase/shared/command-error.ts`)。ただし GraphQL 経由では `detail` を記録する場所がない

## 現状

resolver が投げた例外は graphql-js が `errors` 配列に入れ、HTTP 200 で返る。HTTP の `errorHandlers` (`@ErrorHandler`) には届かない。そのため、

- 例外がサーバー側のどこにも記録されない。
- 例外の `message` がそのままクライアントに返る。`@zeltjs/graphql` の README にも「resolver のエラーに内部の詳細を含めない」とあるが、ライブラリ側で防ぐ手段がない。

## 期待

`graphql({ ... })` に、実行結果の `GraphQLError` を受け取るフックがある。たとえば `onError(error, context)` で記録し、`originalError` が `GraphQLError` でないものは `Internal server error` に置き換えられる。HTTP と同じく `@ErrorHandler` のクラスを登録できる形でもよい。

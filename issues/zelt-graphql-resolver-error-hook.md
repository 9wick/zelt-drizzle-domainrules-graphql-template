# Resolver で投げた例外が HTTP のエラーハンドラに届かない

- 対象: zeltjs/zelt `@zeltjs/graphql` 0.15.0-canary.0
- 回避策: `patches/` で `graphql({ rethrowResolverErrors: true })` を足し、`server/src/api/graphql/graphql.endpoint.ts` で有効にしている。受け手は `server/src/api/http/server-error.handler.ts`

## 現状

resolver が投げた例外は graphql-js が `errors` 配列に入れ、HTTP 200 で返る。HTTP の `errorHandlers` (`@ErrorHandler`) には届かない。そのため、

- 例外がサーバー側のどこにも記録されない。
- 例外の `message` がそのままクライアントに返る。たとえば Drizzle の `DrizzleQueryError` は、失敗した SQL とパラメータを message に含む。`@zeltjs/graphql` の README にも「resolver のエラーに内部の詳細を含めない」とあるが、ライブラリ側で防ぐ手段がない。
- HTTP と GraphQL で、例外を記録・分類する場所が二つに分かれる。

## 期待

resolver が投げた例外を HTTP の `errorHandlers` に渡すオプションがある。HTTP の層に番兵を一つ置けば、どの経路の例外も同じ場所で記録・分類でき、応答のステータス (500 / 503 など) も決められる。

```ts
graphql({
  path: '/',
  resolvers: [...],
  rethrowResolverErrors: true,
});
```

投げ直すのは、`originalError` が `GraphQLError` でも引数の検証エラー (`GraphqlArgsValidationError`) でもないものだけ。どちらもクライアントの要求に対する応答なので、今までどおり `errors` 配列で返す。

## パッチの内容

`handleGraphqlHttpRequest` の `execute` で、実行結果の `errors` のうち上の条件に当たる最初の `originalError` を throw する。`createHandler` は `execute` の例外を捕まえないので、そのままコントローラから HTTP の `errorHandlers` に届く。オプションは `GraphqlHttpFeature.createController` からハンドラへ渡す。型は `GraphqlOptions` に `rethrowResolverErrors?: boolean` を足す。

一部のフィールドだけが失敗した場合も、レスポンス全体がエラーになる。ここで投げ直すのは、業務コードが分岐しない失敗 (バグか、依存先の一時的な失敗) だけという前提に立っているためで、業務の失敗は resolver が値として返す。部分的な結果を返したい利用者のために、既定値は今までどおり false にしている。

# Upstream issues

このテンプレートを作る中で見つかった、依存ライブラリへの要望です。1ファイルが1つの issue に対応します。各ファイルには、どのリポジトリに出すか、再現手順、このリポジトリでの回避策の場所を書いています。upstream で直ったら、回避策と一緒にファイルを消してください。

| ファイル                                                                       | 対象                            | 回避策                                                               |
| ------------------------------------------------------------------------------ | ------------------------------- | -------------------------------------------------------------------- |
| [zelt-graphql-promise-named-union.md](zelt-graphql-promise-named-union.md)     | zeltjs/zelt (`@zeltjs/graphql`) | `patches/`                                                           |
| [zelt-graphql-args-schema-resolver.md](zelt-graphql-args-schema-resolver.md)   | zeltjs/zelt (`@zeltjs/graphql`) | `server/zelt.config.ts`、`*.args.ts`                                 |
| [zelt-graphql-union-member-ids.md](zelt-graphql-union-member-ids.md)           | zeltjs/zelt (`@zeltjs/graphql`) | command の成功値を `{ id: String! }` に、エラーの詳細は brand を外す |
| [zelt-graphql-discriminated-union.md](zelt-graphql-discriminated-union.md)     | zeltjs/zelt (`@zeltjs/graphql`) | エラーの union を1つの型に平らにする                                 |
| [zelt-graphql-model-enum-field.md](zelt-graphql-model-enum-field.md)           | zeltjs/zelt (`@zeltjs/graphql`) | `isCancelled: Boolean!`                                              |
| [zelt-graphql-single-literal-enum.md](zelt-graphql-single-literal-enum.md)     | zeltjs/zelt (`@zeltjs/graphql`) | なし                                                                 |
| [zelt-graphql-resolver-error-hook.md](zelt-graphql-resolver-error-hook.md)     | zeltjs/zelt (`@zeltjs/graphql`) | `patches/`                                                           |
| [domain-rules-failure-narrowing.md](domain-rules-failure-narrowing.md)         | 9wick/domain-rules              | なし                                                                 |
| [zelt-scheduler-unhandled-rejection.md](zelt-scheduler-unhandled-rejection.md) | zeltjs/zelt (`@zeltjs/core`)    | ジョブ本体を try/catch する                                          |

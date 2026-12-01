# zelt × drizzle × domain-rules × GraphQL template

ビジネスルールを [domain-rules](https://github.com/9wick/domain-rules) で書き、それ以外の層はほぼ定型で済ませる Web サービスのテンプレートです。題材は会議室予約で、ユーザー登録からサインイン、会議室の登録、予約、キャンセルまでが動きます。

新しいサービスを作るときに手で書くのは、主に `server/src/domain` と `front/src` です。usecase / infra / api はこのリポジトリの形をなぞれば済むように揃えています。

## 構成

| 役割     | 採用                                                                     |
| -------- | ------------------------------------------------------------------------ |
| サーバー | [Zelt](https://github.com/zeltjs/zelt) (`0.15.0-canary.0`)、Node.js      |
| ドメイン | domain-rules、[byethrow](https://github.com/praha-inc/byethrow)、valibot |
| DB       | PostgreSQL、Drizzle ORM                                                  |
| API      | GraphQL (Zelt code-first)、query は `@zeltjs/graphql-drizzle`            |
| 認証     | Better Auth (メールとパスワード、admin plugin)                           |
| フロント | React、TanStack Router、TanStack Query、GraphQL Code Generator           |
| ツール   | Vite+ (`vp check` は TS7 の tsrs で型検査)、pnpm workspace               |

```text
server/src
├── domain/          ビジネスルール。DB にも Zelt にも依存しない
│   ├── domain.kit.ts          actor の型を決める
│   └── <concept>/             <concept>.model.ts / .ports.ts / .rules.ts
├── usecase/         domain を呼び、Persistable を保存し、Result を返す (定型)
├── infra/
│   ├── db/                    Drizzle の schema と接続、マイグレーションの元
│   ├── repository/<concept>/  port の実装と保存 (domain <-> DB の変換だけ)
│   ├── domain/                bind: rules と repository を結ぶ
│   └── auth/                  Better Auth の生成と設定
├── api/
│   ├── auth/                  Better Auth と Zelt の auth context をつなぐ middleware
│   ├── graphql/query/         読み取り。生成された model resolver を継承する
│   └── graphql/command/       書き込み。usecase の Result をそのまま返す
└── app.ts / node.ts           アプリの定義と Node での起動
front/src
├── routes/          TanStack Router のファイルルート
├── <concept>/       GraphQL ドキュメントと画面部品
└── lib/             GraphQL 実行、Better Auth クライアント
```

## 動かす

Node.js 24 以上、pnpm、Docker が必要です。

```bash
pnpm install
pnpm db:up                                   # compose.yaml の PostgreSQL
cp server/.env.example server/.env           # BETTER_AUTH_SECRET を埋める
pnpm --filter @app/server db:migrate
pnpm codegen                                 # GraphQL スキーマと型、Drizzle の model を生成
pnpm --filter @app/server dev                # http://localhost:3000
pnpm --filter @app/front dev                 # http://localhost:5173 (/api と /graphql を server へ転送)
```

`ADMIN_EMAILS` に書いたアドレスで登録したユーザーが管理者になり、会議室を登録できます。

検証は `pnpm ready` で一通り行います。codegen、ビルド、`vp check` (フォーマット、lint、型)、テストの順です。サーバーのテストは testcontainers で PostgreSQL を起動し、本物のマイグレーションを流してから動きます。

## リクエストの流れ

### Command (書き込み)

```text
GraphQL mutation
  → api/graphql/command/*.args.ts    domain の valibot スキーマで引数を検証
  → *.command.resolver.ts            currentActor() と入力を usecase に渡す
  → usecase                          domain.x.create / update → repository.save
  → Result<{ id }, エラーコード>      そのまま GraphQL の union になる
```

mutation の戻り値は byethrow の `Result` の形をそのまま使います。

```graphql
union ReserveRoomResult = ReserveRoomSuccess | ReserveRoomFailure
type ReserveRoomSuccess {
  type: String!
  value: ReserveRoomSuccessValue!
} # value { id }
type ReserveRoomFailure {
  type: String!
  error: ReserveRoomFailureError!
} # enum
```

- エラーの型は ruleset と repository から導出します。usecase や resolver にエラーの一覧を書き直しません。ルールを足せば enum に値が増え、フロントの `Record<…FailureError, string>` が型エラーになって対応漏れがわかります。
- throw は panic です。復帰しないものだけを投げます。domain の `step: 'input'` 失敗も panic にしています。API は domain と同じスキーマで検証し、項目をまたぐ制約は rule に書くので、ここに届くのは境界とドメインがずれたときだけです。
- command は ID だけを返します。最新の状態は query で読み直します (フロントは TanStack Query の invalidate)。

### Query (読み取り)

`zelt build` が Drizzle の schema から model 型と resolver の土台 (`src/generated/drizzle-graphql.ts`) を生成します。手で書くのは root の `@Query` (どの行を返すか) と、計算フィールドだけです。Date や enum の列は `graphqlHidden` にして、`@ResolveField` で ISO 文字列や真偽値として公開します。

### 並行実行

`noOverlap` ルールは保存前に DB を読むので、同時に来た2件がどちらも通ることがあります。最後の守りは PostgreSQL の排他制約 (`drizzle/0001_reservation_no_overlap.sql`) です。repository は制約違反をルールと同じ `RESERVATION_OVERLAP` に変えて返します。`reservation.repository.test.ts` はルールを通過した2件を保存して、この経路を確かめています。

## 機能を足すとき

1. `domain/<concept>/` に model、port、rule、`modelRules` を書く。
2. `infra/db/schema/` にテーブルを足し、`pnpm --filter @app/server db:generate` でマイグレーションを作る。
3. `infra/repository/<concept>/` に port の実装と `save` を書き、`infra/domain/domain.service.ts` の `bind` に加える。
4. `usecase/<concept>/` に `Result.pipe(domain 呼び出し, andThrough(save), mapError(toCommandError), map(id))` を書く。
5. `api/graphql/command/` に args と resolver、`api/graphql/query/` に生成クラスを継承した resolver を書き、`graphql.endpoint.ts` に登録する。
6. `pnpm codegen` のあと、`front/src/<concept>/` に GraphQL ドキュメントと画面を書く。

## Zelt canary で回避している点

`0.15.0-canary.0` で見つかった制約と、その回避策の場所です。upstream で直れば外せます。

| 症状                                                                                        | 回避策                                            |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `Promise<A \| B>` を返す resolver で named union が認識されない                             | `patches/@zeltjs__graphql@0.15.0-canary.0.patch`  |
| CLI が args スキーマを Node の素の `import()` で読み、拡張子なしの TS import を解決できない | `server/zelt.config.ts` の `schemaResolver` (tsx) |
| args スキーマのモジュールは strip-only で読まれ、コンストラクタ引数プロパティを含められない | args を `*.args.ts` に分ける                      |
| union メンバーの中に branded string、`ID`、model 参照を置けない                             | command の成功値は `{ id: String! }`              |
| model のフィールドに文字列リテラルの union (enum) を置けない                                | `status` の代わりに `isCancelled: Boolean!`       |
| エラーが1種類しかない command は enum ではなく `String` になる                              | なし (`createRoom` の `error`)                    |
| GraphQL resolver の例外を記録するフックがない                                               | Panic のメッセージに値を含めない                  |

Vite+ の oxc は TC39 標準デコレータをまだ変換しないため、テストとバンドルは `unplugin-swc` を通しています (`server/vite.config.ts`)。

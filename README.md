# zelt × drizzle × domain-rules × GraphQL template

Web サービスを作るときの基準にするテンプレートです。題材は会議室予約で、ユーザー登録から予約・キャンセルまでが実際に動きます。ドメインイベントの例として、記事を公開すると管理者にメールが届く流れも入れています (サーバー側のみ)。

コードを読めば、どこに何を書くかはわかります。この README には、コードからは読み取りにくい「なぜこの形なのか」と「崩してはいけないこと」を書きます。

## コンセプト

**サービスごとに考えるのはビジネスルールと画面だけにする。**

サービスの違いのほとんどは、「何が許され、どんな状態になるべきか」というルールと、それを使う画面に現れます。そこで、ルールは [domain-rules](https://github.com/9wick/domain-rules) でモデルごとに一か所へ書きます。usecase・repository・API はルールを持たない定型の層にします。新しいサービスで頭を使う場所は `server/src/domain` と `front/src` に限られ、それ以外は既存の形をなぞれば済みます。

## 大切にすること

### ルールは domain にだけ書く

「キャンセル済みの予約は変更できない」「定員を超えて予約できない」といった判断は、すべて `domain/<concept>/<concept>.rules.ts` に書きます。usecase に `if` で条件を書き足したくなったら、それはルールが足りていない合図です。

ルールは操作ではなくモデルに付けます。予約の作成・変更・キャンセルは同じ ruleset を通り、どの API から呼んでも同じ不変条件が守られます。いつ適用するかは操作の種類ではなく、値の変化 (`when: changed('startAt')` など) で表します。

domain は DB にも Zelt にも依存しません。外の情報が要るときは port として宣言し、実装は infra で注入します。そのため domain のテストは `provide.value` で値を渡すだけで書け、mock は要りません。

### 同じ知識を二度書かない

一か所に書いたものから、ほかの場所を導出します。

| 元                               | 導出されるもの                                                                    |
| -------------------------------- | --------------------------------------------------------------------------------- |
| domain の valibot スキーマ       | GraphQL の引数の検証と型                                                          |
| ruleset と repository の失敗の型 | usecase の戻り値の型 → GraphQL のエラー enum → フロントのエラー表示の網羅チェック |
| resolver の TypeScript の型      | GraphQL スキーマ (Zelt code-first) → フロントの型 (GraphQL Code Generator)        |
| Drizzle の schema                | GraphQL の model と取得処理 (`@zeltjs/graphql-drizzle`)、マイグレーション         |
| Better Auth の設定               | 認証テーブルの schema (`auth generate`)                                           |

手で書き写すと、いつか片方だけが変わります。たとえば command ごとに「起こりうるエラー」を usecase で列挙すると、どのルールがいつ動くかという知識が ruleset の外に複製されます。このテンプレートではそれをしません (型の精度の課題は [issues/domain-rules-failure-narrowing.md](issues/domain-rules-failure-narrowing.md))。

### 失敗はデータで返し、throw は2種類だけにする

業務コードが分岐する失敗はすべて byethrow の `Result` で返し、GraphQL では `XxxSuccess | XxxFailure` の union としてそのまま渡します。エラーコードは GraphQL の enum になるので、クライアントは何が起こりうるかを型で知り、すべてに対応したかを型検査で確かめられます。

throw してよいのは、業務コードが分岐せず、境界でまとめて扱う失敗だけです。種類は2つに限ります (`server/src/shared/server-error.ts`)。

| 種類                   | 意味                                                             | 例                                                                     | クライアントへ |
| ---------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------- | -------------- |
| `Panic`                | バグ。プログラムが到達してはいけない状態で、再試行しても直らない | 境界の検証を通った入力を domain が拒否した、ルールのない制約に違反した | 500            |
| `TemporaryServerError` | プログラムは正しいが依存先が失敗した。時間をおけば直りうる       | DB の接続断、タイムアウト、デッドロック                                | 503            |

どちらも、失敗に最初に気づいた場所で `new` し、何が起きたかを構造化データで渡します。command の repository のように、どの操作で失敗したかがわかる場所では自分で投げます。query のように捕まえる場所のない経路は、何もしません。

すべての throw は HTTP のエラーハンドラ (`server/src/api/http/server-error.handler.ts`) が番兵として受けます。上の2種類はそのまま、それ以外の例外は DB のエラーコードで分類し、分類できないものはバグとして扱います。再試行で直らない失敗を、直るものとして報告しないためです。クライアントには再試行してよいかどうかだけを返し、詳細はログに出します。失敗を握りつぶして「動く」ようにすることはしません。

この分類は、DB が業務上の理由で例外を出さないことを前提にしています。DB の制約にはすべて対応するルールを置き、repository は制約違反をそのルールのエラーコードに変えて返します (「最後の正しさは DB が守る」)。対応するルールのない制約違反は、ルールの書き漏れなので `Panic` になります。

### エラーは構造化し、公開範囲は API 層で決める

エラーは文字列ではなく、`code` と詳細を持つデータです。詳細は、起きた場所で分かることをすべて持たせます。

```ts
Result.fail({ code: 'CAPACITY_EXCEEDED', capacity: 4, attendees: 5 });
Result.fail({ code: 'RESERVATION_OVERLAP', $conflictingReservationIds: [...] });
```

`$` で始まるフィールドは private です。他人の予約 ID や操作者の権限のように、調査には要るがクライアントに見せてはいけない情報を入れます (Zelt が GraphQL に出さないプロパティを `$` で表すのと同じ慣習です)。domain と usecase は private を含めたまま扱い、API 層の `toPublicError` が型ごと取り除きます。何を公開するかを決めるのは境界の責務で、domain は公開範囲を気にせず事実を書けます。

`code` は常に public です。区別そのものを隠したいとき (たとえば他人のリソースを「存在しない」と見せたいとき) は、公開する code を揃え、本当の理由を `$reason` のような private フィールドに入れます。どの区別を見せるかは認可のルールなので、失敗を作る domain で一度だけ書きます。

throw する2種類も同じく構造化します。`detail` に何が起きたかをデータで持ち、ログにはそれを出します。メッセージには種類だけを書きます。

### 境界で検証し、内側は信頼する

外から来た値は、API の入り口で domain と同じスキーマにより検証します。ISO 文字列から時刻への変換のような整形も境界で行い、domain のスキーマは値を変えません。

保存できるのは、すべてのルールを通過した証明 (`Persistable`) だけです。repository は `Persistable` 以外を受け取らないので、検証していない値を保存する道は型の上で存在しません。

### 最後の正しさは DB が守る

ルールは検証の時点の DB を読むので、同時に来たリクエストが両方とも通ることがあります。ルールの役目は、早くわかりやすい失敗を返すことです。正しさの最後の砦は DB の制約 (一意制約・排他制約) に置きます。repository は制約違反をルールと同じエラーコードに変えて返すので、呼び出し側の分岐は1つで済みます。

### 副作用はイベントとして記録し、保存のあとで配送する

「記事が公開されたら管理者に知らせる」のように、状態の変化をきっかけにした副作用は、usecase で直接メールを送らずにドメインイベントにします。

1. **いつ知らせるか** はルールなので domain に書きます。`emit` を ruleset に並べ、「下書きから公開になった」という値の変化を条件にします (`domain/article/article.rules.ts`)。イベントには ID だけを入れ、宛先や本文に要る値は配送する側で引きます。
2. **記録** は保存と同じトランザクションで outbox テーブルに書きます (`ArticleRepository.save`)。保存が失敗すればイベントも残らず、保存が成功すればイベントは必ず残ります。保存の前や途中でメールを送ると、取り消せない副作用が保存の失敗と食い違います。
3. **配送** は scheduler が outbox を読んで handler に渡します (`api/scheduler` → `usecase/event`)。行をロックしてから渡すので、複数のプロセスで動かしても同じイベントを同時に送りません。handler が失敗したイベントは未配送のまま残り、次の回に再送されます。

配送は「少なくとも1回」です。送ったあと配送済みの記録に失敗すると、同じイベントがもう一度届きます。handler は outbox の ID を冪等キーとして使います (メールでは Message-ID)。

イベントの型は `DomainEvent` で `bind` の結果から導出します (`AppEvent`)。`emit` を足すと型が広がり、`DomainEventDispatcher` の switch が handler の書き漏れを型検査で知らせます。

### 書き込みと読み取りを分ける (CQRS)

- **command** は domain を通して書き込み、対象の ID と結果だけを返します。
- **query** は domain を通らず、Drizzle の schema から生成された model を使って読みます。手で書くのは「どの行を返すか」と計算フィールドだけです。

書き込みのあと、画面は query で読み直します (TanStack Query の invalidate)。

### 認証は作らない

ユーザー登録・セッション・パスワードの扱いは Better Auth に任せ、自前では書きません。アプリが知るのは、middleware が Zelt の auth context に入れた「誰が操作しているか」だけで、それが domain の `actor` になります。認可 (誰が何をできるか) はビジネスルールなので domain に書きます。

### 各ライブラリの流儀に従う

ライブラリの設計に逆らう書き方をすると、テンプレートとして後から引き継ぐ人が迷います。

- **Zelt.** 役割と依存は宣言 (`@Injectable`、`inject()`、`@Config`) で表し、本文には仕事の手順だけを書く。環境差は Config に、テストの差し替えは `onTest` / `configureTestDefaults` に集める。ファイル名は `名前.役割.ts` にする。ambient な context は `await` をまたがない (`captureContext()` で受け渡す) ので、ALS のない環境でもそのまま動く。
- **domain-rules.** モデルごとに ruleset は1つ。ルールの失敗の意味付けはアプリが決め、値は文字列リテラルにする。保存は usecase が `Persistable` を repository に渡して行う。
- **Drizzle / Better Auth.** schema とマイグレーションはツールに生成させ、生成物は手で直さない。GraphQL に出さない設定も、生成ファイルの外から付ける。

### テストは契約を確かめる

- **domain**: ルールの組み合わせを、DB なしの sociable なテストで確かめる。
- **API**: 本物の PostgreSQL と Mailpit (testcontainers) と本物のマイグレーションに対し、サインアップしたセッションから GraphQL を呼ぶ e2e で確かめる。送ったメールは Mailpit の API で読んで確かめる。
- **repository**: DB の制約のように、e2e では再現しにくい経路だけを個別に確かめる。

mock は使いません。型やアーキテクチャで防げる誤りは、テストではなく型で防ぎます。

## 依存の向き

```text
api ──▶ usecase ──▶ domain
 │         │          ▲
 └────────▶ infra ────┘   (infra は domain の port を実装する)
```

domain はどこにも依存しません。infra の `domain.service.ts` が ruleset と repository を `bind` で結び、usecase はそれを呼ぶだけです。

## 動かす

Node.js 24 以上、pnpm、Docker が必要です。

```bash
pnpm install
pnpm db:up                                   # compose.yaml の PostgreSQL と Mailpit
cp server/.env.example server/.env           # BETTER_AUTH_SECRET を埋める
pnpm --filter @app/server db:migrate
pnpm codegen                                 # GraphQL スキーマと型、Drizzle の model を生成
pnpm --filter @app/server dev                # http://localhost:3000
pnpm --filter @app/front dev                 # http://localhost:5173 (/api と /graphql を server へ転送)
```

`ADMIN_EMAILS` に書いたアドレスで登録したユーザーが管理者になります。開発中にアプリが送ったメールは Mailpit (http://localhost:8025) で読めます。`pnpm ready` で、codegen・ビルド・`vp check` (フォーマット、lint、TS7 の型検査)・テストをまとめて実行します。

## 既知の制約

使っているライブラリの制約と、その回避策は [issues/](issues/README.md) に1件ずつまとめています。upstream で直ったら、回避策とファイルを一緒に消してください。

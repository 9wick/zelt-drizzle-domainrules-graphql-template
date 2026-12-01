# メソッドの失敗の型が、その呼び出しで動きうるルールに絞られない

- 対象: 9wick/domain-rules 0.2.1
- 回避策: なし。テンプレートは ruleset 全体の失敗を command のエラーとして公開している

## 現状

`create` / `update` の失敗の型は、`.save()` に並べたすべてのルールの失敗の和になる。たとえば予約のキャンセル (`update({ input: { id, status: 'CANCELLED' } })`) の失敗の型には、`when: or(changed('startAt'), changed('endAt'))` のため動くことがない `INVALID_PERIOD` や `START_IN_PAST` も含まれる。`create` の失敗にも、既存の予約があるときだけ動く `ownerOnly` (`NOT_RESERVATION_OWNER`) や `cancelledIsFinal` (`when: pre(isCancelled)`) が含まれる。

この型を GraphQL の enum としてクライアントに渡すと、起こりえないエラーまで処理を求めることになる。usecase で起こりうるエラーを列挙して絞る方法もあるが、どのルールがいつ動くかという知識を ruleset の外に二重に書くことになる。

## 期待

組み込みの `when` ビルダーが持つメタデータから、型の上でも適用の有無を絞る。

- `onCreate` / `pre(...)` / `(s) => s.pre !== null` 相当の条件は、`create` では動かない (または動く) ことが型でわかる。
- `changed('x')` / `given('x')` は、`update` の入力型に `x` がないとき動かないことが型でわかる。たとえば `update` の入力を `const` で受け取り、指定された項目から失敗の型を計算する。

カスタム関数の `when` は従来どおり「動きうる」とみなせばよい。

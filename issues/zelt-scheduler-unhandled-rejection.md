# scheduler のジョブが reject しても捕まえられない

- 対象: zeltjs/zelt `@zeltjs/core` 0.15.0-canary.0 (`scheduler()` / `@Scheduled` / `@Every` など)
- 回避策: `server/src/api/scheduler/outbox-relay.scheduler.ts` でジョブ本体を try/catch し、ログに出してから resolve する

## 現状

`createSchedulerRunner` はジョブを次のように呼ぶ。

```js
new Cron(expression, options, () => {
  Promise.resolve(method.call(instance));
});
```

返った Promise に `catch` が付いていないので、ジョブが reject すると unhandled rejection になる。Node.js の既定 (`--unhandled-rejections=throw`) ではプロセスが落ちる。`TaskService` の失敗は built-in logger に出るのに対し、scheduler だけ扱いが違う。

前の実行が終わる前に次の時刻が来ると、同じジョブが並行して動く点も、ドキュメントに書かれていない。

## 期待

- ジョブの reject を built-in logger にジョブ名つきで出す (`TaskService` と同じ扱い)。HTTP の `errorHandlers` のように、アプリが受け手を登録できるとなおよい。
- 前の実行が終わっていなければ次を飛ばすオプション (croner の `protect`) を `@Every` などに渡せる。あるいは並行して動くことをドキュメントに書く。

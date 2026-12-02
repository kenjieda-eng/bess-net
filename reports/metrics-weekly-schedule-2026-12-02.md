# 計測の取得その 3 — 毎週自動で取る（Windows のタスク スケジューラで週 1 回・水曜 9:30・読むだけの API）（2026-12-02）

リポの変更は `scripts/metrics/` の 3 本だけ（`fetch-search-metrics.ts` の直し・`weekly.ps1` と `register-weekly.ps1` の新規）。サイトのページ・microCMS・Vercel の設定・依存は変えていない。取った数字・`_累積`・ログはリポの外（OneDrive）。PC の予約（タスク スケジューラ）を 1 つ登録した。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\計測の取得便その3_毎週自動で取る_Windowsのタスクスケジューラで週1回_読むだけ_Claude_Code投入_2026-12-02起草_ユウ.md`（6,156 バイト・sha256 の先頭 16 桁 `8c3690a508eec5d7`＝`_QUEUE.md` と一致） |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 153 行（GO: ユウ 12/02 18:46・EDAさん 18:45「両方OK」＝PC の予約の登録を含めて OK） |
| 開始 | 2026-12-02 18:48 JST・HEAD `f2c7743` |
| 停止条件 | rm 系 0・push --force 0・.env の内容の表示 0（読み込みのみ）・鍵の中身の表示 0・Google／Bing 側の設定の変更 0 |

## (1) 差分の要約

**`scripts/metrics/fetch-search-metrics.ts`**（オプションの無いときの動きは変えていない）
- **`--last-week`**: `--from`／`--to` の代わり（両方の指定は終了コード 1 で止める）。今日（JST）の 3 日前から遡って最初の日曜日を週の終わりにし、その週の月曜〜日曜の 7 日を期間にする。12/2（水）→ 11/23〜11/29、12/9（水）→ 11/30〜12/6。予定の時刻に動けず木〜火曜に動いても同じ週を取る（例: 12/8（火）→ 11/23〜11/29）。`--compare` で前の週（11/16〜11/22）も取る（今までの `--compare` のまま）。
- **`--accumulate`**: 取り終えたら `<METRICS_OUT_DIR>\_累積\` に 3 つを書く。
  - `週次の一覧.csv`（1 週 1 行・キーは from・from の順）: from・to・GSC のクリック・表示回数・CTR・平均掲載順位・GA4 のセッション・ユーザー・表示回数・`/projects`（「?」なし）の表示回数・Bing のページの クリック・表示回数・行数・Bing の検索語の クリック・表示回数・行数・`--query-contains` の語ごとの GSC のクリック・表示回数・取れなかったもの・fetchedAt。`--compare` のときは前の週の行も書く（毎週、前の週の行が新しい数で置き換わる＝GSC の数が固まった後の値になる）。
  - `bing-page.csv`・`bing-query.csv`: API が返した全部の行を（ページ or 検索語, 週の日付）で 1 行にして貯める。列 page（query）・date・clicks・impressions・avgClickPosition・avgImpressionPosition・fetchedAt。
  - 書いた行数（足した／置き換えた・全行数・Bing の週の数）を、いまの期間の `summary.json` の `accumulate` に書く。書けなかったら `summary.json` の errors に足して終了コード 2。
  - 便に無い決まりを 2 つ置いた（(5) の 1・2）。
- **`scripts/metrics/weekly.ps1`**（新規）: リポのフォルダで `.env.local` の `KEY=VALUE` の行だけをその実行の環境変数として読み込み（値は出さない・前後の引用符は外す・`export ` の頭は外す）、`npx tsx scripts/metrics/fetch-search-metrics.ts --last-week --compare --query-contains=変電所 --accumulate` を動かして、画面の出力を `<METRICS_OUT_DIR>\_log\<取得日 JST>.log` に足していく（開始・終了の時刻と終了コードの行つき）。窓・確かめの問いは出さない。ファイルは UTF-8（BOM つき）＝Windows PowerShell 5.1 が日本語を読み違えないため。
- **`scripts/metrics/register-weekly.ps1`**（新規）: (2) の予約を登録する。登録の前に中身を画面に出す。`-ShowOnly` は出すだけ。同じ名前の予約があれば `-Replace` のときだけ置き換える。UTF-8（BOM つき）。
- `npm run type-check` ok。`npm run build` は `BUILD EXIT 0`（〜19:03・prebuild の verify は全部 ok。このスクリプトは prebuild から呼ばれない。ローカルの `WARN getAllNews` の重複・欠落は手元の fetch のキャッシュの新旧の混在で、本番とは関係しない）。

## (2) 予約の中身と止め方

登録: 2026-12-02 18:56 JST（`powershell.exe -NoProfile -File scripts\metrics\register-weekly.ps1`。Claude Code の許可の判定で止められることは無かった）。登録の前に `-ShowOnly` で中身を出し、登録のときも同じ中身を出してから登録した。

| 項目 | 値（`Get-ScheduledTask` で読み戻した値） |
|---|---|
| 名前 | `\bess-net 計測 週次`（状態 Ready） |
| いつ | 毎週 水曜 9:30（DaysOfWeek 8＝水曜・WeeksInterval 1）。始まりの日時 2026-12-09 09:30 +09:00 |
| だれで | `KENLENO1\kenji`・LogonType **Interactive**（ログオン中だけ・パスワードを保存しない）・RunLevel Limited（通常の権限） |
| 動かすもの | `C:\WINDOWS\System32\WindowsPowerShell\v1.0\powershell.exe -NoProfile -NonInteractive -WindowStyle Hidden -File "C:\Users\kenji\Documents\GitHub\bess-net\scripts\metrics\weekly.ps1"`（作業フォルダはリポ） |
| 条件 | StartWhenAvailable True（動けなかったら次に使えるときに 1 回）・DisallowStartIfOnBatteries False（電池でも動く）・StopIfGoingOnBatteries False・ExecutionTimeLimit PT30M（30 分で打ち切り）・MultipleInstances IgnoreNew（動いている間は重ねない） |
| **次の予定** | **2026-12-09（水）09:30** |

- 止める（予約を残したまま動かさない）: `Disable-ScheduledTask -TaskName 'bess-net 計測 週次'`／消す: `Unregister-ScheduledTask -TaskName 'bess-net 計測 週次' -Confirm:$false`（どちらも実行していない）。
- 実行ポリシー: このユーザーは RemoteSigned（自分の PC で作ったスクリプトは動く）なので、予約のコマンドに `-ExecutionPolicy` は付けていない。

## (3) 試しの実行

| | 時刻（JST） | 終了 | `_累積` に書いた行 |
|---|---|---|---|
| 1. `weekly.ps1` を手で | 18:55:51〜18:56:22 | 0 | 週次の一覧 足した 2・置き換え 0（全 2 行）／bing-page 足した 400（全 400・4 週）／bing-query 足した 400（全 400・4 週） |
| 2. 予約を `Start-ScheduledTask` で 1 回 | 18:56:54〜18:57:18（LastTaskResult 0） | 0 | 週次の一覧 **足した 0・置き換え 2（全 2 行＝増えない）**／bing-page 足した 0・置き換え 400（全 400）／bing-query 足した 13・置き換え 387（全 413＝(5) の 3） |

- 期間: 2 回とも `[last-week] 今日 2026-12-02（JST）→ 期間 2026-11-23〜2026-11-29`、前の週 11/16〜11/22。取れなかったもの 0（GSC・GA4・Bing とも ok）。
- 出力: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\02_計画・運営\計測_自動取得\` の `2026-12-02\2026-11-23_2026-11-29\`・`2026-12-02\prev_2026-11-16_2026-11-22\`（各 18 ファイル・2 回目で上書き）、`_累積\`（3 ファイル）、`_log\2026-12-02.log`（2 回分・日本語も崩れずに入っている）。

**週次の一覧.csv**（2 回目の後の 2 行）:

| 週 | GSC クリック・表示回数・CTR・平均掲載順位 | GA4 セッション・ユーザー・表示回数・`/projects`（?なし） | Bing ページ クリック・表示回数（行） | Bing 検索語 クリック・表示回数（行） | GSC「変電所」クリック・表示回数 |
|---|---|---|---|---|---|
| **11/23〜11/29** | **881・42,725・2.06%・8.54** | **4,969・4,312・8,176・345** | 303・5,799（100） | 81・1,194（100） | **33・1,519** |
| 11/16〜11/22 | 759・37,279・2.04%・8.49 | 3,263・2,485・6,815・492 | 340・7,263（100） | 84・1,482（100） | 20・1,325 |

- この 2 回の前に、出力先を scratchpad に替えて同じコマンドを 2 回流し、置き換え（2 回目 週次の一覧 足した 0・置き換え 2）と引数の誤り（`--last-week` と `--from` の併用・期間の指定なし → どちらも終了コード 1）を確かめた。

## (4) 鍵が出ていないことの確かめ

- 値を出さずに照らした（scratchpad の `secret_scan.py`・`.env.local` を読み込んで、Bing の API キー・サービスアカウントのメール・private_key_id・private_key の本文の 25 か所の断片を数える）: 本番の出力（`_累積`・`_log`・`2026-12-02`）と scratchpad の試しの出力・ログの **84 ファイル**、リポの 3 本、この報告に **0 回**。
- `weekly.ps1` のログに出すのは `.env.local` から読み込んだ行の数（29）だけ。予約の登録にパスワードは入れていない（Interactive）。

## (5) 申告・気づき

- 停止条件の操作 0。一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\met1202\`: 試しの出力 `out\`・`run1.log`・`run2.log`・`weekly_after_run1.csv`・`secret_scan.py`・`build.log`）にだけ作った。消していない。
- 着手の前に `.env.local` の変数の名前だけを数えようとした grep は、Claude Code の許可の判定で止められた（値は読んでいない）。そのまま読まずに進めた。
- 便に無い決まり（判断して置いたもの）:
  1. 週次の一覧は、取れなかった取り先（GSC・GA4・Bing のどれか）の列を空で上書きせず、前の行の値を残す（`取れなかったもの` の列にその取り先を書き、summary の `accumulate.weekly.kept_previous_values` にも出す）。前の週の行は毎週置き換わるので、1 回の失敗で値が消えないようにした。
  2. 週次の一覧に書くのは、月曜〜日曜の 7 日の期間だけ（`--from`／`--to` で 28 日などを指定して `--accumulate` を付けても、その行は書かずに summary に理由を書く。Bing の 2 つのファイルは書く）。
  3. 予約の始まりの日時は「次の水曜 9:30」（12/9）。過ぎた時刻（今日 12/2 9:30）を始まりにすると、StartWhenAvailable で登録の直後に動くことがあるため。MultipleInstances IgnoreNew も足した。
- 気づき（どれも直していない・数の読み方の注意）:
  1. **Bing の検索語は、上位 100 行の境目の行が呼ぶたびに入れ替わる**。境目はクリック 0・表示回数 1〜2 の同点で、続けて呼ぶと 13〜21 行が入れ替わった。`bing-query.csv` は（検索語, 週）で貯めるので、1 週の行数が 100 を超える（いまは 4 週で 413 行）。週の合計は `週次の一覧.csv` の Bing の列（1 回の応答の 100 行の計）を見る。`bing-query.csv` を週で足すと少し大きくなる。ページ（`bing-page.csv`）は 2 回とも同じ 400 行だった。
  2. Bing の週の日付は金曜（11-06・11-13・11-20・11-27）。月曜〜日曜の週には金曜が 1 つだけ入るので、その行を週に入れている。その行が金曜の前の 7 日か後の 7 日かは、ドキュメントに書かれていない（11/29 の報告と同じ）。今回は検索語・ページとも 4 週を返した（11/29 はページが 3 週）。
  3. 水曜 9:30 に `週次の一覧.csv` などを Excel で開いたままだと書けない（その回は errors・終了コード 2。期間ごとのフォルダの出力は書ける）。次の回に前の週の行として置き換わるので、1 回なら取り戻せる。
  4. PC が 1 週より長く使えなかったときは、動けなかった回のうち 1 回だけ動く（StartWhenAvailable）。抜けた週の GSC・GA4 は `--from`／`--to` で後から取れるが、Bing は直近 3〜4 週しか返さない。
  5. ログオン中の予約で `powershell.exe -WindowStyle Hidden` を動かすと、始まりに窓が一瞬出ることがある（Windows の動き・画面では確かめていない）。中身の出力・確かめの問いは出さない。
- Vercel: スクリプトだけの変更（ページは変わらない）。デプロイの状態は GitHub の commit の状態で待ち、本番は見に行っていない（12/1 の 403 の件）。IndexNow は送っていない（変わったページが無い）。

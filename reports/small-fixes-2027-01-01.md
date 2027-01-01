# 小さな直し便 1/1 — 更新の予定表・FlexGen の出典・低圧の時制・幅 390 の折り返し（2027-01-01・CC・`_QUEUE.md` 244 行）

**コードのみ・9 ファイル**。microCMS への書込 0（GET も 0）。訂正履歴は 732 件のまま。IndexNow は 5 URL（`/ops/freshness` は送っていない）。

## ■0 申告と commit・Vercel

- 読んだ便ファイル: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\小さな直し便_更新の予定表とFlexGenの出典と低圧の時制と幅390の折り返し_コードのみ_Claude_Code投入_2027-01-01起草_ユウ.md`
  - 7,961 バイト・最終更新 2027-01-01 12:05・sha256 の先頭 16 桁 `45af86c4ab8be4a4`（`_QUEUE.md` と一致）。
- 差分: 同じフォルダの `小さな直し便_差分_2027-01-01_ユウ.patch`・26,311 バイト・sha256 の先頭 16 桁 **`2cc169929e5c2397`**（便の値と一致）。
- GO: `_QUEUE.md` 244 行（READY: 1/1 12:07 → GO: 1/1 14:49・EDAさん 1/1 14:48「はい、Goしてください」）。ほかの GO の行 0＝同時に走らせた便なし。
- 実行開始: **2027-01-01 14:55:09 JST**・main の HEAD **`d8702d2`**（= origin/main）。
- `git apply --check` は通った → 当てた（**9 ファイル・+119／−58**・便の 1 の表のとおり）。差分の中身は手で変えていない。
- **commit `533e037`**（9 ファイルを名前で指定して add。`src/data/substations/*.json`・`alias-expansion-report.json` は入れていない）→ push 15:03:31 → **Vercel `5XVsmN` pending 15:03:32 → success 15:10:58**。本番の `/build-info.json` の builtAt は **2027-01-01T15:06:44+09:00**。

## ■1 検査と build

- `npx tsx scripts/verify-corrections.ts --strict`: **`記録 732 件（訂正 605・表示の停止 126・表示の再開 1）`**・`ok 日付・種類・一次・社内の語・表示の状態・報告の実在`。
- `npx tsx scripts/verify-source-names.ts --no-cms`: 台帳 671 件・**`ok 台帳に無い資料名: 0 種`**。
- `npm run build`（`.env.local` は値を表示せずシェルに読み込み・ダミーの GA の ID）: **14:55:43〜15:01:03・BUILD EXIT 0**。ログに warn・error の行 0（`fail` に当たったのは `[eic-data] Done: 725 succeeded, 0 failed` の 1 行だけ）。対象の 6 ルートは全部 `○`（静的）のまま。
- `npm run type-check`: **EXIT 0**（手元に生成物がそろっているので誤り 0。ユウの 28 件は手元に無い生成物の分）。
- FlexGen の新しい URL を素の curl で 1 回（14:55:50）: **HTTP 200**・44,168 バイト・転送 0・`<title>` は「FlexGen Expands Global Battery Energy Storage Leadership with Court Approval of Powin Assets Acquisition | FlexGen」・canonical は新しい URL と同じ・本文に「August 6, 2025」在り。

## ■2 ローカルの見た目（`next start`・内蔵ブラウザ・幅 390／1280）

数は build の出力の HTML（`<!-- -->`・script・style を外した見える文）と、ブラウザの実測（`scrollWidth`・`getClientRects`）。「修正なし」は、ブラウザの中でその style だけを一時的に外して測った値（測ったあと元に戻した）。

| ページ | 確かめたこと | 結果 |
|---|---|---|
| `/ops/freshness` | 予定の表の行 | **27 行**（見出しの「（27 件）」も 27）・robots `noindex, nofollow` |
| | 在る語 | 「週 3 回（月・水・金）」1・「毎月（15 日）」1・「毎日（自動）」2（JEPX・ダッシュボード） |
| | 無い語 | 「13 SOP」**0**・「scheduled task 6 本」**0** |
| | 次回の予定日（1/1 15:01 の時点） | 毎日 1/2・月水金 1/4・毎週（月曜）1/4・毎週（金曜）1/8・毎週 1/4・毎月 1 日 2/1・15 日 1/15・四半期 4/1・半期 6/30・年 1 回 3/31・随時 6 行＝起草メモの日付と同じ |
| `/reports/2026` 幅 390 | ページの幅 | **`scrollWidth` 390＝画面の幅**（修正なしでは 863＝1/1 の半期更新便で報告した値）。画面の右へはみ出す要素（横に動く枠の中を除く）0 |
| `/reports/2026` 幅 1280 | 前と同じか | 本文の 79 ブロックで高さが変わったもの **0**・ページの高さ 9,422（修正なしも 9,422）＝前と同じ |
| `/global` 幅 390 | 「詳細を見る →」 | 5 本とも **1 行**（修正なしは 6 行・高さ 157px） |
| | ページの幅 | **`scrollWidth` 390**＝ページ全体ははみ出さない。表は 381px になり、外枠（342px・`overflow-x: auto`）の中で横に動く（修正なしの表は 342px） |
| `/global` 幅 1280 | 前と同じか | 表の幅 1,201 は同じ。**ただし「詳細を見る →」は修正なしでも 2 行に折れていて、修正後は 1 行**。表の高さ 503 → 498px（−5）。ほかの見た目は同じ |
| `/global/us` | 出典の FlexGen | 新しい URL のリンク 2 本（出典の一覧と、ページ末の訂正の枠の 20270101-02）・古い URL（`/resources/blog/flexgen-`）**0** |
| `/lv/revenue-model`・`/lv/regulation-subsidy` | 時制 | 「引き下げられました」各 **1**・「引き下げられます」各 **0** |
| `/corrections` | 件数・20270101-02 | 記録 **732**・`20270101-02` の根拠のリンクは新しい URL 1・古い URL 0 |

- **#5 は効いた**（幅 390 のはみ出しは解消）。**#6 でページ全体がはみ出すことはない**（表は外枠の中で動く＝便の 2 で可とされた形）。
- 申告（#6）: 幅 390 で表を動かす前の位置では、「詳細を見る →」の右端（「→」）が外枠の右から約 26px 出ていて、表を横に動かすと見える。
- 申告（#6）: 便の 3 の「幅 1280 は前と同じ」については、上の表のとおり 1280 でもリンクが 2 行 → 1 行になり、表が 5px 低くなった（直したい形の側の変化）。

## ■3 本番（素の URL・1 回ずつ・5 秒おき・15:12:00〜15:12:37）

| ページ | HTTP | x-vercel-cache | age | 結果 |
|---|---|---|---|---|
| `/global/us` | 200 | PRERENDER | 0 | 新しい URL 在り（出典の一覧と訂正の枠の 2 本）・古い URL **0** |
| `/lv/revenue-model` | 200 | PRERENDER | 0 | 「引き下げられました」1・「引き下げられます」0 |
| `/lv/regulation-subsidy` | 200 | PRERENDER | 0 | 「引き下げられました」1・「引き下げられます」0 |
| `/reports/2026` | 200 | PRERENDER | 0 | 本文の外枠に `overflow-wrap:anywhere` 在り |
| `/global` | 200 | PRERENDER | 0 | 表の「詳細を見る →」5 本とも `white-space:nowrap` |
| `/ops/freshness` | 200 | PRERENDER | 0 | 「週 3 回（月・水・金）」1・予定の表 27 行・robots `noindex, nofollow`（noindex のまま）・「13 SOP」0。表の中身（次回の予定日を含む）はローカルと全行同じ |
| `/corrections` | 200 | PRERENDER | 0 | 記録 **732**・`20270101-02` の根拠は新しい URL |

## ■4 IndexNow

- `npx tsx scripts/indexnow-submit.ts --urls reports/small-fixes-2027-01-01.indexnow-urls.txt`（dry run）→ 5 件・本番の鍵のファイル HTTP 200・中身一致 → `--apply --log=reports/small-fixes-2027-01-01.indexnow.json`（15:12:59）: **5 URL・HTTP 200（受理）**。鍵 `605d…`（ログのファイルに鍵は入っていない）。
- 送った URL: `/global`・`/global/us`・`/reports/2026`・`/lv/revenue-model`・`/lv/regulation-subsidy`。`/ops/freshness` は送っていない。

## ■5 申告

- 削除はしていない。一時物はリポジトリの外（scratchpad の `sf0101\`: 開始の記録・検査の出力・`build.log`・`type-check.log`・FlexGen の取得物・`check_site.py`・`local\`・`prod1\`・`wait1.log`・commit の文）に作り、残してある。
- 気づいたこと（直していない・以前から）: `src/lib/sop-schedule.ts` の次回の予定日の計算は、サーバーの時計の日付（Vercel では UTC）で出し、表示は東京の時刻。このため 0〜9 時（JST）に作り直されたページでは、次回が 1 日早く出ることがある（例: 毎日の行が「きょう」になる）。この形は書き直し前の計算と同じ。ページは revalidate 3600 で、運用者向け・noindex。
- 本番の確かめ（builtAt 15:06:44 の 40 分後）はユウがする。CC は待っていない。

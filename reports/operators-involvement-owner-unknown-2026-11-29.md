# 事業者ページの「関与する案件（保有以外）」の書き分け — 持ち主の欄が空の案件に「保有していません」と言い切らない（2026-11-29）

コードのみ（2 ファイル・19 行増・4 行減）。microCMS・訂正履歴・301・除外 0。関与の判定（どの案件がどの事業者に何の役割で出るか）は変えていない。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\事業者ページの関与の欄の書き分け便_持ち主の欄が空の案件に保有していませんと言い切らない_コードのみ_Claude_Code投入_2026-11-29起草_ユウ.md`（4,359 バイト・sha256 の先頭 16 桁 `fa8e11b4f35ed0e8`＝`_QUEUE.md` と一致） |
| 開始 | 2026-11-29 18:20 JST・HEAD `78c9ca1` |
| `_QUEUE.md` | 147 行（145 行の気づき・EDAさん 11/29 18:17「OK」＝3 案目・GO: ユウ 11/29 18:2x） |
| commit | `ee9c568`（2 ファイル・push 18:26:48）・報告は別の commit |
| 停止条件 | rm 系 0・push --force 0・.env 表示 0（build のための読み込みのみ）・microCMS 書込 0 |

## (1) 変更の差分の要約

- `scripts/precompute-operators-detail.ts`: 関与の行の型 `InvolvedProjectRef` に **`ownerUnknown: boolean`** を足し、値を `fieldText(p.operator) === ''` にした（`src/lib/project-involvement.ts` の `fieldText` をそのまま使う＝11/22 の裁定の「事業者の欄が空」と同じ判定。`null`・文字列の `"null"` も空）。判定・並び順・上限 10 件は変えていない。
- `src/app/operators/[slug]/page.tsx`「◯◯が関与する案件（保有以外）」の節:
  - 型に `ownerUnknown?: boolean`。
  - 説明の文: 載る行に `ownerUnknown` が 1 つも無いときは**今の文のまま**。1 つでもあるときは便の文「◯◯は、各行の役割でこれらの案件に関わっています。「持ち主は未記載」の印がある案件は、発表などの一次資料に持ち主（保有者）の記載が無く、当サイトでは持ち主を載せていない案件です。それ以外の案件は、◯◯の保有ではありません。」。
  - `ownerUnknown` の行には、役割の札の後ろに灰色の札「持ち主は未記載」（役割の札と同じ形・`color:#4b5563; background:#f3f4f6; border:1px solid #d1d5db`・クラス名 `op-involve-owner-unknown`）。
- type-check ok。build（`BUILD EXIT 0`・18:23〜18:25）の prebuild の verify は全部 ok。`verify:operators` PASS（判定の回帰の試験はそのまま通る）・`verify:no-301-links` All checks passed・`verify:linkify` 15 ページとも clean。
- build したものをローカル（`next start`・内蔵ブラウザ・localhost）で見た: 日本蓄電池（1280px）で新しい文と札、TMEIC（札の行 0）は今の文のまま、パワーエックス（390px）で札の行 3・無い行 7 が混ざっても横はみ出しなし（文書の幅 390）。確かめた後、表示の幅を戻しローカルのサーバーは止めた。

## (2) `ownerUnknown` の行の一覧（build の出力 `operators-detail-index.json` から数えた）

関与の行（表示の上限 10 件の後）127 行のうち **7 行・4 社**:

| 事業者（ページ） | 案件（slug） | 役割 |
|---|---|---|
| 日本蓄電池（`nipponchikuden`） | NC御前崎市池新田蓄電所（`nc-omaezaki-ikeshinden-bess`） | 運用・最適化 |
| デジタルグリッド（`agg-01187063`） | NC御前崎市池新田蓄電所（`nc-omaezaki-ikeshinden-bess`） | 運用・最適化 |
| パワーエックス（`agg-01159056`） | 岐阜県下呂市の系統用蓄電所（au・JPN）（`au-jpn-gero-bess`） | 機器供給 |
| パワーエックス | 愛知県瀬戸市の系統用蓄電所（au・JPN）（`au-jpn-seto-bess`） | 機器供給 |
| パワーエックス | 岐阜県高山市の系統用蓄電所（au・JPN）（`au-jpn-takayama-bess`） | 機器供給 |
| オリックス（`agg-01006942`） | `mufg-trust-yonezawa-bess` | 出資 |
| オリックス | `mufg-trust-yufu-bess` | 出資 |

- 便の見込み（日本蓄電池とデジタルグリッドの池新田）は 2 社とも入る。ほかにパワーエックス（11/26 の au×JPN の 3 件）とオリックス（2 件）。

## (3) 関与の行の前後の比べ

- 変更の前（`78c9ca1` の build の出力・18:20 に写した）と後（`ee9c568` の build の出力）の `operators-detail-index.json` を 577 社で比べた: **関与の行（事業者・案件 slug・役割）の違い 0**。関与のほかの欄（事業者の本体・保有・ニュース・解説など）の違いも 0。後の 127 行すべてに `ownerUnknown` が入っている。

## (4) 本番の確認

Vercel: `ee9c568` success 2026-11-29 18:33:26 JST（push 18:26:48）。素の URL を curl（ブラウザの UA なし・キャッシュ回避ヘッダなし）で、前は 18:26:57〜18:27:09（デプロイ前）、後は 18:33:51〜18:34:06（PRERENDER 5・MISS 1・age 0）、もう一度 18:34:17〜18:34:26（HIT・age 20〜25・1 回目とバイト単位で同じ）。

| ページ | 説明の文 | 札 | 行（案件）の並び | title・description・canonical・h1 |
|---|---|---|---|---|
| 日本蓄電池 `/operators/nipponchikuden` | **新しい文** | 1（池新田） | 前と同じ 1 行 | 前と同じ |
| デジタルグリッド `/operators/agg-01187063` | **新しい文** | 1（池新田） | 前と同じ 8 行 | 前と同じ |
| パワーエックス `/operators/agg-01159056` | **新しい文** | 3（au×JPN） | 前と同じ 10 行 | 前と同じ |
| オリックス `/operators/agg-01006942` | **新しい文** | 2 | 前と同じ 2 行 | 前と同じ |
| TMEIC `/operators/tmeic`（札の行が無い） | 今の文のまま | 0 | 前と同じ 10 行 | 前と同じ（見える文字の差 0） |

- 変電所のページ `/grid/kyu-836`: title・meta description・canonical・h1 は前と同じ（12/5 までの約束どおり）。
- IndexNow: 文の変わった事業者ページ 4 本（`reports/operators-involvement-owner-unknown-2026-11-29.indexnow-urls.txt`）。dry run → `--apply`（18:34:29）→ **1〜4 件目 HTTP 200（受理）**。記録 `reports/operators-involvement-owner-unknown-2026-11-29.indexnow.json`。

## (5) 申告・気づき

- 停止条件の操作 0。一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\own1129\`）にだけ作った。消していない。
- 気づき（どれも直していない）:
  1. 札が付くのは、表示の上限 10 件の中の行だけ。判定の全件で持ち主の欄が空の関与の行があっても、10 件の外にあれば文は今のまま（今の 577 社では、10 件の外の行で文が変わるべき事業者があるかは数えていない）。
  2. `src/lib/project-involvement.ts` のコメント（161 行）は「この節のページの文は「◯◯はこれらの案件を保有していません」」と書いている。文は書き分けになったので、コメントは今の実装と少し違う（判定の理由としては今も正しい）。
  3. オリックスの 2 件（`mufg-trust-yonezawa-bess`・`mufg-trust-yufu-bess`）も事業者の欄が空。持ち主の記載が一次にあるかは見ていない。

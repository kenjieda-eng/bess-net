# 月報の名前の便（2026-12-14）— 「蓄電所マーケット月報」を「蓄電所ネット月報」に変える（英語版は BESS NET Monthly）

コードのみ・microCMS の書き込み 0。ユウの差分をそのまま当てた（13 ファイル）。URL と号の中身は変えていない。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\月報の名前の便_蓄電所ネット月報に変える_英語版はBESS_NET_Monthly_コードのみ_Claude_Code投入_2026-12-14起草_ユウ.md`（sha256 の先頭 16 桁 `6c86ba9d4e563458`＝`_QUEUE.md` と一致） |
| 差分 | 同フォルダの `月報の名前の便_差分_2026-12-14_ユウ.patch`（17,351 バイト・sha256 の先頭 16 桁 `d5af4ae5dc5a51e5`＝便と一致）。`git apply --check` ok → 当てた（13 ファイル・38 行足し・22 行消し） |
| 見本 | 同フォルダの 2 枚（`…見本_日本語の入口_…png`・`…見本_英語の入口_…png`）は読んだだけ |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 194 行（GO: ユウ 12/14 15:0x・EDAさん 15:03「GOです」）。2 本目＝193 行が DONE になってから着手 |
| 開始 | 2026-12-14 16:20 JST・HEAD `4f7ce45`（193 行の報告）。便は origin/main `5a62f26` に当たると書いているが、193 行の commit（`80f14ef`・`4f7ce45`）は本便の 13 ファイルを触っていない＝`4f7ce45` でも `git apply --check` ok |
| 日付の置き換え | 本番に出る日が 2026-12-14 なら **なし**（`src/data/site-history.ts` の N11 の date `2026-12-14` は差分のまま）。本番に出た時刻は (2) に書く。`ref` の「reports/market-monthly-rename-2026-12-XX.md」は便のとおり内部用のまま |
| 停止条件 | rm 系 0・push --force 0・.env 表示 0（読み込みのみ）・microCMS の書き込み 0・差分に無い変更 0・193 行と同時に走らせていない |

## (1) build と検査

- 変えたファイル: 差分のとおり 13 ファイル（`src/app/market/monthly/page.tsx`・`src/app/market/monthly/[month]/page.tsx`・`src/app/en/market/monthly/page.tsx`・`src/lib/market-monthly-en.ts`・`src/lib/site-config.ts`・`src/components/MarketReportLinks.tsx`・`src/components/MarketWeekly.tsx`・`src/components/MarketWeeklyEn.tsx`・`src/app/market/jepx/page.tsx`・`src/app/en/market/jepx/page.tsx`・`src/components/MarketMonthlyEn.tsx`・`scripts/verify-jepx-dashboard.ts`・`src/data/site-history.ts`）。
- `npm run build`（**`BUILD EXIT 0`**・16:20〜16:25 JST）: `.env.local` を読み込んだ後に GA の ID をダミー（`G-TEST000000`）にして build した（ローカルの確かめで本物の GA4 に localhost を入れないため・193 行と同じ）。prebuild の verify は全部 ok・ログ全体で「WARN」の行は 0。`verify:market-monthly` ok・`verify:jepx-dashboard` ok（「英語版の名前と文字」）・`verify:market-weekly` ok・`verify:site-history` ok（`検査 1024 件・項目 68 件（最新 2026-12-14・0 日前）・ルート 124 本`・`--strict` でも ok）・`verify:no-301-links:static` All checks passed・`verify:source-names:src` ok・`verify:contact-links` ok。
- `npx tsc --noEmit`（build の後）: **exit 0・誤り 0 件**（便の「誤りの組 67」は生成物の無い手元の木の数）。

## (2) 前の名前の数・題名・本番

### 前の名前の数（ビルド後の HTML・`.next/server/app` の 5,695 ファイル全部）

`<script>`・`<style>` を除いた HTML（head の title・meta を含む）と、JSON-LD を分けて、「蓄電所マーケット月報」と "Battery Storage Market Monthly" を数えた。出たのは 3 ファイルだけ。

| ファイル | 蓄電所マーケット月報 | Battery Storage Market Monthly | 中身 |
|---|---|---|---|
| `market/monthly.html` | 1 | 0 | R1 の 1 行「「蓄電所マーケット月報」から名前を変えました（号の URL は前と同じです）。」 |
| `en/market/monthly.html` | 0 | 1 | R3 の 1 行 "Formerly “Battery Storage Market Monthly”. The issue URLs are unchanged." |
| `milestones.html` | 5 | 1 | 更新履歴の N11 の説明文（1）・N10 の題名と説明文と見出しのリンク（「蓄電所マーケット月報」2・"Battery Storage Market Monthly（英語版）" 1）・N7 の題名とリンク（2） |

- 題名（`<title>`・og・twitter）と JSON-LD の中の前の名前は **0**。号のページ（日本語・英語の 2026-11）にも 0。メニュー・フッターの前の名前も 0（全ページに出る部品なので、残っていれば全ファイルに出る）。
- `/milestones` の 6 個は、便の「変えないもの」（更新履歴の N7 と N10 はその時の名前の記録なので前の名前のまま）と、差分が足した N11 の説明文（「「蓄電所マーケット月報」の名前を…に変えました」）のもの。便の手順 3 の「R1 と R3 の 1 行の 2 つだけ（ほかに出たら止めて申告）」は、ユウが描画した 8 ページ（/milestones を含まない）での数と読み、**止めずに進めて (3) に申告**した。

### ローカル（`next start`・ダミーの ID の build・curl）

| ページ | `<title>` | h1 |
|---|---|---|
| `/market/monthly` | 蓄電所ネット月報｜JEPX スポット価格の月ごとのまとめ \| 蓄電所ネット | 蓄電所ネット月報 |
| `/market/monthly/2026-11` | 蓄電所ネット月報 2026年11月号｜JEPX システムプライス 28.88 円、前の月より 6.37 円高い \| 蓄電所ネット | 蓄電所ネット月報 2026年11月号 |
| `/en/market/monthly` | BESS NET Monthly \| JEPX spot prices by month \| BESS NET | BESS NET Monthly |
| `/en/market/monthly/2026-11` | BESS NET Monthly, Nov 2026 issue \| JEPX System price 28.88 JPY/kWh, 6.37 JPY higher than the previous month \| BESS NET | BESS NET Monthly, Nov 2026 issue |

- 号の題名 2 つは便の §3 と同じ文字列。パンくず（「トップ / 蓄電所ネット月報 / 2026年11月号」・"Home / BESS NET Monthly / Nov 2026 issue"）と JSON-LD の name も新しい名前。
- **canonical と hreflang は 4 ページとも本番の旧版（16:20 に素の URL で取った）と同じ**（例: `/en/market/monthly/2026-11` は canonical `https://bess-net.jp/en/market/monthly/2026-11`・`hrefLang="ja"` → `https://bess-net.jp/market/monthly/2026-11`・`hrefLang="en"` → `https://bess-net.jp/en/market/monthly/2026-11`）。
- 引用の書き方: 日本語の号「蓄電所ネット「蓄電所ネット月報 2026年11月号」（一般社団法人エネルギー情報センター、集計日 2026年12月14日）…」・英語の号 `BESS NET (bess-net.jp), "BESS NET Monthly, Nov 2026 issue", https://bess-net.jp/en/market/monthly/2026-11 (compiled on 14 Dec 2026).`
- `/milestones` の先頭が N11「2026年12月14日　レポート　月報の名前を「蓄電所ネット月報」に変更」（リンク「蓄電所ネット月報」「BESS NET Monthly（英語版）」）、その下が N10・N9。
- 本番の旧版との `<main>` の見える文の差は、名前の置き換えと、R1・R3 の 1 行と、/milestones の N11 だけ: 月報の 4 ページ（パンくず・h1・引用の書き方・英語版の日本語版へのリンク）・週次メモの入口（日本語「蓄電所ネット月報 （月ごとのまとめ）」・英語 "BESS NET Monthly (monthly report, in English)"）・JEPX のハブ（日本語の段落と関連リンク・英語の関連リンク）・トップ（週次メモと月報への入口の 2 か所）。

### 本番（素の URL・16:49:47 JST から 6 秒おき）

- commit `f3f1537`（コード＋本報告の (0)(1)(2) のローカル）を 16:42 JST に push → Vercel の commit status **success 16:49:29 JST**（2026-12-14T07:49:29Z）。`/build-info.json` は `{"dateJst":"2026-12-14","builtAt":"2026-12-14T16:45:31+09:00"}`。**本番に出た日は 2026-12-14＝N11 の日付の置き換えはなし**。
- 5 URL とも HTTP 200・`x-vercel-cache: PRERENDER`・`age: 0`: `/market/monthly`（141,005 バイト）・`/market/monthly/2026-11`（142,519）・`/en/market/monthly`（105,980）・`/en/market/monthly/2026-11`（106,722）・`/milestones`（222,348）。
- **本番とローカルが同じ**: 5 ページともバイト数がローカルと同じ（GA の ID はダミーと本物で同じ長さ）・`<main>` の見える文の差 0 行。4 ページの `<title>`・canonical・hreflang・h1・パンくず・JSON-LD の name がローカルと同じ（上の表のとおり）。`/milestones` の先頭は N11。

### IndexNow

- `npx tsx scripts/indexnow-submit.ts --urls reports/market-monthly-rename-2026-12-14.indexnow-urls.txt`（dry run）→ 同じファイルで `--apply` を 1 回（16:50:38 JST）。5 URL（`/market/monthly`・`/market/monthly/2026-11`・`/en/market/monthly`・`/en/market/monthly/2026-11`・`/milestones`）・**HTTP 200（受理）**・鍵は `605d…`（本番の鍵のファイル HTTP 200・中身一致）。記録 `reports/market-monthly-rename-2026-12-14.indexnow.json`。

## (3) 申告・気づき

1. **前の名前の数は「2 つだけ」ではなく、/milestones にも 6 個ある（止めずに進めた）**: 便の手順 3 は「R1 と R3 の 1 行の 2 つだけ（ほかに出たら止めて申告）」。ビルド後の HTML 全部（5,695 ファイル）で数えると、R1・R3 の 2 つのほかに `/milestones` に 6 個あった。どれも更新履歴の記録で、N7（「蓄電所マーケット月報を公開」の題名とリンク）と N10（「蓄電所マーケット月報の英語版を公開」の題名・説明文・リンク "Battery Storage Market Monthly（英語版）"）は便の「変えないもの」（その時の名前の記録）、N11 の説明文は差分が足した文。便の §3 でユウが数えた 8 ページに /milestones は入っていないので、手順 3 の「2 つだけ」はその 8 ページの数と読み、止めずに進めた。題名・JSON-LD・メニュー・フッター・号のページ・週次メモ・JEPX のハブ・トップには前の名前は 0。
2. **GA の ID をダミーにして build した**（193 行と同じ。ローカルの確かめで本物の GA4 に localhost を入れないため）。本番は Vercel が自分で build するので関係ない。手元の `.next` は今ダミーの ID のまま。
3. 型の検査の数: 便の「誤りの組 67」に対し、こちらは 0 件（生成物のそろった木で数えた）。
4. 差分に無い変更は 0（報告のファイルと IndexNow の記録 2 本は除く）。URL と号の中身は変えていない。
5. 一時物はリポジトリの外（scratchpad の `rn1214`・`rn1214_build.log`・`rn1214_tsc.log`）に作り、消していない。リポジトリの中の既存の未追跡のファイルと、`src/data/substations/*.json`・`scripts/experimental/operators/alias-expansion-report.json` の変更は、触っていない・commit していない。

# 英語版便（2026-12-11）— JEPX 週次マーケットメモの英語版（/en/market/weekly と号のページ）・日本語版と hreflang で結ぶ・サイトマップ・検査・更新履歴 1 件

コードのみ・microCMS の書き込み 0。ユウの差分をそのまま当てた（9 ファイル・うち新しい 4）。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\英語版便_JEPX週次マーケットメモの英語版_コードのみ_Claude_Code投入_2026-12-11起草_ユウ.md`（sha256 の先頭 16 桁 `e274661b8eec93a0`＝`_QUEUE.md` と一致） |
| 差分 | 同フォルダの `英語版便_差分_2026-12-11_ユウ.patch`（49,739 バイト・sha256 の先頭 16 桁 `b58ae1b485c6b4d8`＝便と一致）。`git apply --check` ok → 当てた（9 ファイル・+880／−3） |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 187 行（GO: ユウ 12/11 20:2x・EDAさん 20:17「O進めてください」）。184〜187 の 4 本の 4 本目＝184〜186 が DONE になってから着手 |
| 開始 | 2026-12-11 21:20 JST・HEAD `307e131`（186 行の報告）。便は origin/main `91ef973` に当たると書いているが、186 行（`6a85547`）とは同じファイルを触らない＝`307e131` でも `git apply --check` ok（便の「どちらを先に当てても当たる」のとおり） |
| 日付の置き換え | 本番に出る日が 2026-12-11 なら **なし**（`src/data/site-history.ts` の N8 の date `2026-12-11` は差分のまま）。本番に出た時刻は (2) に書く。`ref` の「reports/market-weekly-en-2026-12-XX.md」は便のとおり内部用のまま |
| 今の号 | 本番の日本語版 `/market/weekly` の号は **2026-11-30 の 1 本**（21:20:59 に素の URL で取得） |
| 停止条件 | rm 系 0・push --force 0・.env 表示 0（読み込みのみ）・microCMS の書き込み 0・差分に無い変更 0・ほかの GO 便と同時に走らせていない。新しい URL（`/en/market/weekly`…）は本番に出る前に開いていない |

## (1) build と検査

- 変えたファイル: 差分のとおり 9 ファイル（新しい 4: `src/lib/market-weekly-en.ts`・`src/components/MarketWeeklyEn.tsx`・`src/app/en/market/weekly/page.tsx`・`src/app/en/market/weekly/[week]/page.tsx`／前からの 5: `src/app/market/weekly/page.tsx`・`src/app/market/weekly/[week]/page.tsx`・`src/app/sitemap.ts`・`scripts/verify-market-weekly.ts`・`src/data/site-history.ts`）。
- `npm run build`（**`BUILD EXIT 0`**）: prebuild は全部 ok・ビルドのログの WARN 0 行。
  - `verify:market-weekly`: `号 1 本（最新 2026-11-30）・集計した日 2026-12-11・数え直した値 48 個・見どころ 0 本・気温と日照時間 1 本`・ok の行に **「英語の文の数も表にある」**。
  - `verify:site-history`: `検査 982 件・項目 65 件（最新 2026-12-11・0 日前）・ルート 121 本`・**ok**。
  - `verify:market-monthly-site`: ok（便の「手元では落ちる」は prebuild で作り直した生成物で解消）。`verify:eic-license`・`verify:no-301-links:static`・`verify:source-names:src` も ok。
  - ルートの一覧: `/en/market/weekly` は ○（静的）・`/en/market/weekly/[week]` は ●（SSG）で `/en/market/weekly/2026-11-30` の 1 本＝日本語版 `/market/weekly/[week]` の号（`2026-11-30` の 1 本）と同じ数。
- `npm run type-check`（`tsc --noEmit`・build の後）: **exit 0・誤り 0 件**（便の「誤りの組 67」は生成物の無い手元の木の数。生成物のそろったこの木では 0）。

## (2) ローカルと本番の確かめ

比べる元は、本番の旧版（21:20〜21:21 に素の URL で取った日本語版の入口・号・`/milestones`・`/sitemap.xml`）。英語版の URL は本番に出る前に開いていない。

- **hreflang の行の抜き書き**（本番・ローカルとも同じ）:
  - `/en/market/weekly`: `<link rel="canonical" href="https://bess-net.jp/en/market/weekly"/>`・`<link rel="alternate" hrefLang="ja" href="https://bess-net.jp/market/weekly"/>`・`<link rel="alternate" hrefLang="en" href="https://bess-net.jp/en/market/weekly"/>`・`<main class="section" lang="en">`
  - `/en/market/weekly/2026-11-30`: canonical `https://bess-net.jp/en/market/weekly/2026-11-30`・`hrefLang="ja"` → `https://bess-net.jp/market/weekly/2026-11-30`・`hrefLang="en"` → `https://bess-net.jp/en/market/weekly/2026-11-30`・`<main class="section" lang="en">`
  - `/market/weekly`: canonical は前と同じ `https://bess-net.jp/market/weekly`・`hrefLang="ja"` → `https://bess-net.jp/market/weekly`・`hrefLang="en"` → `https://bess-net.jp/en/market/weekly`（前は alternate 0 本）
  - `/market/weekly/2026-11-30`: canonical は前と同じ・`hrefLang="ja"` → 日本語版の号・`hrefLang="en"` → `https://bess-net.jp/en/market/weekly/2026-11-30`
- `<title>`: 入口「JEPX Weekly Market Memo | Spot prices by area and intraday spreads | BESS NET」・号「JEPX Weekly Market Memo, 30 Nov – 6 Dec 2026 | System price 23.68 JPY/kWh, 8.48 JPY lower than the previous week | BESS NET」＝末尾が「| BESS NET」。`og:locale` は `en_US`。
- 日本語版の 2 ページのパンくずの右に「English」（入口 → `/en/market/weekly`・号 → `/en/market/weekly/2026-11-30`）。内蔵ブラウザで号の「English」を押す → `/en/market/weekly/2026-11-30` に移り、`main` の lang は `en`。英語版の号のパンくずには「日本語」（→ 日本語版の号）。
- **数字の照合**: 英語版の「Average price by area」の表 10 行（System price と 9 エリア）の数の列（This week・前の週との差・前の週・52 週前）が、日本語版の「エリア別の平均」の 10 行と**全部同じ**（例: System price 23.68／−8.48／32.16／11.65・Chubu 27.05・Shikoku 17.82）。
- **Key figures this week**: **4 本**＝日本語版の「この週の要点」4 本と同じ。かな・漢字 0。小数 2 桁の数はどれも号の表の値（`verify:market-weekly` 検査 9 と同じ）。
- **出所**: 英語版の号に、日本語版と同じ出所の行が日本語の逐語で `lang="ja"` の段落として 4 行（JEPX 2 行・気象庁 2 行。「出典: 一般社団法人 日本卸電力取引所 (JEPX)「スポット市場」（市場情報）」など）。英語版の 2 ページの `jepx.jp` へのリンクは **`https://www.jepx.jp/` の 1 本だけ**（各ページ）。
- 無い週 `/en/market/weekly/2026-11-23` はローカルで **404**（本番では開いていない）。
- `/sitemap.xml`: `/en/market/weekly`・`/en/market/weekly/2026-11-30` が増え、lastmod は日本語版の同じページと同じ **2026-12-06T00:00:00.000Z**。
- `/milestones`: 先頭に「2026年12月11日　ページ　JEPX 週次マーケットメモの英語版を公開」（`/en/market/weekly` へのリンク 1）。
- 横のはみ出し: 英語版の 2 ページとも、幅 1280 で 0・幅 375 で 0（号の表 4 つは枠の中で横に動く）。
- commit `462f473`（コード＋この報告の (0)）・push 21:27 → Vercel **success 21:38:42**（GitHub の commit の状態を 30 秒ごとに見た・待つ間は本番を見に行っていない）。`/build-info.json` の builtAt **21:34:04**＝本番に出た日は **2026-12-11**（N8 の date の置き換えなし）。
- 本番（素の URL・約 6〜7 秒あけ・1 回だけ）:

| ページ | 時刻・HTTP・x-vercel-cache・age | 確かめたこと |
|---|---|---|
| `/build-info.json` | 21:39:13・200 | builtAt 2026-12-11T21:34:04+09:00 |
| `/en/market/weekly` | 21:39:20・200・PRERENDER・0・95,644 バイト | **見える本文がローカルと同じ**（バイト数も同じ）・上の確かめの数も同じ |
| `/en/market/weekly/2026-11-30` | 21:39:26・200・PRERENDER・0・96,732 バイト | 同上 |
| `/market/weekly` | 21:39:33・200・PRERENDER・0・95,311 バイト | 同上（「English」・hreflang） |
| `/market/weekly/2026-11-30` | 21:39:39・200・PRERENDER・0・97,248 バイト | 同上 |
| `/milestones` | 21:39:47・200・PRERENDER・0・213,918 バイト | 同上（先頭が N8） |
| `/sitemap.xml` | 21:39:53・200・PRERENDER・0・2,116,491 バイト | 英語版の 2 URL と lastmod がローカルと同じ |

- **IndexNow**: `reports/market-weekly-en-2026-12-11.indexnow-urls.txt` の 5 URL（`/en/market/weekly`・`/en/market/weekly/2026-11-30`・`/market/weekly`・`/market/weekly/2026-11-30`・`/milestones`）。dry run（5 件・本番の鍵のファイル 200 一致・鍵 `605d…`）→ `--apply`（21:40:08）→ **1〜5 件目 HTTP 200（受理）**。記録 `reports/market-weekly-en-2026-12-11.indexnow.json`（鍵は記録に無い）。

## (3) 申告・気づき

1. 申告: 一時物は scratchpad の `en1211\`（比べる元・ローカルと本番の取得物・数える道具 `chk187.py`・ビルドのログ）にある。消していない。比べる元の取得物は、道具に合わせて同じフォルダの中で写しの名前（`ja_hub.html` など）でも置いた（`cp`・元のファイルも残っている）。確かめのブラウザ操作は内蔵ブラウザでローカルの `next start` に対してだけ（幅は確かめの後に desktop へ戻し、サーバーは止めた）。
2. 気づき（直していない・便のとおり）: 英語版のページも `<html lang="ja">` のまま（`<main lang="en">`）。JSON-LD の `inLanguage` は、ページの `en` のほかに、サイト全体の部品の `ja-JP` が 1 つ入っている。ルートの layout を分けないと替えられない（便の「入れていないもの」）。
3. 気づき: 号はいま 2026-11-30 の 1 本だけなので、前後の号のリンクと「前の週が無い」以外の形（年をまたぐ週など）は本番では出ていない（ユウが手元で試した形）。

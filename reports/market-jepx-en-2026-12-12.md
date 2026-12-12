# 英語版便その2（2026-12-12）— JEPX スポット価格ハブの英語版（/en/market/jepx）・日本語版と hreflang で結ぶ・サイトマップ・検査・更新履歴 1 件

コードのみ・microCMS の書き込み 0。ユウの差分をそのまま当てた（7 ファイル・うち新しい 1）。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\英語版便その2_JEPXスポット価格ハブの英語版_コードのみ_Claude_Code投入_2026-12-12起草_ユウ.md`（sha256 の先頭 16 桁 `ecdf8299327f02a5`＝`_QUEUE.md` と一致） |
| 差分 | 同フォルダの `英語版便その2_差分_2026-12-12_ユウ.patch`（28,880 バイト・sha256 の先頭 16 桁 `e62f527ef6131fe5`＝便と一致）。`git apply --check` ok → 当てた（7 ファイル） |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 189 行（GO: ユウ 12/12 12:5x・EDAさん 12:51「Goしてください」）。188・189 の 2 本目＝188 行が DONE になってから着手 |
| 開始 | 2026-12-12 13:38 JST・HEAD `9370eb8`（188 行の報告）。便は origin/main `b6c9149` に当たると書いているが、188 行の commit（`09fd2d1`・`9370eb8`）は本便の 7 ファイルを触っていない＝`9370eb8` でも `git apply --check` ok |
| 日付の置き換え | 本番に出る日が 2026-12-12 なら **なし**（`src/data/site-history.ts` の N9 の date `2026-12-12` は差分のまま）。本番に出た時刻は (2) に書く。`ref` の「reports/market-jepx-en-2026-12-XX.md」は便のとおり内部用のまま |
| 停止条件 | rm 系 0・push --force 0・.env 表示 0（読み込みのみ）・microCMS の書き込み 0・差分に無い変更 0・ほかの GO 便と同時に走らせていない。新しい URL（`/en/market/jepx`）は本番に出る前に開いていない |

## (1) build と検査

- 変えたファイル: 差分のとおり 7 ファイル（新しい 1: `src/app/en/market/jepx/page.tsx`／前からの 6: `src/app/market/jepx/page.tsx`・`src/app/sitemap.ts`・`src/components/MarketWeeklyEn.tsx`・`src/lib/market-weekly-en.ts`・`scripts/verify-jepx-dashboard.ts`・`src/data/site-history.ts`）。
- `npm run build`（**`BUILD EXIT 0`**）: prebuild の verify は全部 ok（WARN は下の 1 行だけ）。
  - `verify:jepx-dashboard`: `日 30 日（2026-11-13〜2026-12-12）・月 12 か月・集計した日 2026-12-12・照らした値 1620 個`・ok の行に **「英語版の名前と文字」**。
  - `verify:site-history`: `検査 995 件・項目 66 件（最新 2026-12-12・0 日前）・ルート 122 本`・**ok**。`verify:market-weekly` ok・`verify:contact-links` ok・`verify:next-step` ok。
  - `verify:corrections` の **WARN 1 件**は 188 行の `20261212-02`（除外の一覧に在る `pr-219mwh-bess` の訂正・188 行の報告に申告）で、本便とは関係ない。
  - ルートの一覧: `/en/market/jepx` は ○（静的）。
- `npx tsc --noEmit`（build の後）: **exit 0・誤り 0 件**（便の「誤りの組 67」は生成物の無い手元の木の数。生成物のそろったこの木では 0）。

## (2) ローカルと本番の確かめ

比べる元は、本番の旧版（13:38〜13:39 に素の URL で取った `/market/jepx`・週次メモの英語版の入口と号・`/milestones`・`/sitemap.xml`）。`/en/market/jepx` は本番に出る前に開いていない。

- **hreflang の行の抜き書き**（本番・ローカルとも同じ）:
  - `/en/market/jepx`: `<link rel="canonical" href="https://bess-net.jp/en/market/jepx"/>`・`<link rel="alternate" hrefLang="ja" href="https://bess-net.jp/market/jepx"/>`・`<link rel="alternate" hrefLang="en" href="https://bess-net.jp/en/market/jepx"/>`・`<main class="section" lang="en">`
  - `/market/jepx`: canonical は前と同じ `https://bess-net.jp/market/jepx`・`hrefLang="ja"` → `https://bess-net.jp/market/jepx`・`hrefLang="en"` → `https://bess-net.jp/en/market/jepx`（前は alternate 0 本）
- `<title>`「JEPX Spot Price Hub | Daily and monthly prices by area | BESS NET」・`og:locale` `en_US`・h1「JEPX Spot Price Hub」。
- `/market/jepx` のパンくずの右に「English」（→ `/en/market/jepx`）。内蔵ブラウザで押す → `/en/market/jepx` に移り、`main` の lang は `en`。英語版のパンくずには「日本語」。
- **数の照合**（ビルドで作った `src/lib/generated/jepx-dashboard.json` を、サイトと同じ丸め〔小数 2 桁〕で比べた）: 英語版の表の **400 個がすべて同じ**＝最新の受渡日（**12 Dec 2026**）の 10 行 × 4 列（例: System price 19.56／23.54／10.15／13.39・Hokkaido 26.04／28.24／23.99／4.25）・月ごとの平均 12 か月 × 10（新しい順・先頭 Nov 2026: System price 28.88・Tokyo 31.94）・月ごとの値差の平均 12 × 10・システムプライスの直近 30 日 30 × 4。日本語版の `/market/jepx` の HTML にも、同じ最新の受渡日のシステムプライスの日平均 **19.56** と、Tokyo の 2026-11 の月平均 **31.94** がある（日本語版と英語版が同じ生成物を読んでいる）。
- **出所**: 英語版に、日本語版と同じ JEPX の出所の行が日本語の逐語で `lang="ja"` の段落として 2 行（「出典: 一般社団法人 日本卸電力取引所 (JEPX)「スポット市場」（市場情報）」・「JEPX 免責事項・著作権（https://www.jepx.jp/disclaimer/）に従い、…」）。英語版のページの `jepx.jp` へのリンクは **`https://www.jepx.jp/` の 1 本だけ**。
- `/sitemap.xml` に `/en/market/jepx`（lastmod は日本語版の `/market/jepx` と同じ＝ビルドの時刻）。
- 週次メモの英語版の入口と号の「Related pages」の先頭が **「JEPX Spot Price Hub (daily and monthly prices, in English)」**（→ `/en/market/jepx`）。
- `/milestones` の先頭に「2026年12月12日　ページ　JEPX スポット価格ハブの英語版を公開」。
- 横のはみ出し: 英語版のページは、幅 1280 で 0・幅 375 で 0（表 4 つは枠の中で横に動く）。コンソールのエラー 0（このページ分）。
- commit `128e60c`（コード＋この報告の (0)）・push 13:45 → Vercel **success 13:51:53**（GitHub の commit の状態を 30 秒ごとに見た・待つ間は本番を見に行っていない）。`/build-info.json` の builtAt **13:47:56**＝本番に出た日は **2026-12-12**（N9 の date の置き換えなし）。
- 本番（素の URL・約 6〜7 秒あけ・1 回だけ）:

| ページ | 時刻・HTTP・x-vercel-cache・age | 確かめたこと |
|---|---|---|
| `/build-info.json` | 13:52:32・200 | builtAt 2026-12-12T13:47:56+09:00 |
| `/en/market/jepx` | 13:52:38・200・PRERENDER・0・108,498 バイト | **見える本文がローカルと同じ**（バイト数も同じ）・表の 400 個も同じ |
| `/market/jepx` | 13:52:45・200・PRERENDER・0・2,954,453 バイト | 同上（「English」・hreflang） |
| `/en/market/weekly` | 13:52:52・200・PRERENDER・0・95,629 バイト | 同上（Related pages の先頭） |
| `/en/market/weekly/2026-11-30` | 13:52:58・200・PRERENDER・0・96,717 バイト | 同上 |
| `/milestones` | 13:53:04・200・PRERENDER・0・216,729 バイト | 同上（先頭が N9） |
| `/sitemap.xml` | 13:53:11・200・PRERENDER・0・2,116,650 バイト | `/en/market/jepx` あり。lastmod はローカルと違う（`now`＝ビルドの時刻のため。英語版と日本語版で同じ値） |

- **IndexNow**: `reports/market-jepx-en-2026-12-12.indexnow-urls.txt` の 4 URL（`/en/market/jepx`・`/market/jepx`・`/en/market/weekly`・`/milestones`）。dry run（4 件・本番の鍵のファイル 200 一致・鍵 `605d…`）→ `--apply`（13:53:25）→ **1〜4 件目 HTTP 200（受理）**。記録 `reports/market-jepx-en-2026-12-12.indexnow.json`（鍵は記録に無い）。

## (3) 申告・気づき

1. 申告: 一時物は scratchpad の `je1212\`（比べる元・ローカルと本番の取得物・生成物の写し `jepx-dashboard.local.json`・数える道具 `chk189.py`・ビルドのログ）にある。消していない。確かめのブラウザ操作は内蔵ブラウザでローカルの `next start` に対してだけ（幅は確かめの後に desktop へ戻し、サーバーは止めた）。
2. 気づき（直していない・便のとおり）: 英語版のページも `<html lang="ja">` のまま（`<main lang="en">`）。JSON-LD の `inLanguage` は、ページの `en` のほかにサイト全体の部品の `ja-JP` が 1 つ入っている（週次メモの英語版と同じ）。
3. 気づき: 最新の受渡日は 2026-12-12（集計した日と同じ日）。日本語版と同じ生成物の値で、実行日（JST）に頭打ちする決まりのとおり。

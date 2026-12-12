# 英語版便その3（2026-12-12）— 蓄電所マーケット月報の英語版（/en/market/monthly と号のページ）・日本語版と hreflang で結ぶ・サイトマップ・検査・更新履歴 1 件・段落の中のリンクの色

コードのみ・microCMS の書き込み 0。ユウの差分をそのまま当てた（12 ファイル・うち新しい 4）。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\英語版便その3_蓄電所マーケット月報の英語版_コードのみ_Claude_Code投入_2026-12-12起草_ユウ.md`（sha256 の先頭 16 桁 `7da3332a0f429727`＝`_QUEUE.md` と一致） |
| 差分 | 同フォルダの `英語版便その3_差分_2026-12-12_ユウ.patch`（53,132 バイト・sha256 の先頭 16 桁 `1fc13422630349e2`＝便と一致）。`git apply --check` ok → 当てた（12 ファイル・876 行足し・11 行消し） |
| 見本 | 同フォルダの 3 枚（`…見本_月報の号のページ_PC_…png`・`…_スマホ_…png`・`…日本語版のEnglishのリンク_…png`）は読んだだけ |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 190 行（GO: ユウ 12/12 20:1x・EDAさん 20:11「Goしてください」）。GO の行はこの 1 本だけ |
| 開始 | 2026-12-12 22:02 JST・HEAD `362334e`（189 行の報告）＝便の書く origin/main と同じ |
| 日付の置き換え | 本番に出る日が 2026-12-12 なら **なし**（`src/data/site-history.ts` の N10 の date `2026-12-12` は差分のまま）。本番に出た時刻は (2) に書く。`ref` の「reports/market-monthly-en-2026-12-XX.md」は便のとおり内部用のまま |
| 停止条件 | rm 系 0・push --force 0・.env 表示 0（読み込みのみ）・microCMS の書き込み 0・差分に無い変更 0・ほかの GO 便と同時に走らせていない。新しい URL（`/en/market/monthly`・`/en/market/monthly/2026-11`）は本番に出る前に開いていない |

## (1) build と検査

- 変えたファイル: 差分のとおり 12 ファイル（新しい 4: `src/lib/market-monthly-en.ts`・`src/components/MarketMonthlyEn.tsx`・`src/app/en/market/monthly/page.tsx`・`src/app/en/market/monthly/[month]/page.tsx`／前からの 8: `src/app/market/monthly/page.tsx`・`src/app/market/monthly/[month]/page.tsx`・`src/app/sitemap.ts`・`src/components/MarketWeeklyEn.tsx`・`src/app/en/market/jepx/page.tsx`・`scripts/verify-market-monthly.ts`・`src/data/site-history.ts`・`src/app/globals.css`）。
- `npm run build`（**`BUILD EXIT 0`**・22:02〜22:07 JST）: prebuild の verify は全部 ok（WARN は下の 1 行だけ）。
  - `verify:market-monthly`: `号 1 本（最新 2026-11）・集計した日 2026-12-12・数え直した値 96 個・月の読みもの 1 本`・ok の行の末尾が **「・英語の文の数も表にある」**。
  - `verify:site-history`: `検査 1008 件・項目 67 件（最新 2026-12-12・0 日前）・ルート 124 本`・**ok**。
  - `verify:market-weekly` ok・`verify:jepx-dashboard` ok（「英語版の名前と文字」）・`verify:market-monthly-site` ok（最新号 2026-11: 制度 12／運転開始 8／加えた 46／補助金 7）・`verify:eic-license` ok・`verify:no-301-links:static` ok・`verify:source-names:src` ok（台帳に無い資料名 0 種）・`verify:contact-links` ok・`verify:next-step` ok。
  - `verify:corrections` の **WARN 1 件**は 188 行の `20261212-02`（除外の一覧に在る `pr-219mwh-bess` の訂正・188 行の報告に申告）で、本便とは関係ない。
  - ルートの一覧: `/en/market/monthly` は ○（静的）・`/en/market/monthly/[month]` は ●（SSG）で `/en/market/monthly/2026-11` の 1 本（号の数と同じ）。
- `npx tsc --noEmit`（build の後）: **exit 0・誤り 0 件**（便の「誤りの組 67」は生成物の無い手元の木の数。生成物のそろったこの木では 0）。

## (2) ローカルと本番の確かめ

比べる元は、本番の旧版（22:03 に素の URL で取った `/market/monthly`・`/market/monthly/2026-11`・週次メモの英語版の入口・`/en/market/jepx`・`/milestones`・`/sitemap.xml`）。`/en/market/monthly` と `/en/market/monthly/2026-11` は本番に出る前に開いていない。

### ローカル（`next start`）

- 200: `/en/market/monthly`・`/en/market/monthly/2026-11`・`/market/monthly`・`/market/monthly/2026-11`・`/en/market/weekly`・`/en/market/jepx`・`/milestones`・`/sitemap.xml`。**`/en/market/monthly/2026-10`（号の無い月）は 404**。
- **hreflang の行の抜き書き**:
  - `/en/market/monthly`: `<link rel="canonical" href="https://bess-net.jp/en/market/monthly"/>`・`<link rel="alternate" hrefLang="ja" href="https://bess-net.jp/market/monthly"/>`・`<link rel="alternate" hrefLang="en" href="https://bess-net.jp/en/market/monthly"/>`・`<main class="section" lang="en">`
  - `/en/market/monthly/2026-11`: canonical `https://bess-net.jp/en/market/monthly/2026-11`・`hrefLang="ja"` → `https://bess-net.jp/market/monthly/2026-11`・`hrefLang="en"` → `https://bess-net.jp/en/market/monthly/2026-11`・`<main class="section" lang="en">`
  - `/market/monthly`・`/market/monthly/2026-11`: canonical は本番の旧版と同じ（`https://bess-net.jp/market/monthly`・`…/market/monthly/2026-11`）・`hrefLang="ja"` は自分・`hrefLang="en"` は英語版の同じページ（旧版は alternate 0 本）。
- `<title>`: 入口「Battery Storage Market Monthly | JEPX spot prices by month | BESS NET」・号「Battery Storage Market Monthly, Nov 2026 issue | JEPX System price 28.88 JPY/kWh, 6.37 JPY higher than the previous month | BESS NET」。`og:locale` は 2 ページとも `en_US`。JSON-LD の `inLanguage` は `en`（ほかにサイト全体の JSON-LD の `ja-JP` も載る＝1 本目・2 本目と同じ）。
- 日本語版のパンくずの右に「English」: `/market/monthly` → `/en/market/monthly`、`/market/monthly/2026-11` → `/en/market/monthly/2026-11`。英語版のパンくずには「日本語」（同じ号の日本語版へ）。
- **数の照合**（日本語版と英語版の同じ号の `<table>` を順に組にし、td の数をそのまま比べた。運転開始の日は `2026-11-04` と `4 Nov 2026` を同じ日に直してから比べた）: 号のページは **表 5 つ・44 行・数 154 個＋運転開始の日 8 個がすべて同じ**（エリア別の平均 10 行×4・値差 10 行×5・日ごとの値の帯 4 行×3・直近 12 か月 12 行×3・運転開始の蓄電所 8 行×〔日 1＋出力・容量 2〕）。入口のページの表も号のページの表と同じ（同じ数え方で 5 つ・44 行・すべて同じ）。
  - 便の「表 5 つ（43 行）の数 203 個」とは数え方と生成物が違う: ユウの生成物は集計した日 2026-12-07、この build は 2026-12-12（運転開始の蓄電所の表が 8 行）。203 個は行の見出しの数（年・月など）も数えたものと思われる。こちらは td の数だけを数えた。
  - 例: System price の This month **28.88**・Change **+6.37**・Previous month **22.51**・Same month a year earlier **10.55**（日本語版の同じ行と同じ）。
  - **Key figures の 1 本目の 4 つの数**（28.88・6.37・22.51・10.55）が、日本語版の要点の 1 本目（28.88・22.51・6.37・10.55）と同じ（並びは英語の文の順）。5 本とも、文ごとの小数 2 桁の数の組が日本語の要点と同じ。
- **出所**: 英語版の 2 ページとも、日本語版と同じ JEPX の出所の行が日本語の逐語で `lang="ja"` の段落として 2 行（「出典: 一般社団法人 日本卸電力取引所 (JEPX)「スポット市場」（市場情報）」・「JEPX 免責事項・著作権（https://www.jepx.jp/disclaimer/）に従い、…」）。英語版の 2 ページの `jepx.jp` へのリンクは **どちらも `https://www.jepx.jp/` の 1 本だけ**。
- `main` の中で `lang="ja"` の要素を除いた見える文に、かな・漢字は **0 字**（2 ページとも）。
- `/sitemap.xml`: `/en/market/monthly`（lastmod `2026-12-07T00:00:00.000Z`・priority 0.6＝日本語版の入口と同じ lastmod）・`/en/market/monthly/2026-11`（lastmod `2026-12-07T00:00:00.000Z`・priority 0.5＝日本語版の号と同じ lastmod）。英語版の月報の URL はこの 2 本だけ。
- Related pages: 週次メモの英語版の入口に「Battery Storage Market Monthly (monthly report, in English)」（→ `/en/market/monthly`）。JEPX のハブの英語版も同じ。
- `/milestones` の先頭に「2026年12月12日　ページ　蓄電所マーケット月報の英語版を公開」（N9「JEPX スポット価格ハブの英語版を公開」の上）。
- **リンクの色**（内蔵ブラウザで目で 1 回と、計算後の値）: 日本語版の号の「政策・法制度カレンダー」「全国の蓄電所一覧」と、英語版の号の「Japanese edition of this issue」（2 か所）が、ほかの注記・関連ページのリンクと同じ `#1E5BA8`（rgb 30, 91, 168）・下線。英語版の入口・JEPX のハブの英語版（「JEPX Weekly Market Memo」「Japanese edition」）も同じ。日本語版の号・英語版の入口と号・JEPX のハブの英語版の 4 ページで、`.mw-page-lead a`・`.mw-lead a` のうち地の文と同じ色のリンクは 0（週次メモの英語版の入口は、この 2 つの class の中にリンクが 0 本）。
  - 表の中の蓄電所の名前のリンク（`.mw-cell-text a`）は前からの決まりの `var(--color-blue)`＝`#1E5AA8`（rgb 30, 90, 168）で、本便は触っていない（目では見分けられない差）。
- 横のはみ出し: 英語版の 2 ページとも、幅 1280 で 0（表の枠 960/960）・幅 375 で 0（表 5 つは枠 327 の中で横に動く: 717・751・606・485・585）。
- コンソールのエラー: ページ自身のものは 0。1 件だけ出た「Refused to display 'http://localhost:3000/' in a frame because it set 'X-Frame-Options' to 'deny'」は、こちらが幅を測るために iframe で開こうとした試しの跡（サイトの設定どおりの拒否）で、ページの不具合ではない。
- 本番の旧版との見える文の差（`<main>` の中）: `/market/monthly`・`/market/monthly/2026-11` はパンくずの「English」だけ。週次メモの英語版の入口と JEPX のハブの英語版は、Related pages の月報の 1 行（「蓄電所マーケット月報 (monthly report, in Japanese)」→「Battery Storage Market Monthly (monthly report, in English)」）だけ。

### 本番（素の URL・22:16:45〜22:17:50 JST・6 秒おき）

- commit `7cfaa90`（コード＋本報告の (0)）を 22:09 JST に push → Vercel の commit status **success 22:16:32 JST**（2026-12-12T13:16:32Z）。`/build-info.json` は `{"dateJst":"2026-12-12","builtAt":"2026-12-12T22:12:33+09:00"}`。**本番に出た日は 2026-12-12＝N10 の日付の置き換えはなし**。
- 9 URL とも HTTP 200・`x-vercel-cache: PRERENDER`・`age: 0`（新しい deploy の最初の 1 回）: `/en/market/monthly`（105,746 バイト）・`/en/market/monthly/2026-11`（106,845）・`/market/monthly`（140,573）・`/market/monthly/2026-11`（142,474）・`/en/market/weekly`（95,560）・`/en/market/jepx`（108,429）・`/milestones`（219,432）・`/sitemap.xml`（2,116,986）・`/build-info.json`。大きさはローカルと 1 バイトも違わない。
- **本番とローカルが同じ**: 上の照合（hreflang・canonical・title・og:locale・`<main lang="en">`・表 5 つの数・Key figures・出所の行・`jepx.jp` へのリンク・かな漢字 0・Related pages・`/milestones` の N10・サイトマップの 4 本の lastmod）を本番の HTML で取り直した結果が、ローカルの結果とバイト単位で同じ。7 ページの `<main>` の見える文の差は 0 行。HTML の差は buildId の 1 か所だけ。
  - hreflang の行（本番）: `/en/market/monthly/2026-11` は `<link rel="canonical" href="https://bess-net.jp/en/market/monthly/2026-11"/>`・`<link rel="alternate" hrefLang="ja" href="https://bess-net.jp/market/monthly/2026-11"/>`・`<link rel="alternate" hrefLang="en" href="https://bess-net.jp/en/market/monthly/2026-11"/>`。`/market/monthly/2026-11` は canonical が前と同じ・`hrefLang="en"` → `https://bess-net.jp/en/market/monthly/2026-11`・パンくずの右の「English」→ `/en/market/monthly/2026-11`。
- `/en/market/monthly/2026-10`（号の無い月の 404）は、本番では開いていない（便の本番の確かめに無い・ローカルで 404 を確かめた）。

### IndexNow

- `npx tsx scripts/indexnow-submit.ts --urls reports/market-monthly-en-2026-12-12.indexnow-urls.txt`（dry run）→ 同じファイルで `--apply` を 1 回（22:18:22 JST）。5 URL（`/en/market/monthly`・`/en/market/monthly/2026-11`・`/market/monthly`・`/market/monthly/2026-11`・`/milestones`）・**HTTP 200（受理）**・鍵は `605d…`（本番の鍵のファイル HTTP 200・中身一致）。記録 `reports/market-monthly-en-2026-12-12.indexnow.json`。

## (3) 申告・気づき

1. **数の照合の数え方が便と違う**: 便の「表 5 つ（43 行）の数 203 個」に対し、こちらは「表 5 つ・44 行・td の数 154 個＋運転開始の日 8 個」。build の生成物の集計した日が違い（ユウ 2026-12-07・この build 2026-12-12）、11 月に運転を始めた蓄電所の表が 8 行になっている。数え方は td だけ（行の見出しの年・月などは数えていない）。どちらの数え方でも、日本語版と英語版の同じ号の値はすべて同じ。
2. **型の検査の数**: 便の「誤りの組 67」に対し、こちらは 0 件（生成物のそろった木で数えた）。新しいファイルの誤りは 0。
3. **コンソールのエラー 1 件はこちらの試しの跡**: 幅を測るために iframe でページを開こうとして、サイトの `X-Frame-Options: deny` で拒まれた（サイトの設定どおり）。ページ自身のエラーは 0。測り方を、ページを直接開いて測る形に替えた。
4. **リンクの青の 2 色**: 本便で直した段落の中のリンクは、表・注記・関連ページのリンクと同じ `#1E5BA8`。表の中の蓄電所の名前のリンク（`.mw-cell-text a`）は前からの `var(--color-blue)`＝`#1E5AA8` で、緑の 1 だけ違う（目では見分けられない）。本便の差分には無いので触っていない。
5. 1 本目・2 本目と同じく、英語版のページでもサイト全体の `<html lang="ja">` と、サイト全体の JSON-LD の `inLanguage: ja-JP` はそのまま（便の「入れていないもの」のとおり）。
6. 英語の文は足していない・言い換えていない。差分に無い変更は 0（報告のファイルと IndexNow の記録 2 本は除く）。
7. 一時物はリポジトリの外（scratchpad の `mm1212`・`mm1212_build.log`）に作り、消していない。リポジトリの中の既存の未追跡のファイルと、`src/data/substations/*.json`・`scripts/experimental/operators/alias-expansion-report.json` の変更は、触っていない・commit していない。

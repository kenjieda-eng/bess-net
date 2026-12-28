# セミナー案内便 — 1/20「AIデータセンターの電力・調達セミナー」を蓄電所ネットの中で案内する（実行の報告・CC）

- 便: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\セミナー案内便_1月20日_AIデータセンターの電力_Claude_Code投入_2026-12-28起草_ユウ.md`（11,933 バイト・最終更新 12/28 11:42）。`_QUEUE.md` 236 行目（GO: 12/28 15:35・EDAさん 15:34「はいGOしてください」）。
- microCMS の書き込みは POST 1 件だけ（policy-events）。PATCH・PUT・DELETE は 0。

## (0) commit・Vercel・掲載日
- 開始 2026-12-28 15:38:02 JST・`C:/Users/kenji/Documents/GitHub/bess-net`・HEAD＝origin/main `3b2e826`（235 行の報告の commit）・ほかの node・tsc のプロセス 0。
- sha256 先頭 16 桁（どちらも一致）: 便 `85889431aef6a64f`・差分 `a25266bc7e828035`。`git apply --check` ok → 当てた（7 ファイル・536 行足し・3 行消し）。
- **掲載日**: 今日は JST で 2026-12-28 ＝ 便の前提どおり。`seminar.ts` の `POSTED_ON`（`2026-12-28`）は**直していない**。
- 帯の試験 `npx tsx scripts/test-site-announcements.ts`: **38/38 PASS**。
- `npm run build`（`.env.local` をシェルに読み込み・`NEXT_PUBLIC_GA_ID=G-TEST000000`）: 15:40:46〜15:45:49・**BUILD EXIT 0**・`fetch failed` 0 回・prebuild はすべて通った（止まった段なし）。`npm run type-check`: EXIT 0（誤り 0）。
- commit: `1699c4f`（コード 7 ファイルを名前で add。push 15:47:16）＋本報告の commit。
- Vercel success（JST）:
  - push の build **G8cmnd**: 15:47:19 開始 → **15:54:57 success**。待つ間は本番を見に行っていない。
  - microCMS の POST で走った build **H9JMc7**: 15:56:13 開始 → **16:03:37 success**（本番の `/build-info.json` は `dateJst 2026-12-28`・`builtAt 15:59:13`）。

## (1) ローカルの確かめ（build の出力の HTML・`.next/server/app`）
数えるのは見える文（script・style・`<!-- -->` を剥がした後）。
- `/info/seminar-ai-datacenter-power-2027-01-20`（○ 静的）:
  - h1: 「【1/20(水) 無料オンライン】<br/>AIデータセンター時代の電力 ― 4つの変化と、それぞれの立場で次に確かめること」＝便の h1 の文が在る（前に日付の 1 行が付く作り）。
  - 開催概要: 「主催｜NRTエナジーブリッジ株式会社、RAUL株式会社」「協力｜一般社団法人エネルギー情報センター 新電力ネット運営事務局」「日時｜2027年1月20日（水）12:00〜12:50」の 3 行が在る。
  - 申込みのボタンの href: `https://pps-net.org/seminar/183704?utm_source=bess-net&utm_medium=referral&utm_campaign=seminar_ai_datacenter_power_20270120`（pps-net への href はこの 1 種だけ）。
  - 見える文の「開催は終了しました」0・「受付は終了しました」0。JSON-LD の Event は 1 つで `startDate` `2027-01-20T12:00:00+09:00`。
  - title「AIデータセンターの電力・調達セミナー（2027/1/20・無料オンライン） | 蓄電所ネット」・canonical `https://bess-net.jp/info/seminar-ai-datacenter-power-2027-01-20`。
- `/` と `/projects`: 上の帯の文「1/20(水)12:00 無料オンライン｜AIデータセンターの電力・調達セミナー（運営団体協力）」が 1 回ずつ、リンク先は `/info/seminar-ai-datacenter-power-2027-01-20`。稼働中紹介の帯（文言「【ご案内】稼働中の系統用蓄電池（蓄電所）のご紹介が可能です →」）は HTML の中に 0（`/events`・案内のページも 0）。
  - ★申告: `/` の見える文には「稼働中の系統用蓄電池（蓄電所）のご紹介が可能です」が 1 回ある。これは帯ではなく、トップのページの下のほうの固定の一節（`src/app/page.tsx:465`・2026-07-12 の `4cb666c` から在る・今回の差分では触っていない）。帯（`site-announcements.ts` の id `operating-bess-introduction`）は出ていない。本番を文言で数えるときに混ざるので書いておく。
- `/info/seminar-bess-investment-2026-10-14`: 見える文に「開催は終了しました」2 回（これまでどおり）。
- `/events`: 断り書きは「当サイトの運営団体が主催・共催・協力するイベントは…」。旧い文「主催・共催するイベント」は 0。POST の前なので、セミナーの行は無い（「11 件表示中 / 全 11 件」）。セミナーの名前は上の帯にだけ出ている。
- `/sitemap.xml`: `<loc>https://bess-net.jp/info/seminar-ai-datacenter-power-2027-01-20</loc>` が在る（`<url>` は全部で 12,712）。

## (2) 本番の確かめ（素の URL・1 回ずつ・5 秒おき）
- 15:55:34 `/info/seminar-ai-datacenter-power-2027-01-20` → **200**・`x-vercel-cache: PRERENDER`・`age: 0`。h1・開催概要の 3 行・申込みの href（utm 付き・1 本）・JSON-LD の `startDate`・上の帯は (1) と同じ。見える文の「開催は終了しました」0。
- 15:55:40 `/` → **200**・`x-vercel-cache: HIT`・`age: 2`。上の帯の文 1 回・リンク先 `/info/seminar-ai-datacenter-power-2027-01-20`。稼働中紹介の帯（「【ご案内】稼働中の…」）は HTML の中に 0。

## (3) microCMS の POST（policy-events・kind=業界）
- dry run（15:55）: 「既存あり」ではなく、12 の値（slug・title・eventDate・eventType・issuer・description・sourceUrl・status・venue・location・kind・eventTopics）が出て、「リンク先 https://bess-net.jp/info/seminar-ai-datacenter-power-2027-01-20 → HTTP 200」。総件数 179。
- 本実行 `--apply`（15:55:59 JST）: **id `coc37hftyju`**・「#106: ✓ 全 12 field 一致」・**総件数 179 → 180**（policy-events の全件。kind を問わない）。
- もう一度 dry run（書き込まない）: 「[skip] 既存あり（id=coc37hftyju・重複 POST しない）」・総件数 180。
- 入れた値は便の `scripts/post-industry-event-seminar-2027-01-20.ts` の ROW のとおり（eventTopics は「電力エネルギー」だけ・status「予定」・eventDate 2027-01-20）。

## (4) /events の件数
- **11 → 12**。
  - 前: 15:44 のローカルの build（POST の前の microCMS から作った HTML）の「11 件表示中 / 全 11 件」。本番の `/events` は書き込みの前に開いていない（#127。書き込む先の一覧を先に開くと旧い取得結果が残りうるため）。
  - 後: 16:04:22 本番 `/events` → 200・`x-vercel-cache: PRERENDER`・`age: 0`。「12 件表示中 / 全 12 件」・ItemList の `numberOfItems` 12。
- 「【無料オンラインセミナー】AIデータセンターの電力・調達セミナー」は 2 か所に出る:
  - 一覧の行。リンク先は `https://bess-net.jp/info/seminar-ai-datacenter-power-2027-01-20`（在るはず＝在る）。
  - 上の「🎯 直近の主要イベント（60日以内）」の欄（2027-01-20 (水)・オンライン（Zoom））。この欄はもともと題名だけでリンクを持たない作り。
- 断り書きは「主催・共催・協力するイベント」。

## (5) IndexNow
- 16:04:43 に 2 URL（`reports/seminar-announcement-2027-01-20.indexnow-urls.txt`: `/info/seminar-ai-datacenter-power-2027-01-20`・`/events`）を `--urls … --apply --log=reports/seminar-announcement-2027-01-20.indexnow.json` で 1 回。先に dry run で 2 件を確かめた。本番の鍵のファイル HTTP 200・中身一致、1〜2 件目 HTTP 200（受理）。鍵は先頭 4 文字だけ（`605d…`）。

## 残したもの・申告
- 一時物は scratchpad（リポジトリの外）の `sm1228/` に作った（build のログ・確かめの script・本番の HTML の写し・POST のログ）。消していない。
- 30 分後の確かめはユウ（CC は待っていない）。
- 更新履歴・訂正履歴には足していない（便のとおり）。

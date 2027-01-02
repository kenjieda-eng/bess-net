# 県別の蓄電所一覧便 — 都道府県別の蓄電所のページを足した（コードのみ・2027-01-02・CC）

依頼: `県別の蓄電所一覧便_都道府県別の蓄電所のページを足す_コードのみ_Claude_Code投入_2027-01-02起草_ユウ.md`（sha256 先頭 16 桁 `c4b3519870edf2a4`）。
`_QUEUE.md` の GO は 1/2 20:34（EDAさん 20:33「Goよろしくお願いいたします」）。

## 結論
- 差分 13 ファイルは、手を入れずにそのまま当てた。commit `050e122` を 21:03:11 に push した。
- 県のページは 45（蓄電所のある県）。入口 `/projects/prefecture` は 47 都道府県で、リンク 45・「掲載なし」2（山梨県・高知県）。
- 軸 3: `県のページ 45・行の合計 329・決まっていないもの 2・全件 331`。全件は `/projects` の掲載件数 331 と同じ。
- microCMS への書き込みは 0（GET だけ）。site-history N22 の date は `2027-01-02` のまま（実行日＝本番に出る日が 1/2）。
- Vercel の build `CQWzCT` は 21:03:13 に始まり 21:10:29 に success（`/build-info.json` の builtAt 21:06:14）。本番を素の URL で 1 回ずつ見て（21:11:55〜21:12:25）、ローカルと同じだった。
- IndexNow: `/projects/prefecture` と県のページ 45 の計 46 URL を 21:12:36 に 1 回送り、HTTP 200（受理）。

## ■0 申告
- 開始: 2027-01-02 20:53（JST）。PC の日付と時刻は 2027-01-02 20:53:33。
- `git log -1`: `fde8fc7`（計測の取得便その 5）。origin/main と同じ。
- 作業ツリー: この便の前からの変更（`scripts/experimental/operators/alias-expansion-report.json`・`src/data/substations/*.json`）と追跡外のファイルがある。どれも commit に入れていない。
- 依頼の sha256 先頭 16 桁 `c4b3519870edf2a4`・差分 `f21bfb3f46beda87`（13 ファイル）。どちらも依頼どおり。
- N22 の date: 差分の `2027-01-02` のまま。1/2 の 21:03 に push して、本番に出るのも 1/2 なので、直す必要が無かった。

## ■1 当てる
- `git apply --check` は 13 ファイルとも通った。`git apply` のあと、ステージした差分に差分のファイルが逆向きで当たること（`git apply --check -R --cached`）を確かめた＝中身は差分と同じ。
- 手の直しは 0。軸 3 のスクリプトも合わせる必要が無かった（HTML の置き場所は想定どおり `.next/server/app/projects/prefecture/<県>.html`・`projects/prefecture.html`）。

## ■2 検査（ビルドの前）
| 検査 | 結果 |
|---|---|
| `npm run type-check` | 終了コード 0（エラー 0。手元には生成物があるので、ユウのコンテナの TS2307 は出ない） |
| `npm run verify:projects-pref`（軸 1・2） | ok（検査 60） |
| `npm run verify:projects-list` | ok（軸 1・2） |
| `npm run verify:site-history` | ok（検査 1,182 件・項目 79 件・最新 2027-01-02・0 日前） |
| `npx tsx scripts/verify-contact-links.ts --strict` | ok |

## ■3 build と、ビルドの HTML の検査
- build（prebuild つき・`.env.local` を値を出さずに読み込み・`NEXT_PUBLIC_GA_ID=G-TEST000000`）: 20:54:39 に始めて 20:59:29 に終わった。終了コード 0。静的なページは 5,798。
  - ログに 429・rate limit・取得の失敗・★WARN は無い（eic-data は 725 成功・0 失敗）。
  - ルートの表では `/projects/prefecture` が ○（静的）、`/projects/prefecture/[prefecture]` が ●（事前生成）で、北海道・青森県・岩手県と「+42 more paths」＝45。
- 軸 3: `npx tsx scripts/verify-projects-pref.ts --html .next/server/app`
  - `[verify:projects-pref] 軸 3: 県のページ 45・行の合計 329・決まっていないもの 2・全件 331`
  - `[verify:projects-pref] ok（検査 655・軸 1・2・3）`
- `npx tsx scripts/verify-projects-list.ts --html .next/server/app`: ok。表 4・行 331・data-list-total 331（/projects の表と件数は前と同じ）。
- `npx tsx scripts/verify-contact-links.ts --html .next/server/app --strict`: ok（5,792 ページ・リンク 6,442 本が全部 UTM つき）。
  - campaign `projects_pref` は 12 ページにある。県のページの「調査中（出力 0 MW か容量 0 MWh）」の注記の中の「編集部」のリンクで、調査中の行がある県だけに出る作り。

### 県のページの数と、件数の多い県 5 つ
- 県のページ 45。行の合計 329。
- 件数の多い県: 北海道 22・福岡県 20・熊本県 18・群馬県 17・静岡県 17。

## ■3-4 ローカルで見たこと（`next start`・ダミーの GA ID）
- `/projects/prefecture` は 200。リンクは 45 本、「掲載なし」は 2（山梨県・高知県）で、合わせて 47。
- 県のページ 45 を全部 curl で開いた。どれも 200。
  - `<title>` は全部「◯◯の蓄電所一覧（系統用蓄電池 N件） | 蓄電所ネット」の形。title の N と h1 の N は 45 ページとも同じ。
  - canonical は全部 `https://bess-net.jp/projects/prefecture/<県を符号化したもの>`（自分の URL）。
  - h1 の件数を数えるときは、React の `<!-- -->` を剥がしてから数えた（鉄則 #5）。
- 404 の 3 つ: `/projects/prefecture/山梨県`（掲載なし）・`/projects/prefecture/関西`・`/projects/prefecture/hokkaido` は、どれも 404。
- 幅 390（内蔵ブラウザで 390×844）で北海道（22 件・いちばん多い）を開いた: `document.documentElement.scrollWidth` は 390。右にはみ出す要素は 0。表の見出し（thead）は消え、行は 1 件ずつのカードに折り返す（画面でも確かめた）。
- `/projects`: 表の下に「都道府県から探す」がある。県へのリンクは 45 本で、県のページの集合と同じ。入口へのリンク（都道府県別の一覧 →）もある。
  - 絞り込み: 地域で「北海道（22）」を選ぶと「該当 22 件（全 331 件中）｜合計出力 835.0 MW（22 件分）｜合計容量 2,591.3 MWh（21 件分）」になり、URL は `?pref=北海道`、CSV のボタンは「22 件」。北海道のページの要約（22 件・835.0 MW・2,591.3 MWh）と同じ。
- `/projects/kita-toyotomi-bess`（北海道の 1 件）: パンくずが「トップ / 蓄電所一覧 / 北海道」で、北海道が県のページへのリンクになっている。
- `/grid/prefecture/北海道`・`福岡県`・`兵庫県`: 「この県の蓄電所案件 N件 → プロジェクトDB」の行き先が県のページで、N（22・20・10）は県のページの件数と同じ。旧い `/projects?pref=` のリンクは残っていない。
- `/sitemap.xml`: `/projects/prefecture` と、県のページ 45（集合が県のページと同じ）がある。
- `/milestones`: N22「都道府県別の蓄電所一覧を公開」と `/projects/prefecture` へのリンクがある。

## 負荷の見積り（鉄則 #4）
- 県のページ 45＋入口 1 は、どれも `getAllProjects()`（`/projects` と同じ問い合わせ・上限 100 件ずつのページ送り）を revalidate 600 で読む。問い合わせが同じなので、fetch のキャッシュは `/projects` と共有される。
- 共有が効かないとしても、46 ページ × 5 回（GET の全件は一覧除外の前なので 400 件台・`MICROCMS_PAGE_LIMIT` 100）÷ 10 分＝約 23 回／分。5,000 回／分の線よりずっと小さい（ページ数は 100 未満＝SSR＋ISR の範囲）。
- 気づいたこと（直していない）: 県のページは `getAllProjects()` を try で囲んでいない。事前生成の 45 ページは ISR の再生成が失敗しても古いページが出るので 500 にはならない。事前生成されていない県（いまは山梨県・高知県）を実行時に初めて開いたときに 429 が返ると、500 になりうる。`/projects` は try で囲んでいる。直すかどうかはユウに任せる。

## ■4 commit・push・デプロイ
- commit `050e122`（差分の 13 ファイルだけ・ステージした中身は差分と同じ）。push は 21:03:11。
- GitHub の commit status で待った（本番は短い間隔で見に行っていない）: Vercel の build `CQWzCT` 21:03:13 → success 21:10:29。
- この報告と IndexNow の一覧・記録は、デプロイのあとに別の commit（docs）で push した（お役立ちサイト便 `f27b044`＋`9978b77` と同じ分け方）。依頼の「push は 1 回」とは違い、push は 2 回になった。コードの push は 1 回。

## 本番（デプロイの直後・素の URL・1 回ずつ・21:11:55〜21:12:25）
`/build-info.json`: `dateJst 2027-01-02`・`builtAt 2027-01-02T21:06:14+09:00`（このデプロイ）。

| URL | HTTP | x-vercel-cache / age | 見たこと |
|---|---|---|---|
| 県のページ 45 | 全部 200 | 全部 PRERENDER | title の N＝h1 の N＝表の行の数（45 ページとも）・行の合計 329・件数の多い 5 県はローカルと同じ |
| `/projects/prefecture` | 200 | PRERENDER / 0 | リンク 45・掲載なし 2（山梨県・高知県） |
| `/projects` | 200 | PRERENDER / 0 | 「都道府県から探す」あり・県へのリンク 45（県のページの集合と同じ）・data-list-total 331 |
| `/projects/prefecture/山梨県`・`関西`・`hokkaido` | 404・404・404 | MISS / 0 | 想定どおり 404 |
| `/grid/prefecture/北海道` | 200 | PRERENDER / 0 | 「この県の蓄電所案件 22件」が `/projects/prefecture/北海道` へ・旧い `?pref=` のリンク 0 |
| `/projects/kita-toyotomi-bess` | 200 | PRERENDER / 0 | パンくずの「北海道」が県のページへのリンク |
| `/sitemap.xml` | 200 | PRERENDER / 0 | `/projects/prefecture` と県のページ 45 |
| `/milestones` | 200 | PRERENDER / 0 | N22「都道府県別の蓄電所一覧を公開」 |

- どれも新しい内容で、TTL 内の旧い内容は無かった。40 分のあとの本番の確認はユウ。

## IndexNow
- 一覧: `reports/projects-prefecture-pages-2027-01.indexnow-urls.txt`（`/projects/prefecture` と県のページ 45 の計 46 URL・県は符号化した形＝canonical と同じ）。
- dry run: 送る URL 46 件（変電所の詳細 0・noindex 0 を外した）。
- 本実行（21:12:36）: 本番の鍵のファイルは HTTP 200・中身一致。1〜46 件目 HTTP 200（受理）。記録 `reports/projects-prefecture-pages-2027-01.indexnow.json`。鍵は先頭 4 文字（`605d…`）だけ。
- `/projects`・`/grid/…`・`/projects/<slug>`・`/sitemap.xml`・`/milestones` は、依頼の範囲（入口と県のページ）の外なので送っていない。

## 申告
- microCMS: GET だけ（build と `next start` の描画）。POST・PATCH・PUT・DELETE は 0。
- 書き込み対象の URL を書く前に開く（#127）は当てはまらない（この便は microCMS に書かない）。
- 一時物: ローカルの確かめに使ったスクリプトとログ（`local_check.py`・`local_check2.py`・build.log など）は、リポの外の scratchpad（`pp0102/`）に置いた。消していない。
- `next start`（ポート 3111）は自分で起動したもので、確かめのあと止めた。
- 内蔵ブラウザで開いたのは localhost だけ。幅 390 の指定は確かめのあと戻した。

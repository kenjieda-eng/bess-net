# 計測の自動取得 — サーチコンソール・GA4・Bing Webmaster を読むだけの API で取るスクリプト（2026-11-29）

サイトのページ・microCMS・Vercel の設定は変えていない。リポの変更は、スクリプト 1 本（`scripts/metrics/fetch-search-metrics.ts`）と、開発用の依存 1 つ（`google-auth-library` 11.3.4・`package.json` と lockfile）だけ。取った数字はリポの外（OneDrive）に置いた。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\計測の自動取得便_サーチコンソール・GA4・Bingを読むだけで取る仕組み_PCで動かす_Claude_Code投入_2026-11-29起草_ユウ.md`（5,070 バイト・sha256 の先頭 16 桁 `dd323cab78e185e9`＝`_QUEUE.md` と一致） |
| 前提の手順 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\02_計画・運営\計測_自動取得\EDAさんの設定手順_2026-11-29_ユウ.md`（EDAさんが済ませた） |
| 開始 | 2026-11-29 17:48 JST・HEAD `45133e0` |
| `_QUEUE.md` | 146 行（GO: ユウ 11/29 17:48・EDAさん 17:47「４行コピペして、BINGAPIもいれた」） |
| 停止条件 | rm 系 0・push --force 0・.env の内容の表示 0（読み込みのみ）・鍵の中身の表示 0・書く API の呼び出し 0 |

## (1) 使った API と参照の公式ドキュメント

| 取り先 | API（読むだけ） | 公式ドキュメント（2026-11-29 に素の curl で HTTP 200・title と方法の名前を確かめた） |
|---|---|---|
| サーチコンソール | Search Console API `searchAnalytics.query`（POST `…/webmasters/v3/sites/{site}/searchAnalytics/query`）・スコープ `webmasters.readonly` | https://developers.google.com/webmaster-tools/v1/searchanalytics/query（「Search Analytics: query」） |
| GA4 | Analytics Data API `properties.runReport`（v1beta）・スコープ `analytics.readonly` | https://developers.google.com/analytics/devguides/reporting/data/v1/rest/v1beta/properties/runReport（「Method: properties.runReport」）・ディメンションと指標 https://developers.google.com/analytics/devguides/reporting/data/v1/api-schema（`sessionManualSource`・`pagePathPlusQueryString`・`screenPageViews` がある） |
| Bing Webmaster | JSON の API `GetPageStats`・`GetQueryStats`（GET `https://ssl.bing.com/webmaster/api.svc/json/…`） | https://learn.microsoft.com/en-us/dotnet/api/microsoft.bing.webmaster.api.interfaces.iwebmasterapi（「IWebmasterApi Interface」・2 つの方法が載る） |
| 認証 | `google-auth-library`（Google 公式の Node.js 版）の `JWT`（サービスアカウント） | https://github.com/googleapis/google-cloud-node-core/tree/main/packages/google-auth-library-nodejs |

- **依存**: `google-auth-library` を開発用の依存（`devDependencies`）に、版を固定（`11.3.4`・npm の公開 2026-11-09）で足した。`googleapis`（大きい）や `@google-analytics/data` は入れず、認証だけを公式のライブラリで行い、2 つの REST の API を呼ぶ形にした。lockfile は足すだけ（消えた行 0）。
- 書く API（サイトマップの送信・プロパティの設定など）は呼んでいない。Bing は GET の 2 つだけ。

## (2) 作ったもの・使い方・取得の結果

- **スクリプト**: `scripts/metrics/fetch-search-metrics.ts`
- **使い方**: `set -a && . ./.env.local && set +a && npx tsx scripts/metrics/fetch-search-metrics.ts --from 2026-10-31 --to 2026-11-26 --compare`（`--compare` で直前の同じ長さの期間も取る・`--only=gsc,ga4,bing` で一部だけ）。
- **環境変数**: `GSC_GA4_SA_KEY_FILE`・`GA4_PROPERTY_ID`・`GSC_SITE_URL`・`BING_WEBMASTER_API_KEY`（EDAさんが `.env.local` に入れた 4 つ）。任意で `BING_SITE_URL`（省略時 `https://bess-net.jp/`）・`METRICS_OUT_DIR`（省略時 `…\蓄電所ネット\02_計画・運営\計測_自動取得`。リポの中を指すと止まる）。
- **出力**: `<METRICS_OUT_DIR>\<取得日 JST>\<from>_<to>\`（前の期間は `prev_<from>_<to>\`）に CSV（UTF-8・BOM つき＝Excel で開ける）と JSON、`summary.json`。
  - GSC: `gsc-page`（ページ別・行の上限 25,000 ごとに分けて全部）・`gsc-page-query`（ページ＋クエリの上位 1,000 行）。合計はディメンションなしの問い合わせで取る（ページ別の足し算ではない）。検索タイプは web。呼ぶ間は 1 秒あける。
  - GA4: `ga4-acquisition`（`sessionDefaultChannelGroup` × `sessionManualSource`・セッション・ユーザー・エンゲージメントのあったセッション・エンゲージメント率・エンゲージメントの時間）・`ga4-pages`（`pagePath` 別の表示回数とユーザー）・`ga4-projects-list`（`pagePathPlusQueryString` が `/projects` で始まる行）と、その要約（「?」の付かない `/projects` だけの表示回数＝11/22 の決まり A）。
  - Bing: `bing-page`・`bing-query`（期間に入る週の行。API が返した全行の数も summary に）。
- 失敗したら、その取り先だけ止めて `summary.json` の `errors` に書く（ほかの方法で取りに行かない）。エラーの文からは API キー・鍵・サービスアカウントのメールを消す。

**試しの取得**（直近 7 日 2026-11-20〜11-26・17:52〜17:53）: 3 つとも取れた。

| 取り先 | 行数 | 合計 |
|---|---|---|
| GSC | ページ 2,815・ページ＋クエリ 1,000 | クリック 732・表示回数 38,456・CTR 1.90%・平均掲載順位 8.66 |
| GA4 | 獲得 27・ページ 1,575 | セッション 2,867・ユーザー 2,255・エンゲージのあったセッション 1,572・表示回数 5,873。`/projects` の表示回数 578（「?」なし 350・「?」つき 228） |
| Bing | API の全行 ページ 300・クエリ 400／期間に入る行 100・100 | ページ: クリック 340・表示 7,263／クエリ: クリック 84・表示 1,482 |

**本番の期間**（2026-10-31〜11-26＝27 日と、前の 2026-10-04〜10-30・17:54）: 3 つとも取れた（終了コード 0）。

| 取り先 | 10/31〜11/26 | 10/04〜10/30（前の期間） |
|---|---|---|
| GSC クリック／表示回数 | **2,985／120,831**（CTR 2.47%・平均掲載順位 8.33・ページ 5,144 行） | 2,413／83,302（CTR 2.90%・平均掲載順位 7.84・ページ 4,770 行） |
| GA4 セッション／ユーザー | **13,020／9,649**（エンゲージ 6,176・表示回数 26,724・ページ 4,313 行） | 11,853／8,300（エンゲージ 5,946・表示回数 24,006・ページ 3,197 行） |
| GA4 `/projects` の表示回数 | 1,929（「?」なし **1,682**・「?」つき 247） | 1,756（「?」なし 1,754・「?」つき 2） |
| Bing（期間に入る週） | ページ 300 行（クリック 971・表示 19,500）／クエリ 300 行（クリック 226・表示 3,442） | **0 行**（API がその週を返さない＝(4)） |

- 出力: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\02_計画・運営\計測_自動取得\2026-11-29\`（`2026-11-20_2026-11-26\`・`2026-10-31_2026-11-26\`・`prev_2026-10-04_2026-10-30\`。ファイル 48 本）。

## (3) 鍵がリポ・報告・ログに出ていないことの確かめ

- `.env.local` は gitignore 済み。鍵のファイル（`C:\Users\kenji\secrets\`）はリポの外。出力の場所もリポの外（スクリプトが確かめる）。
- 値を出さずに照らした: **Bing の API キー・鍵の private_key の一部・private_key_id・サービスアカウントのメール**のどれも、出力の 48 ファイルと、リポの変更・新しいファイル（`package.json`・lockfile・スクリプト）に **0 回**。この報告と、実行の画面の出力にも出していない（Bing の URL は表示の前に `apikey` を伏せた）。
- 環境変数は「値あり／空／無い」だけを確かめ、値は表示していない（4 つとも値あり・`GSC_SITE_URL` はドメインの形・`GA4_PROPERTY_ID` は数字だけ）。
- 申告: 鍵のファイルの中身は、スクリプトが認証のために読む（`type` が `service_account` であることを確かめ、メールと秘密鍵の 2 つだけを `JWT` に渡す）。上の照らし合わせのためにも、CC の照合用の Python が鍵を読んだ（照らすためだけで、どこにも表示・保存していない）。EDAさん向けの手順にある「鍵の中身はユウも CC も見ません」は、画面に出さないという意味では守っているが、プログラムとしては読んでいる。
- `git status`: リポの変更は `package.json`・`package-lock.json`・`scripts/metrics/`（と、前からある変電所のデータと `alias-expansion-report.json`。どちらもこの便では commit しない）。

## (4) 申告・気づき

- サイトのビルドとは関係しない: `scripts/metrics/` は `prebuild` から呼ばれない（`package.json` の prebuild に無い）。`npm run build` は `BUILD EXIT 0`（足した依存とスクリプトで型の検査が通る）。
- **Bing の API の制限**（2026-11-29 に返った形）: どちらも**週ごとの区切り**で、**1 週あたり上位 100 行**。GetPageStats は 3 週（2026-11-06・11-13・11-20）、GetQueryStats は 4 週（＋11-27）。期間を渡す引数は無く、それより前の週は返らない。だから前の期間（10/04〜10/30）の Bing は 0 行。週の日付は UTC の 0 時（JST の日付で数えた）で、その週が日付の前の 7 日か後の 7 日かは、ドキュメントに書かれていない（本番の期間には 11-06・11-13・11-20 の 3 週を入れた）。月次で比べるなら、毎週取って貯める運用が要る。
- **GSC**: ページ＋クエリは便のとおり上位 1,000 行で止めている（全部ではない）。データは数日遅れで入るので、直近 2〜3 日は小さく出ることがある。
- **GA4**: `/projects` の「?」つきの表示回数は、前の期間 2 → 今の期間 247 に増えた（11/22 前後の一覧の絞り込みの URL と見られる）。
- 依存の版: `google-auth-library` 11 では、`GoogleAuth` に鍵のパス（`keyFile`）や `credentials` を渡す書き方が非推奨で、実行すると警告が出た（「外から来た種類の分からない鍵」を読むおそれ）。推奨の形（`JWT` を直接作る）に替え、警告は消えた。
- npm の install の後に `npm audit` の既存の指摘の案内が出た（この便で増えたものかは見ていない・直していない）。
- 一時物: scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\met1129\` と `scratchpad\bing_dates.ts`）。ドキュメントの確かめの 1 回目で、Git Bash の `/tmp/doc.html` に 1 本保存した（scratchpad の外・消していない）。どれも消していない。
- IndexNow は送っていない（サイトのページの変更が無い）。

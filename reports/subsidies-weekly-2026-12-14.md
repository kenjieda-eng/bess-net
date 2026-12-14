# 補助金 月曜定例 12-14 — 青森県（公募終了＝受付終了の記録）と仙台市（公募中・締切 12/24）の実在の制度を新規に掲載（12-07 便の第 2 版・2026-12-14・CC・`_QUEUE.md` 195 行）

microCMS の書込は `subsidies` の **POST 2**（PATCH・DELETE・PUT・スキーマ変更 0・ほかの API 0）。webhook は止めていない（書込 2）。
訂正履歴は足していない（便 ■3＝新しい掲載）。`subsidies-excluded.ts` の 2 件はそのまま（reason への 1 文も足していない）。

## (0) 読んだもの・実行

- 便: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\補助金便_月曜定例12-14_青森県は公募終了を反映_仙台市の実在の制度を新規に載せる_12-07便の第2版_POST2_Claude_Code投入_2026-12-14起草_ユウ.md`
  - 30,273 バイト・最終更新 2026-12-14 12:02 JST・sha256 の先頭 16 桁 `e5f9780f9845ba64`（`_QUEUE.md` と一致）
- 入力 JSON: 同じフォルダの `subsidies-import-2026-12-14_月曜定例_青森県は公募終了_仙台市_一次照合済み_ユウ.json`
  - 15,237 バイト・sha256 `440fdde102d750be2ad96ccbd2a2141b7df351dde67b0f806f825bddfc0d193e`（便の値・`_QUEUE.md` と一致）
  - リポへのコピー `scripts/subsidies-import-2026-12-14.json` も同じ sha256（中身は変えていない＝(6)）。
  - 12-07 の便と JSON は使っていない。
- GO: `_QUEUE.md` 195 行（GO: ユウ 12/14 17:01・EDAさん 16:38「進めて」）。
- 実行: 2026-12-14（JST）。
  - main の HEAD は `bbcaf26`（origin/main と同じ）。
  - 一次の取り直し 18:15:20〜18:15:31。
  - slug の不在確認 18:1x。dry run 18:16。本実行 18:16:59〜18:17:04。
  - ビルド 18:17:54〜18:22:26。push 18:24:37。
- commit `8c17b83`（入力 JSON・台帳・`subsidies.json`）・この報告は別の commit。

## (1) 一次の取り直し（素の curl・1 本ずつ・5 秒あけて・ブラウザのふりをする UA なし）

| | URL | 取得（JST） | HTTP・バイト・sha256 | 確かめたこと |
|---|---|---|---|---|
| (a) | https://www.pref.aomori.lg.jp/soshiki/sangyo/chikikigyo/r8_jigyou_taiyoukou_hojo.html | 18:15:20 | 200・16,069・`a76f98e091578d64…`（**§1-1 と同じ**）・Last-Modified 2026-12-11 09:00:03 GMT | 「公募期間は、令和8年12月11日(金)をもって終了しました。」1 回・h1「【公募終了】事業用自家消費型太陽光発電設備等導入支援事業費補助金」・「上限530万円」1 回・「(1)設備導入に要する経費の1/3」1 回・「更新日付：2026年12月11日」1 回・「予算に達」0 回 |
| (b) | https://www.pref.aomori.lg.jp/release/2026/80572.html | 18:15:25 | 200・12,176・`7770918e333b8602…`（**§1-1 と同じ**） | 「令和8年5月11日(月)～令和8年12月11日(金)」1 回・「・530万円」1 回・「公開日:2026年5月11日」1 回 |
| (c) | https://www.city.sendai.jp/ondanka/jigyosha/actionprogram/hojokin/pv.html | 18:15:31 | 200・30,553・`b4c7a821a2d84858…`（**§1-2 と同じ**）・Last-Modified 2026-10-14 10:10:15 GMT | 「令和8年4月1日（水曜日）から令和8年12月24日（木曜日）まで」1 回・「補助率：補助対象経費の3分の1以内」1 回・「補助上限：100万円」1 回・「予算残額見込：1,100万円（9月10日時点）」1 回（時点は 9/10 のまま）・「更新日：2026年9月10日」1 回・「予算に達した」0 回 |

- 3 本とも sha256 が便の §1 と同じ → 逐語の突き合わせは省けるが、上の語は数えた。
- **(c) の「受付を終了」1 回は、この制度のものではない**:
  - 左の案内（`tmp_lnavi_cnt`）にある別の補助金へのリンク「仙台市温室効果ガス削減設備導入支援補助金【令和8年度の申請受付を終了しました】」の文（173 行目）。
  - `_QUEUE.md` の行の注記どおり → 手順 3 (c) で止めていない。
- 一時物（ページと応答ヘッダ）: `C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\sb1214\`（`p1`〜`p3` の `.html`・`.hdr`）。

## (2) 台帳（`src/data/source-documents.json`・POST の前に登録）

623 → 626 件。3 件とも checked_on `2026-12-14`、note に取得時刻・HTTP・バイト数・sha256 の全桁。

| # | name | publisher | url | title_verbatim | used_in |
|---|---|---|---|---|---|
| 1 | 【公募終了】「事業用自家消費型太陽光発電設備等導入支援事業費補助金」実施のお知らせ | 青森県 | …/soshiki/sangyo/chikikigyo/r8_jigyou_taiyoukou_hojo.html | 【公募終了】「事業用自家消費型太陽光発電設備等導入支援事業費補助金」実施のお知らせ - 青森県庁ホームページ | subsidies/aomori-jigyou-taiyoukou-hojo-2026.body |
| 2 | 「青森県事業用自家消費型太陽光発電設備等導入支援事業費補助金」の 公募を開始します | 青森県 | …/release/2026/80572.html | 「青森県事業用自家消費型太陽光発電設備等導入支援事業費補助金」の 公募を開始します｜青森県庁ウェブサイト Aomori Prefectural Government | 同上 |
| 3 | 仙台市事業所用太陽光発電システム導入支援補助金【令和8年度申請受付開始】 | 仙台市 | https://www.city.sendai.jp/ondanka/jigyosha/actionprogram/hojokin/pv.html | 仙台市事業所用太陽光発電システム導入支援補助金【令和8年度申請受付開始】｜仙台市 | subsidies/sendai-city-jigyousho-pv-hojo-2026.body |

- name は `<title>` から「 - 青森県庁ホームページ」「｜青森県庁ウェブサイト Aomori Prefectural Government」「｜仙台市」を除いたもの。
- 「の 公募」の半角空白は `<title>`／`<h1>` のとおり。
- `npm run verify:source-names:src`: `ok 台帳に無い資料名: 0 種`（台帳 626 件）。

## (3) POST（slug の不在・dry run・本実行・全 field 照合）

slug の不在（GET `filters=slug[equals]…`・`fields=id,slug`）:
- 2 slug とも `totalCount 0`。
- microCMS の総件数 99（非表示の分を含む）。
- `src/data/subsidies.json`（78 件）にも 2 slug とも無い。

```
[dry run 18:16]
[import-subsidies] subsidies 現在件数: 99
[import-subsidies] mode=DRY-RUN  入力=2件  処理対象=2件
  [dry-run] POST aomori-jigyou-taiyoukou-hojo-2026 [受付終了] 令和8年度 青森県 事業用自家消費型太陽光発電設備等導入支援事業費補助金
  [dry-run] POST sendai-city-jigyousho-pv-hojo-2026 [公募中] 令和8年度 仙台市事業所用太陽光発電システム導入支援補助金
[done] ok=2  skip=0  err=0

[本実行 18:16:59〜18:17:04・--apply は 1 回だけ]
[import-subsidies] subsidies 現在件数: 99
[import-subsidies] mode=EXECUTE  入力=2件  処理対象=2件
  [ok] aomori-jigyou-taiyoukou-hojo-2026 — created id=peov9j70la
  [get照合] aomori-jigyou-taiyoukou-hojo-2026: PASS
  [ok] sendai-city-jigyousho-pv-hojo-2026 — created id=mien3cx1f
  [get照合] sendai-city-jigyousho-pv-hojo-2026: PASS
[done] ok=2  skip=0  err=0
[subsidies 総件数] 投入前=99  投入後=101  差分=+2
```

- `--skip 1` は使っていない（2 件とも載せた）。
- dry run の前に、`precompute-subsidies.ts` の `parseDeadline` をそのまま写して入力の deadline を通した:
  - 青森: `{"is_rolling":false,"deadline_iso":"2026-12-11"}`。
  - 仙台: `{"is_rolling":false,"deadline_iso":"2026-12-24"}`。
  - 長崎市（`nagasaki-city-bess-2026`・`deadline_iso 2026-11-30`・`is_rolling false`・`no_schedule false`）と同じ型。

全 field 照合（slug で GET・送った 14 field・`_note` は送っていない・body は生の文字列でも一致したので `plain()` は不要だった）:

| field | 青森（peov9j70la・publishedAt 2026-12-14T09:17:01.991Z） | 仙台（mien3cx1f・publishedAt 2026-12-14T09:17:03.283Z） |
|---|---|---|
| slug | 一致（生）33 字 | 一致（生）34 字 |
| name | 一致（生）36 字 | 一致（生）29 字 |
| organization | 一致（生）17 字 | 一致（生）16 字 |
| category | 一致 `["蓄電池","再エネ統合"]` | 一致 `["蓄電池","再エネ統合"]` |
| status | 一致 `["受付終了"]` | 一致 `["公募中"]` |
| subsidyRate | 一致（生）203 字 | 一致（生）120 字 |
| upperLimit | 一致（生）23 字 | 一致（生）28 字 |
| targetEntity | 一致（生）58 字 | 一致（生）139 字 |
| applicationStart | 一致（生）14 字 | 一致（生）13 字 |
| deadline | 一致（生）109 字 | 一致（生）65 字 |
| fiscalYear | 一致（生）13 字 | 一致（生）13 字 |
| sourceUrl | 一致（生）85 字 | 一致（生）73 字 |
| scheme | 一致（生）465 字 | 一致（生）410 字 |
| body | 一致（生）1,713 字 | 一致（生）1,414 字 |
| 送っていない欄（system 以外） | なし | なし |

不一致 0（28/28）。

## (4) `src/data/subsidies.json` の diff（`npm run build` の prebuild で作り直したもの）

`git diff --stat`: `src/data/subsidies.json | 80 +++…`（1 hunk・追加 80 行・削除 0 行）。先頭に 2 件が入った（`orders: -publishedAt` の順）。

```diff
diff --git a/src/data/subsidies.json b/src/data/subsidies.json
index f9bdc09..94d059c 100644
--- a/src/data/subsidies.json
+++ b/src/data/subsidies.json
@@ -1,4 +1,84 @@
 [
+  {
+    "id": "mien3cx1f",
+    "slug": "sendai-city-jigyousho-pv-hojo-2026",
+    "name": "令和8年度 仙台市事業所用太陽光発電システム導入支援補助金",
+    "organization": "仙台市 環境局 脱炭素経営推進課",
+    "category": [
+      "蓄電池",
+      "再エネ統合"
+    ],
+    "status": [
+      "公募中"
+    ],
+    "subsidyRate_raw": "定置用蓄電池：補助対象経費の1/3（3分の1）以内。ただし家庭用15.5万円/kWh・業務用19万円/kWh（工事費込み・税抜き）の3分の1を上限／太陽光発電システム：出力1kWあたり5万円（補助対象経費に対して補助金の額が上回らないこと）",
+    "subsidyRate_max_pct": 33.33333333333333,
+    "upperLimit_raw": "定置用蓄電池：100万円／太陽光発電システム：250万円",
+    "targetEntity_raw": "中小企業者、事業協同組合若しくは協業組合、医療法人、社会福祉法人、学校法人、新規創業者（仙台市内に事業所、工場、店舗等を設置している、又は新たに設置しようとする者で、温室効果ガス削減アクションプログラム制度に参加する者。要綱第4条および第5条、別表第2すべての項目を満たすこと）",
+    "applicationStart": "令和8年4月1日（水曜日）",
+    "start_iso": "2026-04-01",
+    "deadline_raw": "令和8年12月24日（木曜日）（交付申請書類提出期限。予算額1,500万円・予算残額見込1,100万円〔令和8年9月10日時点〕）",
+    "deadline_iso": "2026-12-24",
+    "is_rolling": false,
+    "no_schedule": false,
+    "fiscalYear": "令和8年度（2026年度）",
+    "sourceUrl": "https://www.city.sendai.jp/ondanka/jigyosha/actionprogram/hojokin/pv.html",
+    "updatedAt": "2026-12-14T09:17:03.283Z",
+    "scheme": "仙台市が、「仙台市地球温暖化対策等の推進に関する条例」に基づき事業者と市が協働して温室効果ガスの排出削減に取り組む一環として、「温室効果ガス削減アクションプログラム」に参加する中小企業者等向けに、自家消費型太陽光発電システムの導入にかかる費用の一部を補助する制度。定置用蓄電池は本申請で導入する太陽光発電システムと同時に導入する場合に対象で、補助率は補助対象経費の3分の1以内（上限100万円。家庭用15.5万円/kWh・業務用19万円/kWh〔工事費込み・税抜き〕の3分の1を上限）。太陽光発電システムは出力1kWあたり5万円（上限250万円）で、未使用品の購入のほかリース、PPAによる導入も対象。工事契約及び工事着手前の申請が必要。申請受付期間は令和8年4月1日から12月24日までで、予算額1,500万円（予算残額見込1,100万円・9月10日時点）。県等の補助金との併用が可能（交付される場合は相当額を控除）。",
+    "applicable_prefs": [
+      "宮城"
+    ],
+    "applicable_use_cases": [
+      "self_consumption",
+      "industrial"
+    ],
+    "applicable_entities": [
+      "corporate"
+    ],
+    "kind": [
+      "subsidy"
+    ]
+  },
+  {
+    "id": "peov9j70la",
+    "slug": "aomori-jigyou-taiyoukou-hojo-2026",
+    "name": "令和8年度 青森県 事業用自家消費型太陽光発電設備等導入支援事業費補助金",
+    "organization": "青森県 経済産業部 地域企業支援課",
+    "category": [
+      "蓄電池",
+      "再エネ統合"
+    ],
+    "status": [
+      "受付終了"
+    ],
+    "subsidyRate_raw": "蓄電池（太陽光発電設備に付帯する設備に限る）：(1)設備導入に要する経費の1/3 と (2)蓄電池容量×14.1万円/kWh（容量20kWh以下）又は×16.0万円/kWh（20kWh超）の1/3 のいずれか小さい方（工事費込み・税抜き）／太陽光発電設備（自家消費型に限る）：出力（太陽光パネル又はパワーコンディショナーのいずれか小さい方）×5万円/kW（中小企業者）・×2.5万円/kW（中小企業者以外）",
+    "subsidyRate_max_pct": 33.33333333333333,
+    "upperLimit_raw": "蓄電池：530万円／太陽光発電設備：500万円",
+    "targetEntity_raw": "県内中小企業者・県内事業協同組合等（事業協同組合、企業組合、協業組合）・県内大企業（県内に本社又は事業所を有する者）",
+    "applicationStart": "令和8年5月11日（月曜日）",
+    "start_iso": "2026-05-11",
+    "deadline_raw": "令和8年12月11日（金曜日）（募集締切。公募期間中、月1回審査を行い、予算の範囲内で交付決定。※県のページ〔更新日付：2026年12月11日〕に「公募期間は、令和8年12月11日(金)をもって終了しました。」の掲示）",
+    "deadline_iso": "2026-12-11",
+    "is_rolling": false,
+    "no_schedule": false,
+    "fiscalYear": "令和8年度（2026年度）",
+    "sourceUrl": "https://www.pref.aomori.lg.jp/soshiki/sangyo/chikikigyo/r8_jigyou_taiyoukou_hojo.html",
+    "updatedAt": "2026-12-14T09:17:01.991Z",
+    "scheme": "青森県が、GX青森の推進を大きなビジネスチャンスとして捉え、県内事業者がGX関連産業への参入や脱炭素化の取組を通じて経営基盤の強化に取り組むため、県内事業者が行う事業用自家消費型太陽光発電設備及び蓄電池の導入に要する経費を補助する制度。蓄電池は太陽光発電設備に付帯する設備に限り、補助率は設備導入に要する経費の1/3（蓄電池容量×14.1万円/kWh〔20kWh以下〕又は×16.0万円/kWh〔20kWh超〕の1/3 と比べて小さい方）で上限530万円。太陽光発電設備（自家消費型に限る）は出力1kWあたり5万円（中小企業者。中小企業者以外は2.5万円）で上限500万円。対象者は県内中小企業者（個人事業主を含む）・県内事業協同組合等・県内大企業。公募期間は令和8年5月11日から12月11日までで（県のページ〔更新日付：2026年12月11日〕に「公募期間は、令和8年12月11日(金)をもって終了しました。」の掲示）、公募期間中、月1回審査を行い、予算の範囲内で交付決定。国の地域脱炭素移行・再エネ推進交付金を活用して実施。",
+    "applicable_prefs": [
+      "青森"
+    ],
+    "applicable_use_cases": [
+      "self_consumption",
+      "industrial"
+    ],
+    "applicable_entities": [
+      "corporate"
+    ],
+    "kind": [
+      "subsidy"
+    ]
+  },
   {
     "id": "gwkvqf9o1",
     "slug": "fukushima-katsuyo-saiene-2026",
```


- 件数 78 → 80。
- ほかの 78 件の変化 0（slug ごとに HEAD と比べて追加 2・削除 0・変化 0）。
- 派生値は ■1 の表と全部同じ:

  | slug | prefs | use_cases | entities | kind | rate_max_pct | start_iso | deadline_iso | status |
  |---|---|---|---|---|---|---|---|---|
  | aomori-jigyou-taiyoukou-hojo-2026 | 青森 | self_consumption, industrial | corporate | subsidy | 33.33 | 2026-05-11 | 2026-12-11 | 受付終了 |
  | sendai-city-jigyousho-pv-hojo-2026 | 宮城 | self_consumption, industrial | corporate | subsidy | 33.33 | 2026-04-01 | 2026-12-24 | 公募中 |
- `npm run type-check` 0。
- `npm run build` 0。
  - prebuild の verify は全部 ok（WARN 0）。
  - 静的ページ 5,701。
  - `[precompute-subsidies] 80 件取得`。
  - ビルドは `.env.local` を読み込んだうえで `NEXT_PUBLIC_GA_MEASUREMENT_ID` をダミーにした（ローカルの確かめで本物の GA4 に送らないため・本番の Vercel のビルドは本物の ID）。

ローカル（`next start`・curl）:
- 詳細 2 ページは 200。
  - ローカルのビルドでは事前生成されなかった（`generateStaticParams` の slug 一覧がローカルの fetch キャッシュの旧い一覧だった・#116）。
  - 初回アクセスで生成された（`dynamicParams` は既定の true・revalidate 600）。
- 青森:
  - title「青森県 事業用自家消費型太陽光発電設備等導入支援事業費補助金｜蓄電所ネット」37 字。
  - description の頭「受付終了／」。
  - 初期 DOM で「公募中」0 回、「受付終了」1 回、「令和8年12月11日（金曜日）」1 回。
  - 「公募期間は、令和8年12月11日(金)をもって終了しました。」3 回。「530万円」3 回。
  - 出典のリンク先は県の制度ページとプレスリリースの 2 本。
- 仙台:
  - title「仙台市事業所用太陽光発電システム導入支援補助金 — 公募中｜蓄電所ネット」36 字。
  - description の頭「公募中・締切12/24／」。
  - 「令和8年12月24日（木曜日）」3 回、「100万円」7 回、「受付終了」0 回。
  - 出典のリンク先は市のページ。
- `/subsidies`:
  - 「全80件」。
  - 公募中（11件）・採択結果公表（17件）・受付終了（47件）・その他（5件）。
  - 「最終更新: 2026-12-14」。
  - 「いま公募中（締切が近い順）」の先頭が仙台（締切 2026-12-24・あと10日）。
  - 地域の絞り込みに「青森（1件）」「宮城（2件）」。
- 表示停止の 2 件（`sendai-self-consumption-2026`・`aomori-wind-bess-2026`）は 404。
- ローカルの `/sitemap.xml` は 18:24 の時点で補助金 78 本・新しい 2 slug は 0 本だった。
  - sitemap は microCMS を実行時に読む（`getAllSubsidies`・revalidate 300）。ローカルの fetch キャッシュの旧い一覧で描画されていた＝#116 の窓。
  - 本番は (5) で確かめた。

## (5) 本番照合

デプロイの待ち方: `8c17b83` の GitHub の commit の状態を、裏のループで 20 秒おきに見た（本番は叩いていない）。
- Vercel `success` 2026-12-14T09:33:52Z（18:33:52 JST）。
- `/build-info.json` の `builtAt` 2026-12-14T18:29:43+09:00。
- POST の webhook で走った `bbcaf26` のビルド（09:17:14Z pending）は「Canceled from the Vercel Dashboard」（09:33:52Z）＝push のビルドに置き換わった。

素の URL（クエリ無し・キャッシュ回避のヘッダ無し）を 1 本ずつ・6〜9 秒あけて 10 本取った（18:34:20〜18:35:28 JST）。初期 DOM は script・style を除き `<!-- -->` を剥がして数えた。

| # | 取得（JST） | URL | HTTP | x-vercel-cache・age | 判定 |
|---|---|---|---|---|---|
| 1 | 18:34:20 | /build-info.json | 200 | PRERENDER・0 | builtAt 18:29:43（push のビルド） |
| 2 | 18:34:27 | /subsidies/aomori-jigyou-taiyoukou-hojo-2026 | 200 | PRERENDER・0 | 下の 1 |
| 3 | 18:34:36 | /subsidies/sendai-city-jigyousho-pv-hojo-2026 | 200 | PRERENDER・0 | 下の 2 |
| 4 | 18:34:43 | /subsidies | 200 | HIT・2 | 下の 3 |
| 5 | 18:34:50 | /sitemap.xml | 200 | PRERENDER・0 | 下の 4 |
| 6 | 18:34:58 | /subsidies/sendai-self-consumption-2026 | 404 | MISS・0 | 表示停止のまま |
| 7 | 18:35:05 | /subsidies/aomori-wind-bess-2026 | 404 | MISS・0 | 表示停止のまま |
| 8 | 18:35:13 | /tracker/subsidy | 200 | PRERENDER・0 | 下の 5 |
| 9 | 18:35:21 | /grid/prefecture/青森県 | 200 | PRERENDER・0 | 下の 6 |
| 10 | 18:35:28 | /grid/prefecture/宮城県 | 200 | PRERENDER・0 | 下の 6 |

STALE は 1 本も無い。#4 の HIT・age 2 も中身は新しい（全80件）。

1. 青森の詳細:
   - title「青森県 事業用自家消費型太陽光発電設備等導入支援事業費補助金｜蓄電所ネット」（37 字・■1 の表のとおり）。
   - description の頭「受付終了／」。状態のバッジ「受付終了」（初期 DOM の「受付終了」1 回）。
   - 初期 DOM の「公募中」0 回。「令和8年12月11日（金曜日）」1 回。
   - 「公募期間は、令和8年12月11日(金)をもって終了しました。」3 回。「530万円」3 回。
   - 出典のリンク先は県の制度ページ（`…/r8_jigyou_taiyoukou_hojo.html`）とプレスリリース（`…/release/2026/80572.html`）。
   - ローカルの `next start` と同じ数。
   - Vercel のビルドではこのページが事前生成された（PRERENDER）。ローカルのビルドで事前生成されなかったのはローカルの fetch キャッシュだけの話。
2. 仙台の詳細:
   - title「仙台市事業所用太陽光発電システム導入支援補助金 — 公募中｜蓄電所ネット」（36 字・表のとおり）。
   - description の頭「公募中・締切12/24／」。状態「公募中」。
   - 「令和8年12月24日（木曜日）」3 回。「100万円」7 回。「受付終了」0 回。
   - 出典のリンク先は市のページ。
3. `/subsidies`:
   - 「全80件」。
   - 公募中（11件）・採択結果公表（17件）・受付終了（47件）・その他（5件）。便の「12/24 までの投入なら 11・17・47・5＝80」と同じ。
   - 「最終更新: 2026-12-14（掲載データの最新更新日）」。
   - 「いま公募中（締切が近い順）」の先頭が「令和8年度 仙台市事業所用太陽光発電システム導入支援補助金（締切 2026-12-24・あと10日）」。
   - 地域の絞り込みに「青森（1件）」「宮城（2件）」。
   - 詳細へのリンクは青森 1・仙台 2（いま公募中の棚と一覧）。
4. `/sitemap.xml`:
   - 補助金の詳細 80 本。
   - `aomori-jigyou-taiyoukou-hojo-2026` 1 回・`sendai-city-jigyousho-pv-hojo-2026` 1 回。
   - `sendai-self-consumption-2026`・`aomori-wind-bess-2026` 0 回。
5. `/tracker/subsidy`:
   - 「2026-12-14 (2 件)」の下に仙台（タグ「公募中」）と青森（タグ「受付終了」）。
   - 詳細へのリンク各 1。
6. 青森県・宮城県の県ページ（`/grid/prefecture/…`）:
   - title・description・h1 はローカルのビルド（同じコード・同じ変電所データ）と同じ。
   - 青森県: title「青森県の変電所 系統空き容量 — 東北電力ネットワーク管内98件｜蓄電所ネット」・h1「青森県の変電所一覧（98件）」。
   - 宮城県: title「…管内144件…」・h1「宮城県の変電所一覧（144件）」。
   - この便はコードを触っていないので変わっていない。

IndexNow（`scripts/indexnow-submit.ts --urls`・鍵 `605d…`）:
- dry run の後に `--apply` を 1 回。
- 18:36:14 JST に 3 URL（詳細 2・`/subsidies`）が HTTP 200（受理）。
- 本番の鍵のファイルは HTTP 200・中身一致。
- 記録: `reports/subsidies-weekly-2026-12-14.indexnow-urls.txt`・`.indexnow.json`。

30 分後の確かめはユウ（便 §0）。CC は待っていない。

## (6) 実行日の日付・status を替えた箇所

- なし。
  - 実行日は 2026-12-14 で、本文の「2026年12月14日時点」「（2026年12月14日確認）」（2 件 × 2 か所）はそのまま正しい。
  - 青森の「更新日付：2026年12月11日」と仙台の「更新日：2026年9月10日」はページで変わっていない。
  - 仙台の予算残額見込も 9/10 時点のまま。
  - 12/24 以前なので仙台の status も `公募中` のまま。
- `--skip 1` は使っていない。

## (7) 前提違い・気づいた点

- 派生値の表（■1）と違った欄は無い（(4) の表のとおり全部同じ）。
- 仙台のページの「受付を終了」は左の案内の別の補助金の文（(1)）。`_QUEUE.md` の行の注記と同じ。
- microCMS の `subsidies` には webhook があるので、POST 2 件の直後に Vercel のビルドが 1 本走った（`bbcaf26` に 09:17:14Z の pending）。
  - push のビルドに置き換わって Canceled になった（(5)）。
  - 本番に出たのは push のビルド（`8c17b83`）だけ。
- ローカルのビルドでは新しい詳細 2 ページが事前生成されず、sitemap も旧い一覧だった（どちらもローカルの fetch キャッシュ・#116）。
  - 本番では詳細 2 ページとも PRERENDER。sitemap にも 2 slug が入っていた（(5)）。
  - 本番に影響は無かった。

## (8) 申告

- 台帳: 3 件を足した（(2)）。
- 訂正履歴: 足していない（便 ■3）。
- `subsidies-excluded.ts`: 触っていない（reason への任意の 1 文も足していない）。
- microCMS の書込: POST 2 だけ。GET: 不在確認 3 回・全 field 照合 2 回（ほかに `import-subsidies.ts` の内部の GET）。
- 一時物（消していない）: `C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\sb1214\`。
  - 中身: 一次のページ・dry run と本実行のログ・GET の結果 `after-get.json`・`subsidies.diff`・ローカルの HTML・照合のスクリプト。
  - ビルドのログ `…\scratchpad\sb1214_build.log`。
- ローカルの確かめに `next start`（内蔵ブラウザの preview）を立て、確かめが終わってから止めた。ブラウザでは操作していない（curl だけ）。
- 逸脱: なし。
- `_QUEUE.md`: 195 行だけを DONE にした。

# 補助金 月次 12-01（その 2）— 一次で制度を確かめられない 2 件（仙台市・青森県）の表示を止める（2026-12-01・CC・`_QUEUE.md` 151 行）

コードのみ（`src/data/subsidies-excluded.ts` に 2 件＋冒頭のコメント 1 行・`src/data/corrections.json` に 2 件）。**microCMS の書込 0**（DELETE・PATCH・POST すべてしない）。

## (0) 読んだもの・実行

- 便: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\補助金便_月次12-01_一次で制度を確かめられない2件の表示停止_仙台市・青森県_コードのみ_訂正履歴2件_Claude_Code投入_2026-12-01起草_ユウ.md`
  - 16,763 バイト・sha256 の先頭 16 桁 `122adcf237c4ccb7`（`_QUEUE.md` と一致）
- GO: `_QUEUE.md` 151 行（ユウが今の出典と近い実在の制度のページを照合・GO: ユウ 12/01 21:0x・EDAさん 20:25「任せます　進めて」）。150 行（岐阜県・神奈川県・長崎県の PATCH）の push（20:51:23）の後に着手。
- commit `0e6d51d`（push 21:05:30・150 行の報告の commit `6b81e81` と同じ push）・この報告は別の commit。

## (1) 一次の取り直し（素の curl・1 本ずつ・1.5 秒あけ・ブラウザのふりをする UA なし）

| # | URL | 取得（JST） | HTTP・バイト・sha256 先頭 | 確かめたこと |
|---|---|---|---|---|
| 1 | https://www.city.sendai.jp/index.html（今の sourceUrl） | 20:46:23 | 200・34,530・`e962cb041f781267` | `<title>`「仙台市公式ホームページ」。「蓄電池」0・「自家消費」0・「自家消費・蓄電池補助金」0＝制度の記載なし（バイト数は自走のユウの 34,560 と少し違う＝トップページの更新） |
| 2 | https://www.city.sendai.jp/ondanka/jigyosha/actionprogram/hojokin/pv.html | 20:46:25 | 200・30,553・`b4c7a821a2d84858`（ユウと同じ） | `<title>`「仙台市事業所用太陽光発電システム導入支援補助金【令和8年度申請受付開始】｜仙台市」・「更新日：2026年9月10日」。逐語「定置用蓄電池 補助率：補助対象経費の3分の1以内 補助上限：100万円」・「申請受付期間 令和8年4月1日（水曜日）から令和8年12月24日（木曜日）まで」・「予算額 1,500万円 予算残額見込：1,100万円（9月10日時点）」 |
| 3 | https://www.pref.aomori.lg.jp/soshiki/kankyo/energy/（今の sourceUrl） | 20:46:27 | 200・16,593・`d9dc3520c8832d02`（ユウと同じ） | `<title>`「エネルギー・脱炭素政策課｜青森県庁ウェブサイト Aomori Prefectural Government」。「風力」0・「蓄電池」0・「風力併設」0。「補助」は 2 回で、どちらも「住宅用自家消費型太陽光発電設備等導入支援事業費補助金」のお知らせ |
| 4 | https://www.pref.aomori.lg.jp/release/2026/80572.html | 20:46:29 | 200・12,176・`7770918e333b8602`（ユウと同じ） | `<title>`「「青森県事業用自家消費型太陽光発電設備等導入支援事業費補助金」の 公募を開始します｜…」・「公開日:2026年5月11日」。逐語「申請受付期間 令和8年5月11日(月)～令和8年12月11日(金)」・「②蓄電池(①に付帯する設備に限る) ○補助率 ・蓄電池価格の3分の1以内 ○補助上限 ・530万円」 |

- 市のトップ・課のトップのどちらにも、記録の名称の制度（「仙台市 自家消費・蓄電池補助金」「青森県 風力併設蓄電池導入支援」）は無い。近い実在の制度は名称・補助率（仙台 1/2 ⇔ 3分の1）・上限（仙台 1,000万円 ⇔ 100万円・青森 5,000万円 ⇔ 530万円）・対象（青森 風力併設 ⇔ 太陽光に付帯）が一致しない＝便の事実どおり → 2 件とも外した。
- 一時物: `C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\exc1201\pri\`（ページと応答ヘッダ・抜き出しの `out2.txt`）。

## (2) subsidies を取る経路の洗い出し

`endpoint: 'subsidies'`・`/api/v1/subsidies`・取得の関数名で `src/`・`scripts/precompute*.ts`・`scripts/build-*.ts`・`scripts/lib/` を grep した。

| 経路 | 除外を通るか |
|---|---|
| `getAllSubsidies`（`src/lib/microcms.ts`）← `scripts/precompute-subsidies.ts`（→ `src/data/subsidies.json`）・`src/app/sitemap.ts`・`src/app/reports/2026/page.tsx` | 通る（`isExcludedSubsidy` で外す） |
| `getSubsidyBySlug` ← `src/app/subsidies/[slug]/page.tsx`（詳細・metadata） | 通る（除外なら null → notFound） |
| `getAllSubsidySlugs` ← 同じページの `generateStaticParams` | 通る |
| `getSubsidyList`（素の一覧・除外なし）← `src/app/industry/page.tsx` の「最新更新」と「7 日の更新件数」 | 通る（呼ぶ側の `isHiddenRecord` が `isExcludedSubsidy` で外す・10-16 の修正） |
| `src/data/industry-map.ts`・`src/lib/corrections.ts` | `isExcludedSubsidy` を使う |

- ほかに `subsidies` を独自に取りにいく所は無かった（`scripts/.tmp-get-*.ts` などの過去の一回物は除く）。補助金マッチ・県のページ・`/tracker/subsidy` は `src/data/subsidies.json` を読む＝precompute で外れる。修正は不要だった。
- 2 slug をコードに直書きしている所も無い（`src/data/subsidies.json` と過去の Ck-1a の計画・ログだけ）。

## (3) 差分

```
 src/data/corrections.json      | 36 ++++++++++++++++++++
 src/data/subsidies-excluded.ts |  3 ++
 src/data/subsidies.json        | 74 ------------------------------------------
```

- `src/data/subsidies.json`（`npm run build` の prebuild で作り直し）: **80 → 78 件**。外れたのは `aomori-wind-bess-2026`・`sendai-self-consumption-2026` の 2 件だけ。残る 78 件の値の変化 0・並びも同じ（150 行の後の状態と比べた）。
- 外れた 2 件の生の status は 2 件とも `["公募中"]`、applicable_prefs は `["青森"]`・`["宮城"]`。
- `displaySubsidyStatus` で数えた `/subsidies` の見出し（2026-12-01）: 前（150 行の後）公募中 14・採択結果公表 17・受付終了 44・その他 5（80 件）→ 後 **公募中 12・採択結果公表 17・受付終了 44・その他 5（78 件）**。
- sitemap（ビルドの `sitemap.xml.body`）: `<loc>` 12,595 → 12,593。消えたのは `/subsidies/aomori-wind-bess-2026`・`/subsidies/sendai-self-consumption-2026` の 2 本だけ（並べ替えて diff）。
- **変電所のページ（近藤さんの計測の対象）**: ビルドした `/grid` の HTML 1,142 本（県 47・変電所の詳細ほか）の title・meta description・h1 を前後で比べた（scratchpad の `exc1201\grid_meta.py`）。**title・description・h1 の変化 0**。本文が変わったのは 2 本だけ: `/grid/prefecture/宮城県` の「この県で使える補助金」29 → 28 件・`/grid/prefecture/青森県` 28 → 27 件。
- 訂正履歴: `20261201-01`（仙台市）・`20261201-02`（青森県）。kind「表示の停止」・形は 10/17 の福島 `20261017-01` と同じ。値は便 ■2 のとおり。`npm run verify:corrections` は 615 件（訂正 490・表示の停止 124・表示の再開 1）で、この報告が無い間だけ WARN 2 件（「internalRef の報告が無い」）＝この報告の commit で消える。
- `npm run type-check` ok・`npm run build`（`BUILD EXIT 0`）の prebuild の verify は上の WARN のほか全部 ok。
- #127: push の前に `/subsidies/sendai-self-consumption-2026`・`/subsidies/aomori-wind-bess-2026`・`/subsidies` は開いていない（150 行の本番照合で `/subsidies` を開いたのは 150 行の書込・push の後）。

## (4) 本番照合

Vercel: `0e6d51d` success 2026-12-01 21:12:12 JST（push 21:05:30）。素の URL を curl で 21:12:38〜21:12:50（1 回目）と 21:13:00〜21:13:08（2 回目）。

| ページ | HTTP・x-vercel-cache・age（1 回目 → 2 回目） | 確かめたこと |
|---|---|---|
| `/subsidies/sendai-self-consumption-2026` | **404**・MISS・0 → 404・HIT・21 | 404 の画面（title はサイトの既定） |
| `/subsidies/aomori-wind-bess-2026` | **404**・MISS・0 → 404・HIT・21 | 同上 |
| `/subsidies` | 200・PRERENDER・0 → 200・HIT・19（バイト単位で同じ） | 見出し **公募中 12・採択結果公表 17・受付終了 44・その他 5**＝(3) で数えた値と同じ。2 件の名称・slug は HTML 全体で 0 回 |
| `/sitemap.xml` | 200・PRERENDER・0 → 200・HIT・19 | `<loc>` 12,593・2 slug は 0 回・`/subsidies/` の詳細 78 本 |
| `/corrections` | 200・PRERENDER・0 → 200・HIT・18 | 件数の表示 615（訂正 490・表示の停止 124・表示の再開 1）。2 件の対象名（「仙台市 自家消費・蓄電池補助金」「青森県 風力併設蓄電池導入支援」）と after の文が各 1 回 |
| `/grid/prefecture/宮城県`・`/grid/prefecture/青森県`（21:13:37・39） | 200・PRERENDER・0 | 「この県で使える補助金」**28 件**・**27 件**（ビルドの差分どおり）。title は前と同じ |

## (5) IndexNow

`reports/subsidies-exclude-2026-12-01.indexnow-urls.txt` の 2 URL（`/subsidies`・`/corrections`。404 にした 2 URL は送らない）。dry run（2 件・本番の鍵のファイル 200 一致）→ `--apply`（21:13:49）→ **1〜2 件目 HTTP 200（受理）**。記録 `reports/subsidies-exclude-2026-12-01.indexnow.json`。
- `/subsidies` は 150 行でも 21:04:35 に送った。その後この便で中身が変わった（公募中 14 → 12・78 件）ので、もう一度送った。

## (6) 申告

- 停止条件の操作 0（rm 系・push --force・.env の表示 0。`.env.local` はビルドのための読み込みだけ）。microCMS の書込 0。
- 一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\exc1201\`）にだけ作った。消していない。
- 逸脱: 便の手順 4 は「push 1 回」。直しの commit は 1 回だけ push し（150 行の報告の commit と同じ push）、この報告は別の commit で push した。
- `_QUEUE.md` の 151 行を DONE にした。30 分後の本番の確かめはユウ。CC は 1 回見て終えた。

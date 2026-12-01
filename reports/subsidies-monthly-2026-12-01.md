# 補助金 月次 12-01 — 「公募中」の一次の総点検で受付が終わっていた 3 件（岐阜県・神奈川県・長崎県）の status と締切欄を一次の掲示に合わせる（2026-12-01・CC・`_QUEUE.md` 150 行）

microCMS の書込は `subsidies` の **PATCH 3 レコード（6 op）**（POST・DELETE・PUT 0・ほかの API 0）。webhook は止めていない（書込 3）。
訂正履歴は足していない（便 ■3＝一次の掲示への追随＝更新）。資料名の台帳も触っていない（便 ■2）。

## (0) 読んだもの・実行

- 便: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\補助金便_月次12-01_公募中の一次の総点検_岐阜県・神奈川県・長崎県の受付終了を反映_statusと締切欄_PATCH3_Claude_Code投入_2026-12-01起草_ユウ.md`
  - 19,828 バイト・sha256 の先頭 16 桁 `5c4974b93c99d564`（`_QUEUE.md` と一致）
- 計画: 同じフォルダの `subsidies-patch-plan-2026-12-01_月次_公募中の総点検_一次照合済み_ユウ.json`
  - 8,787 バイト・sha256 `13360a6a5eef3da3577c46860c5c78655a2090494f91f70cd67ca0ffd8840a74`（便の値と一致）
- GO: `_QUEUE.md` 150 行（通常セッションのユウが 3 県のページを素の curl で取り直して照合・GO: ユウ 12/01 21:0x・EDAさん 20:25「任せます　進めて」）。
- 実行: 2026-12-01（JST）。一次の取り直し 20:44:16〜20:44:20・dry run 20:45 台・本実行 20:45:41〜20:45:49。main の HEAD `7e49ae6`（origin/main と同じ）。
- 計画のコピー `reports/subsidies-monthly-2026-12-01.data.json` は中身を変えていない（sha256 は上と同じ）。
- スクリプト: `scripts/apply-subsidies-monthly-2026-12-01.ts`（`runApplier` を呼ぶだけ・11-30 と同じ形・label「補助金 月次 12-01 applier」）。
- 記録: `reports/subsidies-monthly-2026-12-01.data.json`（計画）・`.dry.json`・`.apply.json`・`.dry2.json`。
- commit `29548d8`（push 20:51:23）・この報告は別の commit。

## (1) 一次の取り直し（素の curl・1 本ずつ・1.5 秒あけ・ブラウザのふりをする UA なし）

| 県 | URL | 取得（JST） | HTTP・バイト・sha256 先頭 | 確かめたこと |
|---|---|---|---|---|
| 岐阜県 | https://www.pref.gifu.lg.jp/page/287442.html | 20:44:16 | 200・28,836・`263ce7cd0f88c206`（自走のユウの取得と同じ。last-modified は 2026-12-01 09:06:54 GMT に変わっていた＝サイトの再生成とみられ、中身はバイト単位で同じ） | **「2026年10月16日更新」**。「予算上限に達したため、受付を終了しました」1・「令和8年度の受付は終了しました」1・「（令和8年10月16日）」1。「受付再開」「追加募集」0 |
| 神奈川県 | https://www.pref.kanagawa.jp/docs/ap4/images/jikashouhi.html | 20:44:18 | 200・27,222・`b429add6173a5e56`（同じ・last-modified 2026-09-03 08:45:00 GMT） | **「更新日：2026年9月3日」**。「申請額が予算額に到達したため、募集を締め切りました。」1・「令和8年9月3日」1。「再開」0 |
| 長崎県 | https://www.pref.nagasaki.jp/doc/page-670825.html | 20:44:20 | 200・70,922・`a9f5b623cb5691aa`（同じ・last-modified 2026-11-12 04:24:01 GMT） | **「2026年11月12日 更新」**。「令和8年度分は受付を終了しました。」16・「令和８年度分は受付を終了しました。」1・「令和8年度分は、受付を終了しました。」1（計 18）。「受付中」「受付再開」0 |

- 3 県とも終了の掲示があり、受付再開の掲示は無い → 6 op とも進めた。一時物: `C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\sub1201\pri\`（ページと応答ヘッダ）。

## (2) 締切の解釈の確かめ（PATCH の前）

`scripts/precompute-subsidies.ts` の `toSeireki`・`parseDeadline`・`parseStartIso` をそのまま切り出し（`interface DeadlineInfo` から `parseSubsidyRate` の手前まで）、`src/lib/subsidies-meta.ts` の `hasNoSchedule` と合わせて、旧と新の deadline にかけた（scratchpad の `sub1201\t\check.ts`）。

| slug | 旧 deadline | 新 deadline | 今の `subsidies.json` |
|---|---|---|---|
| gifu-bess-2026 | 2026-12-25・偽・偽 | **2026-12-25・偽・偽** | 2026-12-25・偽・偽 |
| kanagawa-bess-2026 | null・真・偽 | **null・真・偽** | null・真・偽 |
| nagasaki-bess-2026 | null・偽・偽 | **null・偽・偽** | null・偽・偽 |

（deadline_iso・is_rolling・no_schedule の順。3 件とも便の見込みどおり、今の値と同じ。旧 deadline は `subsidies.json` の deadline_raw と全文一致。）

## (3) PATCH（dry run・本実行・冪等）

```
[dry run 20:45]   ■ PATCH subsidies/gifu-bess-2026（xkd6qnm6d-s）ops 2（適用済み 0）→ status 3→4字・deadline 38→118字
                  ■ PATCH subsidies/kanagawa-bess-2026（vt8z-pwlu7lq）ops 2（適用済み 0）→ status 3→4字・deadline 83→149字
                  ■ PATCH subsidies/nagasaki-bess-2026（xtqimjx7o6）ops 2（適用済み 0）→ status 3→4字・deadline 24→139字
                  [done] PATCH 3 / POST 0 / skip 0 / 中止 0 / 失敗 0・生の文字列の突き合わせの不一致 0・GET 6
[本実行 20:45:41〜20:45:49]
                  ■ PATCH subsidies/gifu-bess-2026 … #106/#122: ✓ 送信 2 field 一致・他 field 変化 0
                  ■ PATCH subsidies/kanagawa-bess-2026 … #106/#122: ✓ 送信 2 field 一致・他 field 変化 0
                  ■ PATCH subsidies/nagasaki-bess-2026 … #106/#122: ✓ 送信 2 field 一致・他 field 変化 0
                  [done] PATCH 3 / POST 0 / skip 0 / 中止 0 / 失敗 0・不一致 0・GET 9・PATCH 3
[書込後の dry run] 3 件とも [skip] 全 2 op 適用済み（冪等）
                  [done] PATCH 0 / skip 3 / 中止 0 / 失敗 0・GET 6
```

- 書込前の値は便 §1 の「当サイトの今の値」と同じ（applier の確かめ・中止 0）。

## (4) `src/data/subsidies.json` の diff（`npm run build` の prebuild で作り直したもの）

```diff
@@ -810 +810 @@        （nagasaki-bess-2026）
-      "公募中"
+      "受付終了"
@@ -817 +817 @@
-    "deadline_raw": "市町により異なる(令和8年度分は多くが受付終了)",
+    "deadline_raw": "市町により異なる（県のページ〔11月12日更新〕の「（令和8年度）補助実施市町」の18市町は、いずれも令和8年度分の受付を終了〔長崎市「令和８年度分は受付を終了しました。」・佐々町「令和8年度分は、受付を終了しました。」・ほかの16市町「令和8年度分は受付を終了しました。」〕）",
@@ -822 +822 @@
-    "updatedAt": "2026-09-23T09:30:23.432Z",
+    "updatedAt": "2026-12-01T11:45:48.139Z",
@@ -1400 +1400 @@      （gifu-bess-2026）
-      "公募中"
+      "受付終了"
@@ -1407 +1407 @@
-    "deadline_raw": "令和8年12月25日（金曜日）（予算の上限に達した場合は期間内でも受付終了）",
+    "deadline_raw": "令和8年12月25日（金曜日）（予算の上限に達した場合は期間内でも受付終了）（※県のページ〔10月16日更新〕に「予算上限に達したため、受付を終了しました」「令和8年度の受付は終了しました」と掲示＝期限より前に予算上限に達して受付終了）",
@@ -1413 +1413 @@
-    "updatedAt": "2026-09-23T09:30:51.010Z",
+    "updatedAt": "2026-12-01T11:45:44.371Z",
@@ -1598 +1598 @@      （kanagawa-bess-2026）
-      "公募中"
+      "受付終了"
@@ -1605 +1605 @@
-    "deadline_raw": "随時（ページに締切日の明示なし。…受付を終了します」）",
+    "deadline_raw": "随時（ページに締切日の明示なし。…受付を終了します」）（※県のページの新着情報〔9月3日付〕に「申請額が予算額に到達したため、募集を締め切りました。」と掲示＝予算額に到達して募集を締切）",
@@ -1610 +1610 @@
-    "updatedAt": "2026-09-23T09:30:59.025Z",
+    "updatedAt": "2026-12-01T11:45:46.299Z",
```

- 変わったのは 3 件の status・deadline_raw・updatedAt の 3 キーずつ（9 行・`git diff --stat` 9 挿入・9 削除）。deadline_iso・start_iso・is_rolling・no_schedule・applicable_* は不変。件数は 80 のまま・ほかの 77 件の変化 0。
- `displaySubsidyStatus` で数えた見出しの件数（scratchpad の `sub1201\count.cts`）:
  - **2026-12-01**: 前 公募中 17・採択結果公表 17・受付終了 41・その他 5 → 後 **公募中 14・採択結果公表 17・受付終了 44・その他 5**（便の見込み「公募中 −3・受付終了 +3」のとおり）。12-02 も同じ。
- ビルドした詳細の HTML（script を除く）: 3 件とも「公募中」0 回。title は神奈川・長崎県が「— 受付終了｜蓄電所ネット」。
- `npm run verify:source-names:src` ok・`npm run type-check` ok・`npm run build`（`BUILD EXIT 0`）の prebuild の verify は全部 ok。
- #127: 書込の前に、書込対象の 4 URL（詳細 3・`/subsidies`）は開いていない。

## (5) 本番照合（素の URL・script を除いた初期 DOM）

Vercel: `29548d8` success 2026-12-01 21:02:49 JST（push 20:51:23）。21:03:18〜21:03:28 に 5 本（どれも PRERENDER・age 0）、21:03:38〜21:03:47 にもう一度（HIT・age 18〜19）。2 回目は `/subsidies`・`/tracker/subsidy` がバイト単位で同じ、詳細 3 本は script を除いた HTML が同じ。

| ページ | バッジ・初期 DOM | title | description の頭 | 添えた掲示の語 | 更新日 |
|---|---|---|---|---|---|
| `/subsidies/gifu-bess-2026` | 「公募中」**0**・「受付終了」3・「本日締切」0 | 「岐阜県中小企業等脱炭素化促進事業費補助金（太陽光発電設備導入事業）｜蓄電所ネット」（状態の語なし・下の注） | 「受付終了／」 | 「予算上限に達したため、受付を終了しました」1・「令和8年度の受付は終了しました」1 | 2026年12月1日 |
| `/subsidies/kanagawa-bess-2026` | 「公募中」**0**・「受付終了」2 | 「神奈川県自家消費型再生可能エネルギー導入費補助金 — 受付終了｜蓄電所ネット」 | 「受付終了／」 | 「申請額が予算額に到達したため、募集を締め切りました。」1 | 2026年12月1日 |
| `/subsidies/nagasaki-bess-2026` | 「公募中」**0**・「受付終了」2 | 「自家消費型の太陽光発電等の補助金（再エネ交付金） — 受付終了｜蓄電所ネット」 | 「受付終了／」 | 長崎市・佐々町・ほかの書き方の 3 つとも 1 | 2026年12月1日 |

- 注（岐阜の title）: `buildSubsidyTitle` は状態の語を足した長さが 40 字を超えると足さない。名称 33 字＋「 — 受付終了｜蓄電所ネット」で 47 字（前の「 — 公募中」でも 46 字）なので、前も後も状態の語は入らない＝この便で title は変わっていない。description の頭とバッジは「受付終了」。
- **`/subsidies`**: 見出しの件数 **公募中 14・採択結果公表 17・受付終了 44・その他 5**＝(4) で今日の日付で数えた値と同じ。3 件の行は「受付終了（44件）」の節にある（見出しの位置の後・「その他」の前）。
- **`/tracker/subsidy`**: 3 件の行のタグが「受付終了」（先頭「2026-12-01（3 件）」の節）。

## (6) IndexNow

`reports/subsidies-monthly-2026-12-01.indexnow-urls.txt` の 4 URL（詳細 3・`/subsidies`）。dry run（4 件・鍵 `605d`…・本番の鍵のファイル 200 一致）→ `--apply`（21:04:35）→ **1〜4 件目 HTTP 200（受理）**。記録 `reports/subsidies-monthly-2026-12-01.indexnow.json`。

## (7) 申告

- 停止条件の操作 0（rm 系・push --force・.env の表示 0。`.env.local` は読み込みだけ）。microCMS は subsidies の PATCH 3 と GET だけ。
- 一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\sub1201\`）にだけ作った。消していない。
- 逸脱: 便の手順 10 は「push 1 回」。直しの commit は 1 回だけ push し、この報告は別の commit で push した（11-30 の補助金便と同じ分け方）。
- webhook を止めていないので、PATCH の webhook のビルド（`7e49ae6` の上）が走っている。このビルドも prebuild で `subsidies.json` を microCMS から作り直すので、表示はこの push のデプロイと同じ新しい形になる。
- `_QUEUE.md` の 150 行を DONE にした。便が求める「30 分後の本番の確かめ」はユウ。CC は 1 回見て終えた。

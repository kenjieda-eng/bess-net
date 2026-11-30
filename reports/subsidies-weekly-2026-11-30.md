# 補助金 月曜定例 11-30 — 長崎市の予算到達による受付終了（R8.10.1）を反映し、status と締切欄を一次の掲示に合わせる（2026-11-30・CC・`_QUEUE.md` 148 行）

microCMS の書込は `subsidies` の **PATCH 1 レコード（2 op）**（POST・DELETE・PUT 0・ほかの API 0）。webhook は止めていない（書込 1）。
訂正履歴は足していない（便 ■3＝一次の新しい掲示への追随＝更新）。資料名の台帳も触っていない（便 ■2）。

## (0) 読んだもの・実行

- 便: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\補助金便_月曜定例11-30_長崎市の予算到達による受付終了を反映_statusと締切欄_Claude_Code投入_2026-11-30起草_ユウ.md`
  - 17,500 バイト・最終更新 2026-11-30 14:44 JST・sha256 の先頭 16 桁 `5b3ba5b8036ae104`（`_QUEUE.md` と一致）
- 計画: 同じフォルダの `subsidies-patch-plan-2026-11-30_月曜定例_一次照合済み_ユウ.json`
  - 5,521 バイト・sha256 `c10b33d0e0f2d514be95c9a4ca0c2301335b27000a7126ef8a07d892b035b612`（便の値と一致）
- GO: `_QUEUE.md` 148 行（通常セッションのユウが 11/30 15:5x に市のページを取り直して照合・GO: ユウ 11/30 16:11・EDAさん 16:10「OK」）。
- 実行: 2026-11-30（JST）。一次の取り直し 16:11:53・dry run 16:12 台・本実行 16:12:19〜16:12:24。main の HEAD `60b5fb9`（origin/main と同じ）。
- **「更新日」は替えていない**: 市のページの「更新日：」が 2026年10月2日のままのため、計画のコピー `reports/subsidies-weekly-2026-11-30.data.json` は中身を変えていない（sha256 は上と同じ）。
- スクリプト: `scripts/apply-subsidies-weekly-2026-11-30.ts`（`runApplier` を呼ぶだけ・11-23 と同じ形・label「補助金 月曜定例 11-30 applier」）。
- 記録: `reports/subsidies-weekly-2026-11-30.data.json`（計画）・`.dry.json`・`.apply.json`・`.dry2.json`。
- commit `2acddb2`（push 16:18:14）・この報告は別の commit。

## (1) 一次の取り直し（素の curl・1 本・ブラウザのふりをする UA なし）

| | URL | 取得（JST） | HTTP・バイト・sha256 先頭 | 確かめたこと |
|---|---|---|---|---|
| (a) | https://www.city.nagasaki.lg.jp/page/52113.html | 16:11:53 | 200・61,930・`8a276fcbbfe3837c`（自走のユウの取得と同じ・last-modified 2026-11-29 16:04:15 GMT） | title「太陽光発電設備等導入補助金 - 長崎市ウェブサイト（ゼロカーボンシティ推進室）」・**「更新日：2026年10月2日更新」**。「(お知らせ)補助金の受付終了について」「R8.10.1」「予算に到達したため補助金の受付を終了しました。」はどれも 1 回（「目的」の段落の直後）。「受付再開」0 回。「令和8年11月30日（月曜日）まで」1 回・「令和8年12月18日」3 回 |

- 便の条件どおり → 2 op とも進めた。一時物: `C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\sub1130\pri\`（ページと応答ヘッダ）。

## (2) PATCH（dry run・本実行・冪等）

```
[dry run 16:12]  ■ PATCH subsidies/nagasaki-city-bess-2026（vkbxloufen9）ops 2（適用済み 0）→ status 3→4字・deadline 17→122字
                 [done] PATCH 1 / POST 0 / skip 0 / 中止 0 / 失敗 0・生の文字列の突き合わせの不一致 0・GET 2
[本実行 16:12:19〜16:12:24]
                 ■ PATCH subsidies/nagasaki-city-bess-2026（vkbxloufen9）ops 2（適用済み 0）→ status 3→4字・deadline 17→122字
                    #106/#122: ✓ 送信 2 field 一致・他 field 変化 0
                 [done] PATCH 1 / POST 0 / skip 0 / 中止 0 / 失敗 0・不一致 0・GET 3・PATCH 1
[書込後の dry run] ■ PATCH subsidies/nagasaki-city-bess-2026（vkbxloufen9）[skip] 全 2 op 適用済み（冪等）
                 [done] PATCH 0 / skip 1 / 中止 0 / 失敗 0・GET 2
```

- 書込前の値は便 §1 の「当サイトの今の値」と同じ（status `["公募中"]`・deadline「令和8年11月30日（月曜日）まで」＝applier の確かめ・中止 0）。

## (3) `src/data/subsidies.json` の diff（`npm run build` の prebuild で作り直したもの）

```diff
@@ -767,20 +767,20 @@
     "status": [
-      "公募中"
+      "受付終了"
     ],
@@
-    "deadline_raw": "令和8年11月30日（月曜日）まで",
+    "deadline_raw": "令和8年11月30日（月曜日）まで（※長崎市のページ〔更新日：2026年10月2日更新〕の「(お知らせ)補助金の受付終了について」に「R8.10.1」「予算に到達したため補助金の受付を終了しました。」と掲示＝申請期限より前に予算到達で受付終了）",
     "deadline_iso": "2026-11-30",
@@
-    "updatedAt": "2026-09-23T09:30:21.480Z",
+    "updatedAt": "2026-11-30T07:12:24.221Z",
```

- 変わったのは `nagasaki-city-bess-2026` の status・deadline_raw・updatedAt の 3 キーだけ（6 行）。deadline_iso は `2026-11-30` のまま。件数は 80 のまま・ほかの 79 件の変化 0。
- `displaySubsidyStatus` で数えた見出しの件数:
  - **今日（2026-11-30）**: 前 公募中 24・採択結果公表 17・受付終了 34・その他 5 → 後 **公募中 23・採択結果公表 17・受付終了 35・その他 5**（長崎市が今日から受付終了に移る）。
  - 明日（2026-12-01）: 前も後も 公募中 17・受付終了 41（11/30 締切の 7 件が移る＝この便による増減は無い・便 ■1 のとおり）。
- `npm run verify:source-names:src` ok・`npm run type-check` ok・`npm run build`（`BUILD EXIT 0`）の prebuild の verify は全部 ok。
- #127: 書込の前に、書込対象の 2 URL（詳細・`/subsidies`）は開いていない。

## (4) 本番照合（素の URL・script を除いた初期 DOM）

Vercel: `2acddb2` success 2026-11-30 16:27:51 JST（push 16:18:14）。16:28:19〜16:28:24 に 3 本（どれも PRERENDER・age 0）、16:28:36〜16:28:40 にもう一度（HIT・age 15〜16）。2 回目は `/subsidies`・`/tracker/subsidy` がバイト単位で同じ、詳細は `<script>` の中だけが違う（script を除いた HTML は同じ）。

- **`/subsidies/nagasaki-city-bess-2026`**: バッジ「受付終了」・**初期 DOM の「公募中」0 回**・「本日締切」0 回・`<title>`「長崎市ゼロカーボンシティ推進事業費補助金 — 受付終了｜蓄電所ネット」（前は「— 公募中（令和8年度）」）・description の頭「受付終了／」・「予算に到達したため補助金の受付を終了しました。」1 回・「R8.10.1」1 回・公募期間「— 〜 令和8年11月30日（月曜日）まで（※長崎市のページ〔更新日：2026年10月2日更新〕…＝申請期限より前に予算到達で受付終了）」・**更新日「2026年11月30日」**。
- **`/subsidies`**: 見出しの件数 **公募中 23・採択結果公表 17・受付終了 35・その他 5**＝(3) で今日の日付で数えた値と同じ。長崎市の行は「受付終了（35件）」の節。
- **`/tracker/subsidy`**: 先頭「2026-11-30（1 件）」に長崎市の行・タグ「受付終了」。
- 変電所のページは見ていない（便 ■1 のとおり、「この県で使える補助金 N件」は applicable_prefs の件数で、状態を見ないため変わらない）。

## (5) IndexNow

`reports/subsidies-weekly-2026-11-30.indexnow-urls.txt` の 2 URL（詳細・`/subsidies`）。dry run → `--apply`（16:28:42）→ **1〜2 件目 HTTP 200（受理）**。記録 `reports/subsidies-weekly-2026-11-30.indexnow.json`。

## (6) 申告

- 停止条件の操作 0（rm 系・push --force・.env の表示 0。`.env.local` は読み込みだけ）。microCMS は subsidies の PATCH 1 と GET だけ。
- 一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\sub1130\`）にだけ作った。消していない。
- **「更新日」は替えていない**（(0)）。逸脱: 便の手順 9 は「push 1 回」。直しの commit は 1 回だけ push し、この報告は別の commit で push した（11-23 の補助金便と同じ分け方）。
- webhook を止めていないので、PATCH の webhook のビルドの 1 本が **16:21:13 に公開された**（`60b5fb9` の上）。このビルドも prebuild で `subsidies.json` を microCMS から作り直すので、表示はこの push のデプロイ（16:27:51）と同じ新しい形になっていたはず（その間の本番は見ていない）。
- 便の見込みの「表示は「受付終了」で変わらない」は 12/1 以降のビルドの話で、今日（11/30）のデプロイでは、詳細の title・バッジ・description が「公募中」→「受付終了」に、`/subsidies` の見出しが 24 → 23／34 → 35 に変わった（今日が締切日なので、この便が無ければ今日いっぱい「公募中・本日締切」と出ていた）。
- `_QUEUE.md` の 148 行を DONE にした。便が求める「30 分後の本番の確かめ」はユウ。CC は 1 回見て終えた。

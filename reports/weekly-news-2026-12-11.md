# 週次ニュース便 12/11 — ニュース 7 件 POST 報告（2026-12-11・CC・`_QUEUE.md` 185 行）

microCMS 書込は **news の POST 7 件だけ**（PATCH・DELETE・PUT 0）。projects・policy-events・events への書込 0（projects は GET だけ）。

## ■0 申告

- 読んだ便ファイル: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\週次ニュース便_2026-12-11_ニュース7件_Claude_Code投入_ユウ.md`
  - 35,672 バイト・sha256 の先頭 16 桁 `0475311e9880ab33`（`_QUEUE.md` と一致）
- GO: `_QUEUE.md` 185 行（GO: ユウ 12/11 20:2x・EDAさん 20:17「O進めてください」）。184〜187 の 4 本の 2 本目＝184 行（週次政策）が DONE になってから着手した。
- 実行開始: **2026-12-11 20:38 JST**・main の HEAD **`4b45b7d`**（184 行の commit）
- 入力 JSON: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\news-import-2026-12-11_週次ニュース便_原文照合済み_ユウ.json`
  - 13,247 バイト・sha256 の先頭 16 桁 **`67c260d82f0dc2e0`**（便の値と一致）。
  - `scripts/news-import-2026-12-11.json` にコピーして使った（コピーの sha256 も同じ）。値は変えていない（原本も変更なし）。
- 他の GO 便とは同時に走らせていない（186・187 行はこの報告の後）。webhook は止めていない（7 件＝20 件以下）。
- #127: 新規 7 slug の本番 URL は POST の前に開いていない（重複確認は microCMS の GET）。

## ■1 ニュース POST（7 件）

### 手順と結果

1. **一次の再照合**（POST の直前・20:39:02〜20:39:15）
   - 7 件の PR TIMES の個別ページを、**素の curl**（`-A` なし）で約 2 秒あけて取り直した。7 本とも HTTP 200・canonical が取得 URL と一致。
   - 一次の更新日時（JSON-LD の dateModified）: 最も新しいのがデジタルグリッド（`000000078.000045726`）の **2026-12-11 19:10:29**（ユウの照合〔19:0x〜〕と同じころ）。その中身も下の照合で確かめた。
   - 7 件の title・lead・body（URL を除く）に出る日付・数字＋単位・数字の **155 個**と「」の引用を、対応する一次の本文（script・style を除き NFKC・カンマと空白を除く・異体字セレクタを除く）と機械照合（12/1・12/4 便と同じ道具 `nw1201\numcheck.py`）: **NG 1**。
     - NG の 1 つは Bluefield の題名とリードの「約2**カ**月」。一次は「約2**ヶ**月後」（「2026年10月の150MW突破から約2ヶ月後の2026年12月に」）。**数字・意味は同じで、表記（カ／ヶ）だけの違い**＝JSON のまま送った（原稿の値は改変しない）。ほかは NG 0。
     - 否定テスト 5 通り（Tensor の 4.95MW → 4.59MW・NUVVE の 9,158kWh → 9,185kWh・パワーエックスの 109.6 → 106.9・BlueBank の 2026年11月28日 → 27日・RSAA の 20年間 → 25年間）で、5 通りとも NG を出した。
   - 便の各件の注意点（JSON の中の回数）: Tensor「2026年12月1日」1・「4.95MW」1・「21.7MWh」1・「国内最大級」0。BlueBank「迫町北方」1・「1,999kW」2・「8,000kWh」2・「2026年11月28日」2・「OwnersFund2合同会社」1・「8億円」1・「1口」「100万円」「損金」0。RSAA「供給契約」2・「発注」0・「50MW」「100MWh」各 2・「I-Flex」2・「JC-STAR」1・「20年間」1・「3GWh」1・「世界的な」0。NUVVE「1,999kW」「9,158kWh」各 3・「2026年10月30日」1・「2026年12月9日」2・「テクノナガイソラーレ」2・「華為技術日本」1・「順次」1。パワーエックス「40台」3・「109.6」3・「2027年度」3・「会津若松バッテリー事業合同会社」1・「2,742」「2,468」各 1・「これまでで最大」0。Bluefield「内示」2・「沖縄県を除く」1・「世帯」0。デジタルグリッド「2026年12月10日」1・「2024年12月」1・「約2年」1・「約5カ月」2。
2. **重複**（20:40 頃・microCMS の news を全件 GET＝**1,492 件**・`orders=-publishedAt,-createdAt`・id・slug の重複 0）:
   - 7 slug・7 本の一次の URL（PR TIMES の記事番号でも）とも既存 0。「会津若松」「胎内」「平木田」「OwnersFund」「登米」「Saft」「ふくしまエナジー」「novis」を題名に含む既存 0。
   - 便が挙げた近いもの 9 本（`pr-2025-06-05-co109041-164`「バンプージャパンから合計219MWhの系統用蓄電システムを受注」・`nuvve-japan-2oku-funding`・`digitalgrid-bess-250mw-2026-11`・`digitalgrid-bess-200mw-2026-10`・`digitalgrid-jukyu-150mw-2026-11`・`bluefield-aggregation-150mw-2026-11`・`bluefield-aggregation-100mw-2026-08`・`port-tensor-sassor-aggregation-2026-10`・`tensor-energy-rising-lv-bess-partnership-2026-07`）と、RS アセットアドバイザーズの既存 4 本（`pr-2024-12-20-rs-1`〜`pr-2025-04-18-rs-4`・三菱ＨＣキャピタルエナジー／前田建設工業／芙蓉総合リース／三井住友信託銀行との協業）を題名で見た。どれも別の出来事。
3. **CATEGORY_OVERRIDE** に 7 slug を足した（`scripts/import-news.ts`・経緯コメント「週次ニュース便 12/11（2026-12-11 起草・対象 12/4 12:00〜12/11 19:00 配信）」）。値は各件の `_category` と全部一致することを機械で確かめた（連系 2・投資 1・技術 2・市場統計 2）。合わせ先として便が挙げた 7 slug の既存の値も同じ区分。
4. **dry run**: ok 7（新規 7・skip 0・err 0）。
5. **パイロット** `--limit 2 --apply`（20:40:50〜55）: Tensor（id `68x78-ponm6a`）・BlueBank（id `wux90391p`）→ GET 照合（title・lead・body・tags・sourceName・sourceUrl・category）全欄一致。
6. **残り 5 件** `--skip 2 --apply`（20:41:10〜19）: ok 5・err 0。news 1,492 → **1,499**。
7. **全 7 件の GET 照合**: 7 件とも全欄一致。

| slug | id | category |
|---|---|---|
| tensor-univers-novis-fukushima-lv100-2026-12 | 68x78-ponm6a | 連系 |
| bluebank-ownersfund-energy-tome-2026-12 | wux90391p | 投資 |
| rsaa-saft-tepco-area-2projects-2026-12 | 7_m42z709 | 技術 |
| nuvve-tainai-hirakida-jepx-2026-12 | vrw8-rk65r1 | 連系 |
| powerx-banpu-aizuwakamatsu-delivery-2026-12 | zb6mkoz68 | 技術 |
| bluefield-aggregation-200mw-2026-12 | s80jimrc89 | 市場統計 |
| digitalgrid-bess-300mw-2026-12 | vj38wa-bajre | 市場統計 |

- 原稿からの変更: なし（JSON のまま送った）。

## ■2 projects の同定照合（読むだけ・書込 0）

projects を全件 GET（**453 件**）。

- `powerx-banpu-aizuwakamatsu-delivery-2026-12` ↔ `banpu-fukushima-bess`（id `sl9lnsskyf4h`）:

| 欄 | projects の値 | 発表（12/10 パワーエックス） |
|---|---|---|
| name | 福島県特別高圧蓄電所（バンプージャパン） | 会津若松蓄電所 |
| prefecture／city | 福島県／（空） | 福島県会津若松市 |
| status | 計画中 | 納入完了・現地の設置と検収を終え、今後、系統への接続 |
| outputMw／capacityMwh | 26／109.6 | PCS出力 26 MW／公称容量 109.6 MWh（40台） |
| operator | バンプージャパン株式会社 | 事業者：会津若松バッテリー事業合同会社（バンプージャパン株式会社の出資先） |
| cod | 2028年 | 運転開始時期：2027年度（予定） |
| sourceUrl | `…/000000164.000109041.html`（2025年6月の受注の発表） | `…/000000288.000109041.html` |

  - 気づき（ユウの projects 便に）: 同じ sourceUrl（2025年6月の受注の発表）を持つ projects が ほかに 2 件ある。`banpu-miyazaki-bess`（宮崎県特別高圧蓄電所・計画中・26／109.6・2028年）と、`pr-219mwh-bess`（name「バンプージャパンから合計219MWhの系統用蓄電システムを受注」・**建設中**・26／219・operator パワーエックス・**cod「2025-06-05」＝発表日**・prefecture 空）。後者は受注の発表を 1 件の蓄電所として取り込んだ行に見える（福島と宮崎の 2 拠点の合計 219MWh）。書いていない。
- `nuvve-tainai-hirakida-jepx-2026-12`: 「胎内」「平木田」「テクノナガイソラーレ」「NUVVE」を含む projects 0 件＝該当なし。
- `bluebank-ownersfund-energy-tome-2026-12`: 「登米」「OwnersFund」「BlueBank」を含む projects 0 件＝該当なし。
- `tensor-univers-novis-fukushima-lv100-2026-12`・`rsaa-saft-tepco-area-2projects-2026-12`: 所在地の記載がないので同定していない（便のとおり）。

## ■3 本番照合（素の URL・script を除いた初期 DOM）

- webhook のビルド: POST 7 件で `4b45b7d` に 7 本（20:41:07〜20:41:30 に開始）。20:57:42 に 1 本（20:41:30 開始）が公開・ほか 6 本は取り消し（Canceled from the Vercel Dashboard＝失敗ではない）。同じ commit の push のビルド（184 行の commit・20:38:21 開始）も 20:48:59 に success。`/build-info.json` の builtAt **20:53:31**（最後の POST〔20:41:19〕の後に始まったビルド）。待つ間は本番を見に行かず、GitHub の commit の状態だけを 1 分ごとに見た。
- 照合（20:58:57〜20:59:40・1 本ずつ約 5 秒あけ・1 回だけ・403 の challenge は出なかった）:

| ページ | HTTP・x-vercel-cache・age | 確かめたこと |
|---|---|---|
| `/build-info.json` | 200 | builtAt 2026-12-11T20:53:31+09:00 |
| `/news` | 200・HIT・age 76（20:57:46 ごろの生成＝公開〔20:57:42〕の後） | 「**1246件中**」（12/8 の 1,239 件＋7）・新規 7 件の題名 7/7 が本文に |
| 新規 7 本 `/news/{slug}` | 7 本とも 200・PRERENDER・0 | 7 本とも `<title>` と本文に題名・リードが本文に・数字 **71 個**（7 件の title・lead・body の数字）が script の外の本文に全部ある |

## IndexNow

`reports/weekly-news-2026-12-11.indexnow-urls.txt` の 8 URL（新規 7＋`/news`）。dry run（8 件・本番の鍵のファイル 200 一致・鍵 `605d…`）→ `--apply`（20:59:53）→ **1〜8 件目 HTTP 200（受理）**。記録 `reports/weekly-news-2026-12-11.indexnow.json`（鍵は記録に無い）。

## 申告

- 停止条件の操作 0（rm 系・push --force・.env の表示 0。`.env.local` は読み込みだけ）。microCMS は news の POST 7 と GET（news・projects）だけ。
- 一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\wn1211\`: `pr\`〔一次 7 本〕・`prod\`・`urls.txt`・`map.json`・`mut_0〜4.json`〔否定テストの写し〕・`news_all.json`・`news_after.json`・`projects_all.json`・`pilot.log`・`rest.log`・`chknews.py`）にだけ作った。消していない。
- IndexNow の URL 一覧は最初 Python の出力で改行が CRLF になったので、`sed` で LF に直してから使った（ファイルは消していない）。
- `_QUEUE.md` の 185 行を DONE にした。30 分後の本番の確かめはユウ。CC は 1 回見て終えた。

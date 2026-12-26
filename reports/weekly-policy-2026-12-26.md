# 週次政策の追い便 12/26 — policy-events POST 2・PATCH 2 の報告（CC・`_QUEUE.md` 231 行）

## (0) 読んだ原稿

- 原稿: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\週次政策_追い便_policy-calendar投入_2026-12-26.md`（最終更新 2026-12-26 11:05・9,155 バイト・sha256 の先頭 16 桁 `70e9fe44c1b7a7dd`＝`_QUEUE.md` と一致）
- 値の正: 同フォルダの `週次政策_追い便_policy-calendar投入_2026-12-26.data.json`（最終更新 2026-12-26 11:05・12,285 バイト・sha256 の先頭 16 桁 **`cd1f1be4f8f7ea96`**＝原稿の値と一致）。post[] 2 件（どちらも `optional: false`）・patch[] 2 件（どちらも `required: true`）。リポに `reports/weekly-policy-2026-12-26.data.json` として写した（値は変えていない・写しの sha256 も同じ）。
- GO: `_QUEUE.md` 231 行（READY: ユウ 12/26 11:05・GO: EDAさん 12/26 11:07「Goして　任せます」＝PATCH 2 件の事前承認を含む）。230 行（今週のまとめ便）が DONE になってから着手した（同時に走らせていない）。READY の解説の便 2 本（228・229 行）は触っていない。
- 実行開始: **2026-12-26 16:46 JST**・main の HEAD **`43a44ea`**（230 行の commit）。webhook は止めていない（書込 4 件）。
- 道具: `scripts/post-policy-events-2026-12-26.ts`（新規・`scripts/post-policy-events-2026-12-25.ts` の写し）。既定 dry run・本実行は `--apply`。12/25 からの変更は原稿 §3 のとおり:
  1. 既定のデータの場所を `reports/weekly-policy-2026-12-26.data.json` に。
  2. 重複の語の組をこの便の 2 slug に: ① sourceUrl に「005_09_00」、または title に「インバランス料金」＋「300円」／② title に「2026年度上期」＋「取引実績」。
  3. PATCH B の条件（`--cond-b-html`）と C・D・E の日付の番人（ASOF_KEYS・ASOF_DAY）を外した。時刻の判定（`_startJst`）の仕組みは残した（この便の行には `_startJst` が無い＝「時刻の判定: なし（開催済みの行）」と出る）。
  - PATCH の `set` に `title` がある（A）。12/25 の道具は `set` の各キーをそのまま PATCH の本文に入れる作りで、期待値の照合にも `expected.title` が入っている＝足した物は無い（効くことは下の (1)5 で確かめた）。
  - `npm run type-check` PASS。
- **経産省の資料（① の `005_09_00.pdf`・A の第11回 資料2 `011_02_00.pdf`）と ② の取引所のサイトは取りに行っていない**（原稿 §4 手順 2）。sourceUrl の生死も確かめていない。原稿 §5 の、ユウが 12/26 に読んだ中身を正とした。

## (1) 確かめ

1. **一次の取り直し**（A・B・素の curl・UA なし・`-L`・1 回ずつ・2 秒あけ・16:47:36〜16:47:39）: 2 本とも HTTP 200・転送 0（`scratchpad\wq1226\primary\`・照合ログ `check.log`）。
   - A 東京電力パワーグリッド `…/renewable/adjustment/20260724_01.html`（40,009 バイト・UTF-8）: 「2026年8月1日より運用を開始することが整理されました」「上限数は11件」（「東京電力パワーグリッド株式会社における上限数は11件となります。」）「2026年7月31日までに受付済み」「2026年7月31日までに受付がなされていない」がすべて在る。ページの日付は「**2026年7月24日 (2026年10月7日追記)**」。
     - 気づき: 原稿 §5 は 10 月 7 日の追記に触れていない。本文を読むと、追記は FAQ（`pdf/20261007_FAQ_tso_v1.pdf`「制度に関するＦＡＱは こちら」）の案内で、上の 4 つの文（上限数 11 件・8 月 1 日・7 月 31 日の扱い）は追記の後も同じ。A の置換後の文（「東京電力パワーグリッドは2026年7月24日に、同社の上限数を11件と公表」）と食い違わないので、止めずに進めた。FAQ の PDF は開いていない。
   - B OCCTO `iinkai/gridcode/23.html`（41,640 バイト・Last-Modified: Fri, 25 Dec 2026 07:45:12 GMT）: 「議事録掲載までの間、検討会当日の録画ファイルを公開いたします。」・「**更新日：2026年12月25日**」（更新日の表記はこの 1 か所だけ＝新しくなっていない）・「第23回グリッドコード検討会は、開催済」が在る。
2. **事前の重複確認**（#87・全件 GET）: policy-events **全 177 件（kind 未設定 129・業界 48）**＝12/25 の便の後と同じ。
   - POST の 2 slug は 0 件。
   - ① sourceUrl に「005_09_00」0 件・title に「インバランス料金」＋「300円」0 件／② title に「2026年度上期」＋「取引実績」0 件。
   - PATCH の 2 件: slug から解決した id は原稿の id と一致（A `o8_zpz7158`・B `6i858yez9v`）。updatedAt（A 2026-07-03T04:27:19.458Z・B 2026-12-25T11:45:17.048Z）・status・sourceUrl・description の文字数（A 485・B 1,383）・A の題名がすべて原稿の expected と一致（中止 0）。
3. **select の実在**（#106）: eventType「公表」・status「終了」・category「公表」「需給調整市場」は v4 スキーマの選択肢に実在・配列。kind・relatedTopics・eventTopics は []。endDate・registrationDeadline は送っていない。POST で送る欄は 12（`_no`・`_importance`・`optional` は送らない）。
4. **dry run**（16:48）: POST 2・PATCH 2・skip 0・中止 0・失敗 0。
   - PATCH A: 置換元 3 つとも description にちょうど 1 回・送る欄は status（予定 → 終了）・title・description（485 → **553** 字＝原稿の `_afterLen`）。
   - PATCH B: 置換元 1 回・送る欄は description（1,383 → **1,436** 字＝原稿の `_afterLen`）。
   - 置換後の全文は、A・B とも原稿の `_afterDescription` と**全文一致**（文字数だけでなく）。POST の description も JSON と一致。
5. **`expected.title` の照合が効くことの確かめ**（dry run・書込 0）: A の `expected.title` の「運用開始」を「運用終了」に変えた写し（scratchpad `wq1226\neg_title.data.json`）を `--only=A` で流す → 「[中止] 現在値が原稿の期待値と違う: title 現在=接続検討数の事業者別上限 運用開始（予定）─ …」で止まった。
6. **② の説明の「当サイトは、この資料をもとに、需給調整市場の収益を試算するツールと、数字の読み方の解説の値を更新している」**: 12/24 の commit `52b7c53`（需給調整市場の値を 2026年度上期に・`/tools/balancing-revenue` の既定・`/tracker/imbalance` の上期の表ほか）で実際に更新済み＝事実と合う。
7. 「」の逐語: ① の「電力・ガス監視等委員会からの建議を受けた対応について」「令和８年度からは当面の間、300円/kWhとし」と ② の「2026年度上期の取引実績について」は、一次を取りに行っていないので CC では照らしていない（原稿 §5 の逐語を正とした）。A・B の置換後の新しい文に「」は無い。

## (2) 書込

- **本実行**（16:49:17〜16:49:29 JST）:
  - **POST 2**: 2 件とも **全 12 field が送信値と一致**（#106）。① `meti-imbalance-price-cap-300yen-2026-10` → id **`2r5mqb6p53`**（publishedAt 2026-12-26T07:49:21.897Z）・② `eprx-torihiki-jisseki-2026-kamiki-2026-12` → id **`zpd-2c0vzs`**（07:49:23.943Z）。
  - **PATCH 2**: 2 件とも「送った field が送信値と一致・送っていない field の変化 0」（#106・#122）。A は status（予定 → 終了）・title・description（485 → 553 字）、B は description（1,383 → 1,436 字）。
  - 後の件数: **全 179 件（kind 未設定 131・業界 48）**（177 → 179）。
- POST 2 件・PATCH 2 件・skip 0・中止 0・失敗 0。
- **冪等の確かめ**（dry run で再実行）: POST 0・PATCH 0・**skip 4**（POST 2 は slug 既存・PATCH 2 は全項目が適用済み）・中止 0。
- 記録: `reports/weekly-policy-2026-12-26.dry.json`・`.apply.json`（PATCH は送った欄の before と after）・`.rerun.json`。microCMS の呼び出しは本実行で GET 14・POST 2・PATCH 2。

## (3) 原稿からの変更点

**なし**（POST 2 件・PATCH 2 件とも JSON のまま送る）。

## (4) 本番の確認

- **webhook のビルド**（GitHub の commit status・`43a44ea`）: 書込 4 件に応じて 4 本（`6ELRKE` 16:49:31・`DCZa7W` 16:49:33・`HVjqv5` 16:49:36・`4TtRfc` 16:49:38 開始）。**最後に始まった `4TtRfc` が 17:00:11 に success**、間の 3 本は同じ時刻に failure（Canceled＝いつもどおり）。230 行の報告の push のビルド `GRAmN5`（16:45:58 開始）は 16:53:03 に success（書込はこのビルドの途中に行った。どのビルドも同じ commit を作るので、本番に出る中身は変わらない）。待つ間は本番を見に行っていない（1 分ごとに commit status だけ）。
- **`/policy-calendar`**（素の URL・クエリ無し・1 回・17:00:45）: HTTP 200・x-vercel-cache **PRERENDER**・age **0**。見える文字（script・style・`<!-- -->` を除く）で:
  - ① の題名 **1 回**・② の題名 **1 回**（説明の全文もそれぞれ 1 回）。
  - A の新しい題名「接続検討数の事業者別上限（8月1日から運用）─ …」**1 回**・古い題名 **0**・「運用開始（予定）」**0**。置換後の文 3 つは各 1 回・置換元は 3 つとも 0・説明の全文 1 回。
  - B の「検討会当日の録画が同ページで公開されている」**1 回**（説明の全文 1 回）。
  - JSON-LD の numberOfItems **121**（2 か所）＝原稿の見込み（119 → 121）どおり。表示の窓の外に出た行は無い。

## IndexNow

- 17:00:56〜17:01:00: `/policy-calendar` の **1 URL** を 1 回。dry run（鍵 605d…・本番の鍵のファイル 200・中身一致）→ `--urls=reports/weekly-policy-2026-12-26.indexnow-urls.txt --apply --log=reports/weekly-policy-2026-12-26.indexnow.json` で **HTTP 200（受理）**。ログに鍵は入っていない。
- 30 分後の確かめはユウ（CC は待たない）。

## (5) 申告・気づき

- **A の一次（東京電力パワーグリッド）は 2026年10月7日に追記されていた**（ページの日付「2026年7月24日 (2026年10月7日追記)」）。追記は FAQ の PDF の案内で、A が使う 4 つの文（上限数 11 件・8 月 1 日・7 月 31 日の扱い 2 つ）は変わっていない＝止めずに書いた。FAQ の中身は見ていない（ユウへ。必要なら次の便で）。
- 原稿 §5 の残り（第15回 次世代電力系統WG〔12/28〕の終了の処理・第23回 グリッドコード検討会の議事録）は、この便では触っていない（次の金曜の政策便）。
- 一時物はすべて scratchpad（リポジトリの外）の `wq1226\` に置いた（一次の HTML・照合ログ・否定テストのデータ・dry run と本実行のログ・本番の HTML）。消していない。
- commit: 道具 `scripts/post-policy-events-2026-12-26.ts`・データの写し `reports/weekly-policy-2026-12-26.data.json`・`.dry.json`・`.apply.json`・`.rerun.json`・IndexNow の一覧とログ・本報告。`src/data/substations/*.json` と `scripts/experimental/operators/alias-expansion-report.json`（この便の前からの作業ツリーの変更）は入れていない。

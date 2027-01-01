# 今週のまとめ便 1/1 — ニュース 1 件 POST 報告（2027-01-01・CC・`_QUEUE.md` 246 行）

microCMS 書込は **news の POST 1 件だけ**（PATCH・DELETE・PUT 0）。ほかの API への書込 0。

## ■0 申告

- 読んだ便ファイル: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\今週のまとめ便_2027-01-01_ニュース1件_Claude_Code投入_ユウ.md`
  - 6,065 バイト・最終更新 2027-01-01 18:56・sha256 の先頭 16 桁 `0031fe9b5996b834`（`_QUEUE.md` と一致）
- GO: `_QUEUE.md` 246 行（READY: ユウ 1/1 18:57・GO: EDAさん 1/1 21:06「GOしてください」＝4 本まとめての GO）。上の 245 行（週次政策）が DONE になってから着手した（同時に走らせていない）。
- 実行開始: **2027-01-01 22:42 JST**・main の HEAD **`aecab33`**（245 行の報告の commit・origin/main と同じ）
- 入力 JSON: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\news-import-2027-01-01_今週のまとめ_ユウ.json`
  - 5,602 バイト・最終更新 2027-01-01 18:55・sha256 の先頭 16 桁 **`1e979d2da3d8edf5`**（便の値と一致）。
  - `scripts/news-import-2027-01-01-weekly.json`（同じ名前のファイルは無かった）にコピーして使った（コピーの sha256 も同じ・原本は変更なし）。
- webhook は止めていない（1 件）。
- #127: 新しい slug の本番 URL（`/news/news-weekly-2027-01-w1`）は POST の前に開いていない（重複確認は microCMS の GET）。

## ■1 ニュース POST（1 件）

### 書く前の確かめ（読むだけ・22:42 に news 全 1,541 件を GET〔fields=id,slug,title,lead,body,publishedAt・orders=-publishedAt,-createdAt・id の重複 0〕して照らした）

1. **slug**: `news-weekly-2027-01-w1` と完全一致の既存 0 件。既存の `news-weekly-*` は 7 本（`-2026-07`・`-08-w2`・`-08-w4`・`-09-w1`・`-09-w2`・`-09-w4`・`-12-w4`）。
2. **当サイトへのリンク**: body の href は **9 本・すべて `/news/<slug>` の相対パス**（http 始まり 0・重複 0）。9 の slug は **すべて microCMS の news に在る**（publishedAt は 12/28 が 6 本・12/30 が 3 本＝便の「12/28 と 12/30 に載せた 9 本」どおり）。
3. **節ごとの数字・月日**: 4 つの節それぞれで、段落（リンクの文字を除く）に出る月日・年・数字＋単位を、**その節のリンク先の記事の title・lead・body**（NFKC・タグを除く・丸数字の ①〜④ は除く）と機械で照らした: **43 個・不一致 0**。
   - 数え方の違い: ユウは 1/1 に 35 個と数えた。こちらの道具（12/26 の `chk.py` のまま）は「2026年」「10月」のように年と月を別の語に切り、「6」「2700」など単位の無い数字も数えるので多い。不一致はどちらも 0。
   - 題名の数字（12月25日・29・6・49.4MWh・2）と lead の月日（2026年・12月25日・12月29日）も、9 本の和に在る。「4つ」は節の数（記事の中の数字ではない）。
4. **評価の語と、リンク先に無い事実**: 4 つの段落を読んだ。業界初・最大級・注目・急増などの評価の語は **0**（22 語を機械でも数えた）。数字以外の事実の語と発表日（社名・地名・施設名・「本格稼働」「運転開始前」「保有目的」「残代金」「猶予」「設置を回避すべき区域」「事前協議」など）**102 個**を、その語を書いた段落のリンク先の記事と機械で照らした: **リンク先に無い語 0**。言い回しが効く 5 か所は記事の文を読んで確かめた（Tensor の「申込件数は9,000件、出力ベースでは460MWを超え」・三ッ星の「名称…出力・容量は、今回の開示に記載がない」・Birdman の「譲渡先、譲渡価額、譲渡の時期は、いずれも決まっていない」・薩摩伊佐の「構内の工事は、予定どおり2027年1月中に完了する見込み」・中津川市の「既に設置工事に着手している事業者や運用中の事業者には、事前協議等の手続きは適用されない」）。

→ 4 つとも合ったので POST した。

### 手順と結果

- **CATEGORY_OVERRIDE**: `scripts/import-news.ts` に `'news-weekly-2027-01-w1': '市場統計'` を経緯のコメント付きで 1 行足した（`'news-weekly-2026-12-w4'` の行と同じ形）。`npm run type-check` PASS。
- **dry run**（22:44:01）: ok 1・skip 0・err 0・category **市場統計**（override）。送る欄は slug・title・lead・body・sourceName・category だけ（`_category`・`categorySuggestion` は送らない・sourceUrl と tags は JSON に無い＝12/26 の `news-import-2026-12-26-weekly.json` と同じ形）。
- **`--apply`**（22:44:13〜22:44:17）: `[ok] news-weekly-2027-01-w1 — created id=chp_4b0_wnz`・ok 1・skip 0・err 0・**news 1,541 → 1,542**。
- **GET 照合**（#106・22:44）: totalCount 1・id `chp_4b0_wnz`・publishedAt `2027-01-01T13:44:15.745Z`・category `["市場統計"]`・sourceUrl と tags の欄は無い。
  - title・lead・sourceName は送った値と**完全一致**。
  - body は文字列としては不一致（2,243 → 2,259 字）。差は見出し 4 つの id が microCMS で振り直されたことだけ（`hw01-01`〜`hw01-04` → `h17bd1023d1`・`h743c9574d7`・`h47523ec636`・`hdb0a2de595`＝#122 の richEditor の正規化）。**見出しの id を除けば全文一致**・見える文字も一致。
  - リンクは **9 本・すべて相対パスのまま**（`/news/…`・並びも同じ）・h2 は 4 つ。

## ■2 本番照合と IndexNow

- **webhook のビルド**: POST（22:44:17）の 9 秒後に始まった 1 本だけ（`B5on5t`・22:44:26 開始）。GitHub の commit status（`aecab33`）で **success 23:04:00**（約 20 分。いつもの 12 分より長い）。ほかに POST の後に始まったビルドは無い。待つ間は本番を見に行っていない（1 分ごとに commit status だけを見た・`scratchpad\nw0101\wait1.log`）。`/build-info.json` の builtAt は **2027-01-01T22:59:46+09:00**。
- **本番照合**（素の URL・クエリ無し・1 回ずつ・5 秒あけ）:
  - 23:05:04 `/news/news-weekly-2027-01-w1`: **HTTP 200**・x-vercel-cache **PRERENDER**・age **0**。`<title>` は題名＋「 | 蓄電所ネット」。見える文字（script・style・`<!-- -->` を除く）に題名が在る（2 回）・**見出し 4 つ**すべて在る・段落 4/4 が見える文字に在る・本文のリンク **9/9**（`href="/news/…"` の相対パス）。
  - 23:05:10 `/news`: **HTTP 200**・x-vercel-cache **PRERENDER**・age **0**。「**今週のまとめ**」の枠が出て、その直後にこの記事の題名（`/news/news-weekly-2027-01-w1` へのリンク）が在る。一覧の件数は「**1289件中**」。前回のまとめ（`news-weekly-2026-12-w4`）へのリンクは一覧側に 1 本残っている（枠ではない）。
- **IndexNow**（23:05:32）: `/news/news-weekly-2027-01-w1` と `/news` の **2 URL** を 1 回。dry run（鍵 605d…・本番の鍵のファイル 200・中身一致）→ `--urls=reports/news-weekly-roundup-2027-01-01.indexnow-urls.txt --apply --log=reports/news-weekly-roundup-2027-01-01.indexnow.json` で **HTTP 200（受理）**。ログに鍵は入っていない。
- 40 分後の確かめはユウ（CC は待たない）。

## ■3 申告・気づき（CC）

- 一時物はすべて scratchpad（リポジトリの外）の `nw0101\` に置いた（`news_all.json`・`chk.py`・`facts.py`・`get_all.ts`・`get_one.ts`・`get_check.ts`〔12/26 の `wr1226\` からの写し〕・各ログ・`get_after.json`・`prod\`）。消していない。
- `get_check.ts` は body を「不一致」と出す（見出しの id の振り直しを区別しない作り）。中身は上の GET 照合のとおり、見出しの id を除けば全文一致。
- `/news` の枠は、いちばん新しい記事の publishedAt とまとめの publishedAt の差が 10 日（`WEEKLY_FRESH_DAYS`）を超えると出さない作り（12/26 の報告のとおり）。このまとめの publishedAt は 2027-01-01 22:44 JST なので、2027-01-11 22:44 JST より後に載った記事があると、次のビルドから枠から外れる（記事のページはそのまま）。
- commit: `scripts/import-news.ts`（CATEGORY_OVERRIDE 1 行＋コメント 1 行）・`scripts/news-import-2027-01-01-weekly.json`（入力の写し）・本報告・IndexNow の URL 一覧とログ。`src/data/substations/*.json` と `scripts/experimental/operators/alias-expansion-report.json`（この便の前からの作業ツリーの変更）は入れていない。

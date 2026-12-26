# 今週のまとめ便 12/26 — ニュース 1 件 POST 報告（2026-12-26・CC・`_QUEUE.md` 230 行）

microCMS 書込は **news の POST 1 件だけ**（PATCH・DELETE・PUT 0）。ほかの API への書込 0。

## ■0 申告

- 読んだ便ファイル: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\今週のまとめ便_2026-12-26_ニュース1件_Claude_Code投入_ユウ.md`
  - 5,508 バイト・最終更新 2026-12-26 11:00・sha256 の先頭 16 桁 `b454a2568cc1e591`（`_QUEUE.md` と一致）
- GO: `_QUEUE.md` 230 行（READY: ユウ 12/26 11:00・GO: EDAさん 12/26 11:07「Goして　任せます」）。GO の 230・231 のうち上の 230 から着手した（231 はこの便が DONE になってから）。
- 実行開始: **2026-12-26 16:27 JST**・main の HEAD **`56255f7`**（221 行の報告の commit・origin/main と同じ）
- 入力 JSON: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\news-import-2026-12-26_今週のまとめ_ユウ.json`
  - 7,804 バイト・sha256 の先頭 16 桁 **`7ad5e31a6ca09aef`**（便の値と一致）。
  - `scripts/news-import-2026-12-26-weekly.json`（同じ名前のファイルは無かった）にコピーして使った（コピーの sha256 も同じ・原本は変更なし）。
- 他の GO 便とは同時に走らせていない（着手時に node・tsc のプロセス 0）。webhook は止めていない（1 件）。
- #127: 新しい slug の本番 URL（`/news/news-weekly-2026-12-w4`）は POST の前に開いていない（重複確認は microCMS の GET）。

## ■1 ニュース POST（1 件）

### 書く前の確かめ（読むだけ・16:28 に news 全 1,531 件を GET〔fields=id,slug,title,lead,body,publishedAt・orders=-publishedAt,-createdAt・id の重複 0〕して照らした）

1. **slug**: `news-weekly-2026-12-w4` と完全一致の既存 0 件。`news-weekly-2026-1` で始まる slug も 0 件。既存の `news-weekly-*` は 6 本（`-2026-07`・`-08-w2`・`-08-w4`・`-09-w1`・`-09-w2`・`-09-w4`）。
2. **当サイトへのリンク**: body の href は **18 本・すべて `/news/<slug>` の相対パス**（http 始まり 0・重複 0）。18 の slug は **すべて microCMS の news に在る**（どれも publishedAt 2026-12-25＝12/25 の取りこぼしニュース便 4 本〔周南・豊岡・境港・ジェリービーンズグループ〕と週次ニュース便 14 本）。
3. **節ごとの数字・月日**: 5 つの節それぞれで、段落（リンクの文字を除く）に出る月日・年・数字＋単位を、**その節のリンク先の記事の title・lead・body**（NFKC・タグを除く・丸数字の ①〜⑤ は除く）と機械で照らした: **75 個・不一致 0**（ユウの 12/26 の照合と同じ）。
   - 題名の数字（12月9日・24・48.8MW・3・49.1MW・20年間・2MW）と lead の月日（2026年・12月9日・12月24日）も、18 本の和に在る。「5つ」は節の数（記事の中の数字ではない）。
   - 道具: `scratchpad\wr1226\chk.py`（ログ `chk.log`）。
4. **評価の語と、リンク先に無い事実**: 5 つの段落を読んだ。業界初・最大級・注目などの評価の語は **0**。数字以外の事実の語（社名・地名・施設名・契約や手続きの語など）128 個を、その段落のリンク先の記事と機械で照らした（`facts.py`・ログ `facts.log`）: リンク先に無いのは **1 つだけ**で、①の「この変更による計画の遅れはないとしています」の「遅れ」。リンク先 `rstech-otawara-spc-henkou-2026-12` の lead は「今回の変更による計画の**遅延**はないとしている」＝同じ事実の言い換えで、新しい事実ではない。ほかに、記事に無い事実は見当たらなかった。

→ 4 つとも合ったので POST した。

### 手順と結果

- **dry run**（16:28）: ok 1・skip 0・err 0・category **市場統計**（override）。送る欄は slug・title・lead・body・sourceName・category だけ（`_category`・`categorySuggestion` は送らない・sourceUrl と tags は JSON に無い＝`news-import-2026-09-w7-weekly.json` と同じ形）。
- **CATEGORY_OVERRIDE**: `scripts/import-news.ts` に `'news-weekly-2026-12-w4': '市場統計'` を経緯のコメント付きで 1 行足した（`'news-weekly-2026-09-w4'` の行と同じ形）。
- **`--apply`**（16:29:14〜16:29:18）: `[ok] news-weekly-2026-12-w4 — created id=0mvxi46c0`・ok 1・skip 0・err 0・**news 1,531 → 1,532**。
- **GET 照合**（#106・16:29）: totalCount 1・id `0mvxi46c0`・publishedAt `2026-12-26T07:29:18.350Z`・category `["市場統計"]`・sourceUrl と tags の欄は無い。
  - title・lead・sourceName は送った値と**完全一致**。
  - body は文字列としては不一致（3,498 → 3,522 字）。差は 2 種類だけ: (a) 見出し 5 つの id が microCMS で振り直された（`hw12-01`〜`hw12-05` → `hecb6da916e` ほか・#122 の richEditor の正規化）、(b) 「D&Dソーラー」の `&` が `&amp;` で保存された。**この 2 つを除けば全文一致**・見える文字は一致・タグの並び 56 個も一致。
  - リンクは **18 本・すべて相対パスのまま**（`/news/…`）・h2 は 5 つ。
  - 申告: 最初のタグの並びの照合が「不一致」と出たのは、こちらの照合の書き方の誤り（属性の切り落とし方）で、書き直して一致を確かめた。

## ■2 本番照合と IndexNow

- **webhook のビルド**: POST（16:29:18）の 9 秒後に始まった 1 本だけ（`HN6coC`・16:29:27 開始）。GitHub の commit status（`56255f7`）で **success 16:43:40**。ほかに POST の後に始まったビルドは無い。待つ間は本番を見に行っていない（1 分ごとに commit status だけを見た・`scratchpad\wr1226\deploy_wait.log`）。
- **本番照合**（素の URL・クエリ無し・1 回ずつ・5 秒あけ）:
  - 16:44:31 `/news/news-weekly-2026-12-w4`: **HTTP 200**・x-vercel-cache **PRERENDER**・age **0**。`<title>` は題名＋「 | 蓄電所ネット」。見える文字（script・style・`<!-- -->` を除く）に題名が在る（2 回＝見出しとパンくず等）・**見出し 5 つ**すべて在る・段落 5/5 が見える文字に在る・本文のリンク **18/18**（`href="/news/…"` の相対パス）。
  - 16:44:37 `/news`: **HTTP 200**・x-vercel-cache **PRERENDER**・age **0**。「**今週のまとめ**」の枠が出て、その直後にこの記事の題名（`/news/news-weekly-2026-12-w4` へのリンク）が在る。一覧の件数は「**1279件中**」（12/25 の便の後の 1278 から 1 増えた）。
- **IndexNow**（16:45:03〜07）: `/news/news-weekly-2026-12-w4` と `/news` の **2 URL** を 1 回。dry run（鍵 605d…・本番の鍵のファイル 200・中身一致）→ `--urls=reports/news-weekly-roundup-2026-12-26.indexnow-urls.txt --apply --log=reports/news-weekly-roundup-2026-12-26.indexnow.json` で **HTTP 200（受理）**。ログに鍵は入っていない。
- 30 分後の確かめはユウ（CC は待たない）。

## ■3 申告・気づき（CC）

- 一時物はすべて scratchpad（リポジトリの外）の `wr1226\` に置いた（`news_all.json`・`chk.py`・`facts.py`・`get_one.ts`・`get_check.ts`・`get_all.ts`・`wait.sh`・各ログ・`prod\`）。消していない。
- 実行開始の時刻を最初に `TZ=Asia/Tokyo` で取ったところ、この PC の Git Bash では効かず UTC（07:27）が出た。`TZ=JST-9` で取り直した（16:27）。控えのファイル `start.txt` には両方の行が残っている。
- 次のまとめ: 便の起草メモのとおり、毎週続けるかは未定（定時のタスクは無い）。`/news` の枠は、いちばん新しい記事の publishedAt とまとめの publishedAt の差が 10 日（`WEEKLY_FRESH_DAYS`・`src/lib/news-shelves.ts`）を超えると出さない作りなので、2027-01-05 16:29 JST より後に載った記事があると、次のビルドからこのまとめは枠から外れる（記事のページはそのまま）。
- commit: `scripts/import-news.ts`（CATEGORY_OVERRIDE 1 行＋コメント 1 行）・`scripts/news-import-2026-12-26-weekly.json`（入力の写し）・本報告・IndexNow の URL 一覧とログ。`src/data/substations/*.json` と `scripts/experimental/operators/alias-expansion-report.json`（この便の前からの作業ツリーの変更）は入れていない。

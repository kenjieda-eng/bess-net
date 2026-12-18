# 週次政策 12/18 の追い便（経産省の翌週の会議）— policy-events POST 3 の報告（CC・`_QUEUE.md` 205 行）

## (0) 読んだ原稿

- 原稿: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\週次政策_policy-calendar投入_2026-12-18b_経産省追い便.md`（最終更新 2026-12-18 22:36・10,351 バイト・sha256 の先頭 16 桁 `75ce472e46b2b5a0`＝`_QUEUE.md` と一致）
- 値の正: 同フォルダの `週次政策_policy-calendar投入_2026-12-18b_経産省追い便.data.json`（最終更新 2026-12-18 22:36・4,969 バイト・sha256 の先頭 16 桁 **`c79116cb23245272`**＝原稿の値と一致）。post[] 3 件・patch[] は空。リポに `reports/weekly-policy-2026-12-18b.data.json` として写した（値は変えていない・写しの sha256 も同じ）。
- OneDrive の正本を読んだ（リポ直下の同名フォルダではない）。
- GO: `_QUEUE.md` 205 行（GO: ユウ 12/18 22:5x・EDAさん 22:50「はいGOしてください」）。GO はこの 1 本だけ。
- 実行開始: **2026-12-18 22:53 JST**・main の HEAD **`19f6229`**。webhook は止めていない（書込 3 件）。
- 道具: `scripts/post-policy-events-2026-12-18b.ts`（新規・`scripts/post-policy-events-2026-12-18.ts` の写し）。既定 dry run・本実行は `--apply`。12/18 からの変更は:
  1. 事前の重複確認の語の組を原稿 §2 手順 1(b) の 3 行に（回の番号だけを語にしない）。
  2. **時刻の判定**を足した: 実行時刻が各行の `_startJst` の 30 分前を過ぎていたら、その行は書かずに中止（① 2026-12-21 12:00・③ 12-24 15:30・② 12-25 08:30 JST まで）。`_startJst` は判定だけに使い、送っていない。
  3. この JSON の post[] は `optional` ではなく `required` を持つ（③ が `required: false`＝任意）ので、読み込みの直後に `optional = !required` とした（「（任意）」の表示と `--skip-optional` のため）。`required` も送っていない（送る欄は決まった 12 欄だけ）。
  4. patch[] は空（PATCH の処理は残したが 0 件）。
- 任意の行（③）: EDAさんの「入れない」の指示は無かったので、既定どおり入れた（`--exclude` なし）。
- **経産省の一次は CC では確かめていない**（原稿 §2 のとおり。www.meti.go.jp は素の curl で 403 になるため取りに行かず、sourceUrl の生死確認もしていない。原稿 §1 の、ユウが 12/18 22:34〜22:40 JST に内蔵ブラウザで読んだ逐語を正とした）。

## (1) 確かめと書込

1. **事前の重複確認**（#87・全件 GET）: policy-events **全 168 件（kind 未設定 120・業界 48）**。原稿は「12/18 本便の後の件数は 173 の見込み」としているが、本便（203 行）の後の実際の件数は 168（203 行の報告 `reports/weekly-policy-2026-12-18.md` (2) のとおり、173 は PATCH 5 件も足した数え違い）。差は原稿の見込みの側で、データの過不足ではない。
   - (a) POST の 3 slug は 0 件。
   - (b) 欄ごとの語の組: ① sourceUrl に「20261221_1k」・title に「電力安定供給」＋「第9回」0 件／② sourceUrl に「20261225_3k」・title に「第27回」＋「同時市場」0 件／③ sourceUrl に「20261224_2k」・title に「第121回」＋「調達価格」0 件。
2. **select の実在**（#106）: eventType「重要会議」・status「予定」・category「容量市場」「需給調整市場」「重要会議」は v4 スキーマ（`scripts/microcms-schema-policy-events-v4-2026-08-27.json`）の選択肢に実在・配列。kind・relatedTopics・eventTopics は []。endDate・registrationDeadline・venue・location は送っていない。
3. **時刻の判定**: 実行時刻（JST 2026-12-18 22:54〜22:55）は 3 行とも開始の 30 分前より前＝3 行とも書いてよい。判定が効くことは、scratchpad の写しで ① の開始を 2026-12-18 23:10 に変えた dry run で確かめた（「[中止] 実行時刻が開始の 30 分前（2026-12-18 22:40 JST）を過ぎている」と出て書込 0）。
4. **dry run**（22:54:43）: POST 3・中止 0・失敗 0。送る欄は 3 件とも 12 欄（JSON の値のまま）。
5. **本実行**（22:55:05〜22:55:15 JST）: **POST 3**（① → ③）。3 件とも **全 12 field が送信値と一致**（#106）。① `mxw34239x2k`・② `c87uknv5y`・③ `jor_5x4mb`。後の件数: **全 171 件（kind 未設定 123・業界 48）**。
6. **冪等の確かめ**（dry run で再実行・22:55:17）: POST 0・**skip 3**（slug 既存）・中止 0。
- POST 3 件・skip 0 件（時刻の判定で止めた行 0・重複で止めた行 0）。PATCH なし。
- 記録: `reports/weekly-policy-2026-12-18b.dry.json`・`.apply.json`・`.rerun.json`。microCMS の呼び出しは本実行で GET 10・POST 3。

## (2) 原稿からの変更点

**なし**（POST 3 件とも JSON のまま送った）。

## (3) 本番の確認

- webhook のビルド: 書込 3 件で `19f6229` に 3 本（22:55:19〜22:55:23 に開始）。公開 2 本（23:02:20 の GM…〔22:55:19 開始〕・**23:10:40 の BE…〔22:55:23 開始＝最後の POST の後〕**）・1 本は取り消し（Canceled from the Vercel Dashboard＝失敗ではない）。`/build-info.json` の builtAt **23:06:02**。待つ間は本番を見に行かず、GitHub の commit の状態を 1 分ごとに見た。
- 素の URL（キャッシュよけの引数なし・#112）を curl で 1 回ずつ（23:10:57 `/build-info.json`・23:11:03 `/policy-calendar`）:

| ページ | HTTP・x-vercel-cache・age | 確かめたこと |
|---|---|---|
| `/build-info.json` | 200・PRERENDER・0 | builtAt 2026-12-18T23:06:02+09:00 |
| `/policy-calendar` | 200・**PRERENDER・age 0**（Date 23:11:05）・688,361 バイト | JSON-LD の **numberOfItems 113**（原稿の期待 110 → 113）。**①〜③の題名と description が 3/3** script の外の本文に（各 1 回） |

- 30 分後の確かめ（鉄則 #5）は原稿 §2 手順 5 のとおりユウに任せる（CC は待っていない）。
- この報告の commit は道具・データの写し・記録だけ（ページは変わらない）。

## IndexNow

`reports/weekly-policy-2026-12-18b.indexnow-urls.txt` の 1 URL（`/policy-calendar`）。dry run（1 件・本番の鍵のファイル 200 一致・鍵 `605d…`）→ `--apply`（23:11:15）→ **HTTP 200（受理）**。記録 `reports/weekly-policy-2026-12-18b.indexnow.json`（鍵は記録に無い）。

## (4) 申告・気づき

- 停止条件の操作 0（rm 系・push --force・.env の表示 0。`.env.local` は読み込みだけ）。microCMS は policy-events の POST 3 と GET だけ。経産省のページには一度も取りに行っていない。
- 一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\wp1218b\`: `dry.log`・`apply.log`・`rerun.log`・`late-test.data.json`〔時刻の判定の試験の写し〕・`tsc.txt`・`prod\`・`chkprod.py`）にだけ作った。消していない。
- `npx tsc --noEmit` は道具を足した木で exit 0・誤り 0 件。

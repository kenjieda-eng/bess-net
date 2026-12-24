# 新しい記事の便 — 解説「2026年 系統用蓄電池の制度変更まとめ（接続・需給調整市場ほか）」を POST 1 件＋更新履歴に 1 件（2026-12-24・CC）

## (0) 開始
- 絶対パス: `C:\Users\kenji\Documents\GitHub\bess-net`
- 開始: 2026-12-24 09:32:58 JST
- HEAD: `337ef33`（origin/main も `337ef33`＝枠線の便の報告の後）
- `_QUEUE.md`: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md`（GO は本便の 1 行だけ・READY 0）
- 便: `新しい記事の便_2026年の系統用蓄電池の制度変更まとめ_POST1_Claude_Code投入_2026-12-24起草_ユウ.md` sha256 先頭 16 桁 `29ab3a58c9c6ddf1`（`_QUEUE.md` の行と一致）
- 入力 1: `explainer-post-2026-12-24_bess-rule-changes-2026_一次照合済み_ユウ.json` sha256 先頭 16 桁 `2b1c091fed8e186d`（一致。朝の版 `020a4205c9eb3643` ではない。フォルダに朝の版のファイルは無かった）
- 入力 2: `新しい記事の便_差分_2026-12-24_ユウ.patch` sha256 先頭 16 桁 `c8e726e76c6357fc`（一致）。`git apply --check`: ok（この時点ではまだ当てていない。当てるのは POST の後＝便 §4-5）。
- JSON の中身（CC が数えた）: slug `bess-rule-changes-2026`・題「2026年 系統用蓄電池の制度変更まとめ（接続・需給調整市場ほか）」・category `["市場制度"]`・導入 140 字・h2 8・表 1・箇条 3・内部リンク 10 本（解説 6・`/grid`・`/policy-calendar`・`/subsidies`・`/tracker/balancing-rules`）・出典 27 行（27 行とも URL つき）。`scripts/explainers/bess-rule-changes-2026.json` はまだ無い。
- `/explainer/bess-rule-changes-2026` は POST の前に開いていない（#127）。

## (1) 合格の線・形の検査・dry run・POST・verify・build・型
- `npx tsx scripts/check-explainer-quality.ts "<03_5月13日朝_実行>/explainer-post-2026-12-24_bess-rule-changes-2026_一次照合済み_ユウ.json"`（09:33:13）:
```
[check-explainer-quality] explainer-post-2026-12-24_bess-rule-changes-2026_一次照合済み_ユウ.json（bess-rule-changes-2026・枠 new）: 本文 4348 字・h2 8・表 1・箇条 3・問い 4・内部リンク 10・出典の URL 27
  ok   合格の線
exit 0
```
- `npx tsx scripts/post-explainer-json.ts "<同じ JSON>" --check-only`: 「ok 形の検査」・exit 0。
- `.env.local` をシェルに読み込み → フラグなし（dry run・09:33:19）: 「dry-run 同じ slug は無い。POST は未実行（本実行は --apply）」・exit 0。
- **`--apply`（09:33:32 → 09:33:38）**:
```
[post-explainer-json] <03_5月13日朝_実行>/explainer-post-2026-12-24_bess-rule-changes-2026_一次照合済み_ユウ.json
  slug: bess-rule-changes-2026 ／ 題 33 字 ／ 導入 140 字 ／ 本文 4348 字（タグ除く）／ 内部リンク 10 本 ／ category: 市場制度
  ok 形の検査
  ok POST bess-rule-changes-2026（id=7zv85vtrzkc・category 市場制度 を読み戻しで確認）
exit 0
```
- **POST の後の全欄の GET**（id `7zv85vtrzkc`・publishedAt／revisedAt `2026-12-24T00:33:34.747Z`＝09:33:34 JST）: slug・title・category・lead・sources・relatedTerms は送った JSON と**完全に同じ**。body は生の HTML では違う（リッチエディタが保存のときに形を変える・#122）が、文（タグと空白を除く・4,278 字）・リンクの行き先 10 本の並び・見出し 12 の並び・表 1・箇条 3 は**全部同じ**。
- 再 dry run（09:33:57）: 「skip 同じ slug が既にある（id=7zv85vtrzkc）。何も書かない」（冪等）。
- microCMS への書き込みは explainer の POST 1 件だけ（PUT・PATCH・DELETE 0）。webhook は止めていない（便のとおり・POST 1 件で build 1 本）。
- 差分を当てた（`src/data/site-history.ts` の先頭に N18）。N18 の `ref` の `<実行日>` を `2026-12-24` に（本番に出るのも 12/24 の見込み＝`date` は差分のまま 2026-12-24）。JSON を `scripts/explainers/bess-rule-changes-2026.json` に写した（sha256 先頭 16 桁 `2b1c091fed8e186d`＝入力と同じ）。
- `npm run verify:site-history -- --strict`: ok・検査 1121 件・**項目 75 件・最新 2026-12-24**・exit 0。
- build の前に、ほかの node の動き（ほかのプロジェクトの build）が無いことを確かめた（0 件）。
- `npm run build`（`.env.local` をシェルに読込・`NEXT_PUBLIC_GA_ID=G-TEST000000`）: 09:34:19 → 09:39:20 JST・**BUILD EXIT 0**。prebuild の検査は全部 ok（`verify:site-history`・`verify:explainer-supervision`〔監修した記事 0 本〕ほか）。WARN 0 行・ファイルの誤り 0。
- `npm run type-check`（build の後）: exit 0・誤り 0（前の便の後も 0＝誤りの組は同じ）。

## (2) ローカルと本番の確かめ・IndexNow
- ローカル（`next start`・ビルド後の HTML・<script> と `<!-- -->` を除いて数えた）:
  - `/explainer/bess-rule-changes-2026` 200: h1 が題名と同じ・カテゴリ「市場制度」・本文の h2 **8**・表 **1**・「よくある質問」の問い（h3）**4**・出典の URL のリンク **27**・「監修:」0・`reviewedBy` 0（JSON-LD は WebSite・Organization・Article）。
  - 本文の内部リンク 10 本は、10 本ともローカルで 200。
  - `/explainer` 200: テーマの欄が「制度・市場（58）」（前は 57）・新しい記事へのリンク 1。
  - `/milestones` 200: 先頭が「2026年12月24日」「ページ」「2026年の系統用蓄電池の制度変更をまとめた解説を公開」・`href="/explainer/bess-rule-changes-2026"` 1・次が N17（12/20）。
  - `/sitemap.xml`: `<loc>https://bess-net.jp/explainer/bess-rule-changes-2026</loc>` 1。
  - トップの数字「解説記事 175本」（前は 174）。ローカルのサーバーは確かめの後に止めた。
- Vercel（GitHub の commit status）:
  - POST の webhook の build（`337ef33`）: pending 09:33:44 → success 09:42:12 JST（POST 09:33:34 の後）。
  - commit `c8a0288`（N18・JSON の記録・報告の途中まで）を 09:40:47 に push → pending 09:40:48 → **success 09:49:59 JST**。
- 本番（素の URL・1 回ずつ・<script> と `<!-- -->` を除いて数えた）:

| URL | HTTP | x-vercel-cache | age | Date (GMT) | 確かめたこと |
|---|---|---|---|---|---|
| /explainer/bess-rule-changes-2026 | 200 | PRERENDER | 0 | 00:51:10 | h1＝題名・カテゴリ「市場制度」・h2 **8**・表 **1**・よくある質問の問い **4**・出典の URL **27**・「監修:」0・reviewedBy 0 |
| /explainer | 200 | HIT | 49 | 00:50:17 | 「制度・市場（58）」・新しい記事へのリンク 1（HIT だが中身は新しい） |
| /milestones | 200 | PRERENDER | 0 | 00:51:14 | 先頭が「2026年12月24日」「ページ」「2026年の系統用蓄電池の制度変更をまとめた解説を公開」・`href="/explainer/bess-rule-changes-2026"` 1 |
| /sitemap.xml | 200 | PRERENDER | 0 | 00:51:16 | `/explainer/bess-rule-changes-2026` 1 |

  - ローカルと同じ。
- IndexNow（09:51:34）: 上の 3 URL を `--urls reports/explainer-post-bess-rule-changes-2026-2026-12-24.indexnow-urls.txt --apply --log=reports/explainer-post-bess-rule-changes-2026-2026-12-24.indexnow.json` で 1 回。先に dry run で 3 件・変電所の詳細 0・noindex 0・本番の鍵のファイル HTTP 200・中身一致。本実行「1〜3 件目: HTTP 200（受理）」・鍵は `605d…`。

## (3) 申告・気づき
1. 差分のほかに変えたのは N18 の `ref` の `<実行日>` → `2026-12-24` だけ（便 §4-5 のとおり。本番に出たのも 12/24＝`date` はそのまま）。
2. 本文の字数は道具によって数え方が違う: `check-explainer-quality.ts`・`post-explainer-json.ts` は 4,348 字（便の数と同じ）、CC の読み戻しの照合（タグと全部の空白を除く）は 4,278 字。どちらも送った JSON と microCMS の保存値で同じ数になった。
3. 本文の出典（経産省・EGC のページ）は CC では取りに行っていない（便 §3 のとおり）。一次の照合はユウの記録による。
4. microCMS への書き込みは explainer の POST 1 件だけ。`src/data/next-step-explainers.ts` には足していない・監修の表示は付けていない（便のとおり）。訂正履歴は足していない。
5. 一時物は scratchpad（リポジトリの外）の `rc1224` に置いたまま（検査と POST のログ・読み戻しの JSON・ローカルと本番の HTML・数える Python）。消していない。rm・Remove-Item は使っていない。
6. deploy 後 30 分の確かめはユウ。

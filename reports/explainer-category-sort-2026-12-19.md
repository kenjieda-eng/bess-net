# カテゴリ振り分け便 — 解説のテーマに「地域・企業動向」を足し、カテゴリが空の解説 44 本を振り分ける（2026-12-19・CC）

## (0) 開始
- 絶対パス: `C:\Users\kenji\Documents\GitHub\bess-net`
- 開始: 2026-12-19 22:24:13 JST
- HEAD: `b139d44`（origin/main も `b139d44`）
- `_QUEUE.md`: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md`（GO は本便の 1 行だけ・READY 0）
- 便: `カテゴリ振り分け便_解説のテーマに地域・企業動向を足し_カテゴリが空の解説44本を振り分け_コードとmicroCMS_PATCH44件_webhook_OFF_ON_Claude_Code投入_2026-12-19起草_ユウ.md` sha256 先頭 16 桁 `db02d26a12e0de37`（一致）
- 差分: `カテゴリ振り分け便_差分_2026-12-19_ユウ.patch` sha256 先頭 16 桁 `be7e36f561386746`（一致）。見本の画像も見た。
- `git apply --check`: ok → 当てた。変えたのは差分の 6 ファイル（`src/lib/explainer-utils.ts`・`src/app/globals.css`・`src/data/site-history.ts`・`scripts/post-explainer-json.ts`・`scripts/patch-explainer-category.ts`・新 `scripts/explainers/category-fix-2026-12-19b.json`）。
- 振り分けの表 `scripts/explainers/category-fix-2026-12-19b.json`: sha256（CR を除く）先頭 16 桁 `c537754b457e6243`（便と一致）。44 件・slug の重複 0・内訳 動向 37（`*-bess-outlook` 28＋企業 9）／技術 4／市場制度 2／基礎 1・1 件目は `wakayama-bess-outlook`（動向）。
- 44 件の slug は、直し便（12/19）の前に取った解説の全件（263 件）で category が空だった 46 件から LCOE の 2 本を除いた 44 件と、過不足なく同じ。
- 差分のほかに 1 か所だけ変えた（便 §3 のとおり）: `src/data/site-history.ts` の N16 の `ref` の `<実行日>` を `2026-12-19` に（開始 22:24 で、本番に出るのは 12/19 の見込み。`date` は差分のまま 2026-12-19）。push の前にもう一度日付を確かめる。

## (1) build と検査・dry run
- `npm run build`（`.env.local` をシェルに読込・`NEXT_PUBLIC_GA_ID=G-TEST000000`）: 22:24:40 → 22:29:49 JST・**BUILD EXIT 0**。prebuild の検査は全部 ok（`verify:site-history` ok 項目 73 件〔最新 2026-12-19〕・`verify:next-step` ok・`verify:no-301-links:static` ok・`verify:source-names:src` ほか）。WARN は 0 行。
- `npm run type-check`（build の後）: exit 0・誤り 0（前の便の後も 0＝誤りの組は同じ）。
- `npm run verify:site-history`（単独）: ok。
- 書かない検査（env なし）:
  - `patch-explainer-category.ts … --check-only`: ok（44 件）・exit 0。
  - `--apply` だけ（`--webhook-off` なし）: 「NG 44 件。20 件を超える PATCH は、microCMS の webhook を OFF にしてから --webhook-off を付けて流す」・exit 1（書いていない）。
  - S4 `post-explainer-json.ts --check-only`（指標の読み方便の JSON の category だけ変えた写し・scratchpad）: 「低圧投資」＝注意「LV_INVEST_ARTICLES にも足すこと」つきで ok・exit 0／「動向」＝ok・exit 0／「市場統計」＝NG・exit 1。
- dry run（`.env.local` を読み込んで・フラグなし・22:30:15）: 44 件とも「（空） → …」・内訳 動向 37／技術 4／市場制度 2／基礎 1・HOLD 0・NG 0・見つからない 0・exit 0。

## (2) EDAさんの手・PATCH・本番の確かめ
- EDAさんの手:
  - ① microCMS の explainer の category の選択肢に「動向」を足す: 22:21（`_QUEUE.md` の本便の行の GO の注記。選択肢の画面の貼付で 9 つ＝基礎・市場制度・技術・補助金・法務・安全・低圧・低圧投資・動向）。CC からは改めて伺っていない（GO の注記で済みと分かったため）。1 件目（動向）の読み戻しが一致したことでも確かめた。
  - ② webhook OFF: EDAさんが 22:23 の依頼に添えた画面（解説記事 → API設定 → Webhook → Vercel自動デプロイのスイッチが OFF・「変更が完了しました」）で確かめた。CC からは改めて伺っていない。
  - ③ webhook ON: PATCH と再 dry run（22:33）の後に CC が伺い、22:48 に「ON にした」の答え。push はその後。
- PATCH の前の全欄の GET（22:30:41）: 44 件とも見つかり、category は 44 件とも空。
- **本実行（`--apply --webhook-off`・22:30:59 → 22:33:04）**: 書いた 44・skip 0・止めた 0・exit 0。44 件とも「読み戻し一致」（2 秒待った後の 1 回目の読みで一致・読み直し 0）。1 件目は `wakayama-bess-outlook`（動向）。
- PATCH の後の全欄の GET（22:33:12）: 44 件とも category が目標どおり（動向 37／技術 4／市場制度 2／基礎 1）。PATCH の前と比べて変わった欄は 44 件とも `category`・`updatedAt`・`revisedAt` だけ（後の 2 つは microCMS が付ける。本文・題・導入・出典などは同じ）。
- 再 dry run（22:33:23）: 書いた 0・skip 44・止めた 0・exit 0（冪等）。
- microCMS への書き込みは explainer の PATCH 44 件だけ（category の欄だけ。POST・PUT・DELETE 0）。44 本の本番のページは PATCH の前に開いていない（#127）。
- commit `5a79ce3`（コード＋報告の (0)〜(2) の途中まで）を 22:48:52 に push（webhook を ON に戻した答えの後）。
- Vercel（GitHub の commit status）:
  - `5a79ce3`（push）: pending 22:48:53 → **success 22:56:25 JST**。
  - webhook の build（`b139d44`）: 22:22:30 開始 → success 22:30:51 が 1 本（PATCH の前。22:21 の選択肢の追加のときに webhook がまだ ON だったためと思われる・未確定）。**PATCH の間（22:30:59〜22:33:04）と ON に戻すまで（〜22:48）に webhook の build は 0 本**＝OFF が効いていた。PATCH の結果を載せた build は push の 1 本だけ。
- 本番（素の URL・1 回ずつ・<script> と `<!-- -->` を除いて数えた）:

| URL | HTTP | x-vercel-cache | age | Date (GMT) | 確かめた中身 |
|---|---|---|---|---|---|
| /explainer | 200 | HIT | 19 | 13:56:54 | テーマの欄（`news-hub-chip`）が「制度・市場（57）」「技術（41）」「基礎・入門（16）」「低圧・分散（6）」「安全・法務（17）」「地域・企業動向（37）」の 6 つ・「その他（」0（HIT だが deploy 完了 13:56:25 の後に作られた中身で、数は新しい） |
| /explainer/category/地域・企業動向（符号化した URL） | 200 | PRERENDER | 0 | 13:57:16 | h1「地域・企業動向の解説記事（37本）」1 |
| /explainer/category/その他（符号化した URL） | **404** | MISS | 0 | 13:57:17 | — |
| /explainer/aichi-bess-outlook | 200 | PRERENDER | 0 | 13:57:18 | `<span class="article-category">動向</span>` 1 |
| /explainer/kyocera-enerezza-clay | 200 | PRERENDER | 0 | 13:57:20 | 技術 1 |
| /explainer/eu-ets-and-gx-ets-for-bess | 200 | PRERENDER | 0 | 13:57:21 | 市場制度 1 |
| /explainer/bess-net-launch-2026 | 200 | PRERENDER | 0 | 13:57:23 | 基礎 1 |
| /milestones | 200 | PRERENDER | 0 | 13:57:24 | 最初の項目が N16（2026年12月19日・ページ・「解説記事のテーマに「地域・企業動向」を追加」） |

  - 数は 1 回目で全部新しかった（10 分待っての見直しは要らなかった）。
- 本番の sitemap.xml（1 回・200）: `/explainer/category/…` は 6 本（制度・市場・技術・基礎・入門・低圧・分散・安全・法務・地域・企業動向）。「その他」は無い。
- microCMS の解説の全件（GET・22:58 台）: 264 件・category が空は **0 件**。内訳 低圧投資 87／市場制度 54／技術 43／動向 37／基礎 16／法務 14／低圧 6／補助金 4／安全 3。
- IndexNow（22:57:51）: `/explainer`・地域・企業動向の一覧・`/milestones` の 3 URL を `--urls reports/explainer-category-sort-2026-12-19.indexnow-urls.txt --apply --log=reports/explainer-category-sort-2026-12-19.indexnow.json` で 1 回。先に dry run で 3 件・変電所の詳細 0・noindex 0・本番の鍵のファイル HTTP 200・中身一致。本実行「1〜3 件目: HTTP 200（受理）」・鍵は `605d…`。記録は `reports/explainer-category-sort-2026-12-19.indexnow.json`。

## (3) 申告・気づき
1. **便 §4 の手順 4（EDAさんに 2 つを伺う）は、改めては伺っていない**: ①「動向」の追加は `_QUEUE.md` の GO の注記（22:21・選択肢 9 つの画面）に済みとあり、② webhook OFF は EDAさんが本便の依頼に添えた画面で確かめられたため。①は 1 件目（動向）の読み戻しの一致でも確かめた。③ ON は伺って答えを待った（22:48）。
2. 差分のほかに変えたのは N16 の `ref` の `<実行日>` → `2026-12-19` だけ（便 §3 のとおり。本番に出たのは 12/19 22:56 JST＝`date` も 12/19 のまま）。
3. PATCH 44 件は全部 2 秒待った後の 1 回目の読みで一致した（S5 の読み直しは使われなかった）。
4. `/explainer` は x-vercel-cache HIT・age 19 だったが、deploy の完了の後に作られたもので中身は新しかった。
5. 一時物は scratchpad（リポジトリの外）の `cs1219` に置いたまま（全欄の GET の前後・ログ・カテゴリを変えた JSON の写し・本番の HTML）。消していない。rm・Remove-Item は使っていない。
6. 訂正履歴は足していない（便に無い）。deploy 後 30 分の確かめはユウ。

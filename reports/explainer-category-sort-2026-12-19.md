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

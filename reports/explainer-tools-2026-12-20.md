# 道具の便 — 解説の「監修」の表示と監修者のページ・合格の線の検査・直しと新しい記事を週ごとにまとめて流す道具（2026-12-20・CC）

## (0) 開始
- 絶対パス: `C:\Users\kenji\Documents\GitHub\bess-net`
- 開始: 2026-12-20 20:48:24 JST
- HEAD: `556195d`（origin/main も `556195d`）。**更新日の便のコミット `17599ef`（コード）・`556195d`（報告）は origin/main にある**（`git merge-base --is-ancestor` で確かめた）。
- `_QUEUE.md`: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md`（GO は本便の 1 行だけ・READY 0）
- 便: `道具の便_解説の監修の表示と監修者のページ_合格の線の検査_直しと新しい記事を週ごとにまとめて流す道具_コードのみ_Claude_Code投入_2026-12-20起草_ユウ.md` sha256 先頭 16 桁 `dc40d8c28e677126`（一致）
- 差分: `道具の便_差分_2026-12-20_ユウ.patch` sha256 先頭 16 桁 `fa424b032c07e60f`（一致）
- 書かない試しの JSON: `道具の便_試し_同じ中身_balancing-market-indicators.json` sha256 先頭 16 桁 `73d39920e9b8aefe`
- `git apply --check`: ok → 当てた。変えたのは差分の 14 ファイルだけ（変更 5: `package.json`・`scripts/post-explainer-json.ts`・`src/app/about/page.tsx`・`src/app/explainer/[slug]/page.tsx`・`src/app/sitemap.ts`／新 9: `scripts/check-explainer-quality.ts`・`scripts/lib/explainer-content-tools.ts`・`scripts/patch-explainer-content.ts`・`scripts/test-explainer-content-tools.ts`・`scripts/test-explainer-supervision.ts`・`src/app/about/supervisor/page.tsx`・`src/components/ExplainerSupervision.tsx`・`src/data/explainer-supervision.json`・`src/lib/explainer-supervision.ts`）。差分に無い変更はしていない。
- `src/data/explainer-supervision.json` の `items` は空（＝解説のページには「監修」の行は出ない）。

## (1) 試験・build・型
- `npm run test:explainer-tools`: **ok 71 件通った**・exit 0。
- `npm run verify:explainer-supervision`: **ok 8 件通った（監修した記事 0 本）**・exit 0。
- `npx tsx scripts/test-explainer-display-dates.ts`: ok 331 件（更新日の便のまま）。
- `npm run build`（`.env.local` をシェルに読込・`NEXT_PUBLIC_GA_ID=G-TEST000000`）: 20:49:05 → 20:53:14 JST・**BUILD EXIT 0**。prebuild の検査は全部 ok。`verify:explainer-supervision` は `verify:site-history`（ok・項目 73 件・ルート 126 本）の次に走り ok。WARN は 0 行。`/about/supervisor` は静的（○）で出力された。
- `npm run type-check`（build の後）: exit 0・誤り 0（前の便の後も 0＝誤りの組は同じ）。

## (2) ローカルと本番の確かめ・IndexNow
- ローカル（`next start`・ビルド後の HTML・<script> と `<!-- -->` を除いて数えた。JSON-LD は script の中を読んだ）:

| ページ | HTTP | 確かめたこと |
|---|---|---|
| /about/supervisor | 200 | h1「監修者について」・「江田健二」4・「2027年1月から、監修した記事を順にここに載せます。」1・`"@type":"ProfilePage"` 1（JSON-LD は WebSite・Organization・ProfilePage）・title「監修者について \| 蓄電所ネット」・canonical `https://bess-net.jp/about/supervisor`・本文のリンクは `/`・`/about`・`/editorial-policy`・`/editorial-policy#related-company` |
| /about | 200 | 「解説の監修」1・`href="/about/supervisor"` 1 |
| /explainer/grid-scale-bess | 200 | 「監修:」0・`reviewedBy` 0・`page-supervision` 0（一覧が空なので出ない） |
| /sitemap.xml | 200 | `<loc>https://bess-net.jp/about/supervisor</loc>` 1 |
| /editorial-policy | 200 | `id="related-company"` 1（/about/supervisor からのページ内リンクの行き先） |

- 内蔵ブラウザで /about/supervisor の見える文を読んだ: 江田健二・肩書き 2 つ・著書・監修の範囲・蓄電所ネットとの関係・「監修した解説記事」の 4 節。ローカルのサーバーは確かめの後に止めた。

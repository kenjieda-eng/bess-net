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
- commit `1fc40e4`（コード 14 ファイル＋報告の (0)〜(2) の途中まで）を 20:54:37 に push → Vercel（GitHub の commit status）: pending 20:54:39 → **success 21:01:29 JST**。
- 本番（素の URL・1 回ずつ・<script> と `<!-- -->` を除いて数えた）:

| URL | HTTP | x-vercel-cache | age | Date (GMT) | 確かめたこと |
|---|---|---|---|---|---|
| /about/supervisor | 200 | PRERENDER | 0 | 12:01:55 | h1「監修者について」・「江田健二」4・「2027年1月から、監修した記事を順にここに載せます。」1・`"@type":"ProfilePage"` 1 |
| /about | 200 | PRERENDER | 0 | 12:01:56 | 「解説の監修」1・`href="/about/supervisor"` 1 |

  - ローカルと同じ。
- IndexNow（21:02:05）: 上の 2 URL を `--urls reports/explainer-tools-2026-12-20.indexnow-urls.txt --apply --log=reports/explainer-tools-2026-12-20.indexnow.json` で 1 回。先に dry run で 2 件・変電所の詳細 0・noindex 0・本番の鍵のファイル HTTP 200・中身一致。本実行「1〜2 件目: HTTP 200（受理）」・鍵は `605d…`。記録は `reports/explainer-tools-2026-12-20.indexnow.json`。

## (3) 書かない試し a〜c の出力（`.env.local` をシェルに読み込んで・GET だけ・`--apply` は付けていない）
- 先に道具のコードで、PATCH と POST を送る所が `--apply` のときだけ通ることを確かめた（`scripts/lib/explainer-content-tools.ts` の `if (!cms.apply)` の後）。

a. `npx tsx scripts/check-explainer-quality.ts scripts/explainers/balancing-market-indicators.json`（20:54:01）— 便の見込みどおり（NG 2・WARN 2・exit 1）:
```
[check-explainer-quality] balancing-market-indicators.json（balancing-market-indicators・枠 new）: 本文 2604 字・h2 6・表 2・箇条 4・問い 0・内部リンク 7・出典の URL 0
  WARN 題名 41 字（33 字を超える・検索結果で切れやすい）
  WARN EPRX の数字（円/ΔkW・30分）がある: next-step-explainers に入れない記事
  NG   よくある質問の問い 0（3〜6）
  NG   出典の URL 0 件（new は 2 件以上）
exit 1
```
b. `npx tsx scripts/post-explainer-json.ts scripts/explainers/balancing-market-indicators.json`（フラグなし＝dry run・20:54:05）— 便の見込みどおり（skip・exit 0）:
```
[post-explainer-json] scripts/explainers/balancing-market-indicators.json
  slug: balancing-market-indicators ／ 題 41 字 ／ 導入 159 字 ／ 本文 2604 字（タグ除く）／ 内部リンク 7 本 ／ category: 市場制度
  ok 形の検査
  skip 同じ slug が既にある（id=7hl-n3kzs）。何も書かない
exit 0
```
c. `npx tsx scripts/patch-explainer-content.ts "<03_5月13日朝_実行>/道具の便_試し_同じ中身_balancing-market-indicators.json" --explain`（フラグは `--explain` だけ＝dry run・20:54:08）— **「skip … もう目標どおり」・exit 0＝比べ方が microCMS の本当の保存の形に合っている**。`--explain` の 4 字下げの行は出なかった（違う欄が無いため）:
```
[patch-explainer-content] 1 件
  ok 形の検査
  skip balancing-market-indicators: もう目標どおり
  計: 書いた 0・skip 1・止めた 0（dry run。本実行は --apply）
exit 0
```

## (4) 申告・気づき
1. 更新履歴（site-history）は便 §3 のとおり足していない。ただし `/about/supervisor` は**今日（2026-12-20）本番に出た新しいページ**で、CLAUDE.md の受け入れ基準は「新しいページ…を公開する便は site-history に 1 件足す（日付は本番に出た日）」。1 月の最初の週の便で足すときは、`/about/supervisor` の公開日は 2026-12-20 になる（「監修の表示を始めた」日とは別）。どちらの日付で書くかはユウの判断に任せる。
2. microCMS への書き込み 0（試し a〜c は GET だけ）。訂正履歴も足していない。
3. `scripts/post-explainer-json.ts` の 1 本のときの使い方は今までどおり動いた（試し b）。
4. 一時物は scratchpad（リポジトリの外）の `et1220` に置いたまま（ローカルと本番の HTML・試しのログ・build のログ・数える Python）。消していない。rm・Remove-Item は使っていない。
5. deploy 後 30 分の確かめはユウ。

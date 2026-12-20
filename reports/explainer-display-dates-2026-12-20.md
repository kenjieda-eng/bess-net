# 更新日の便 — カテゴリだけ書き換えた解説 46 本の「更新日」を、書き換えの前の日付で出す（2026-12-20・CC）

## (0) 開始
- 絶対パス: `C:\Users\kenji\Documents\GitHub\bess-net`
- 開始: 2026-12-20 19:48:20 JST
- HEAD: `62250a7`（origin/main も `62250a7`）
- `_QUEUE.md`: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md`（GO は本便の 1 行だけ・READY 0）
- 便: `更新日の便_カテゴリだけ書き換えた解説46本の更新日を書き換えの前の日付で出す_コードのみ_Claude_Code投入_2026-12-20起草_ユウ.md` sha256 先頭 16 桁 `cf39bea24664b0b2`（一致）
- 差分: `更新日の便_差分_2026-12-20_ユウ.patch` sha256 先頭 16 桁 `17ee4a421f80faab`（一致）
- 前の日付の元の記録: `更新日の便_前の日付の記録_46本_2026-12-20_ユウ.json`（sha256 先頭 16 桁 `cda4837e4522d0a5`）
- `git apply --check`: ok → 当てた。変えたのは差分の 5 ファイルだけ（`src/app/explainer/[slug]/page.tsx`・`src/app/sitemap.ts`・新 `src/data/explainer-category-only-revisions.json`・新 `src/lib/explainer-display-dates.ts`・新 `scripts/test-explainer-display-dates.ts`）。差分に無い変更はしていない。
- **46 件の日時を CC の手元の記録と突き合わせた**: 12/19 の 2 便で CC が PATCH の直前と直後に取った microCMS の全欄の GET（直し便の LCOE 2 本・カテゴリ振り分け便の 44 本。scratchpad の `fx1219`・`cs1219`）と比べ、46 件 × 4 つ（showRevisedAt・showUpdatedAt＝PATCH の直前の revisedAt・updatedAt／cmsRevisedAt・cmsUpdatedAt＝PATCH の直後の revisedAt・updatedAt）＝184 値が**全部一致**（違い 0）。slug の集合も 2 便の 44＋2 と同じ。

## (1) 試験・build・型
- `npx tsx scripts/test-explainer-display-dates.ts`: **ok 331 件通った**・exit 0（ユウの数と同じ）。
- `npm run build`（`.env.local` をシェルに読込・`NEXT_PUBLIC_GA_ID=G-TEST000000`）: 19:48:48 → 19:53:39 JST・**BUILD EXIT 0**。prebuild の検査は全部 ok（`verify:site-history`・`verify:no-301-links:static`・`verify:source-names:src` ほか）。WARN は 0 行。
- `npm run type-check`（build の後）: exit 0・誤り 0（前の便の後も 0＝誤りの組は同じ）。

## (2) ローカルと本番の確かめ
- ローカル（`next start`・ビルド後の HTML・<script> と `<!-- -->` を除いて数えた。JSON-LD は script の中を JSON で読んだ）:

| ページ | HTTP | 公開日 | 画面の更新日 | JSON-LD（Article）の dateModified | 「2026年12月19日」 |
|---|---|---|---|---|---|
| /explainer/aichi-bess-outlook | 200 | 2026年5月11日 | **2026年7月4日**（1） | `2026-07-04T11:52:24.527Z` | 0 |
| /explainer/eu-ets-and-gx-ets-for-bess | 200 | 2026年6月9日 | **2026年10月22日** | `2026-10-22T03:46:00.289Z` | 0 |
| /explainer/lcoe-and-bess-economics | 200 | 2026年6月6日 | **2026年10月22日** | `2026-10-22T03:46:15.823Z` | 0 |
| 比べ: /explainer/grid-capacity-map-reading（表に無い） | 200 | 2026年5月4日 | 2026年10月22日（microCMS の値のまま） | `2026-10-22T03:46:06.191Z` | 0 |

- ローカルの `/sitemap.xml`: `/explainer/aichi-bess-outlook` の lastmod `2026-07-04T11:52:24.527Z`・`/explainer/balancing-market-indicators` は `2026-12-19T08:15:10.996Z`（12/19 のまま）。46 本の lastmod は 46 件とも表の showUpdatedAt と同じ。解説で lastmod が 2026-12-19 なのは balancing-market-indicators の 1 本だけ。
- ローカルのサーバーは確かめの後に止めた。
- commit `17599ef` を 19:54:43 に push → Vercel（GitHub の commit status）: pending 19:54:44 → **success 20:01:42 JST**。
- 本番（素の URL・1 回ずつ・<script> と `<!-- -->` を除いて数えた）:

| URL | HTTP | x-vercel-cache | age | Date (GMT) | 画面の更新日 | JSON-LD（Article）の dateModified | 「2026年12月19日」 |
|---|---|---|---|---|---|---|---|
| /explainer/aichi-bess-outlook | 200 | PRERENDER | 0 | 11:01:59 | **2026年7月4日** | `2026-07-04T11:52:24.527Z` | 0 |
| /explainer/lcoe-and-bess-economics | 200 | PRERENDER | 0 | 11:02:00 | **2026年10月22日** | `2026-10-22T03:46:15.823Z` | 0 |

  - ローカルと同じ。
- IndexNow は送っていない（便 §4-5・中身の変更ではないため）。

## (3) 申告・気づき
1. 差分の 46 件の日時は、ユウの記録（本番の一覧のページ）とは別に、CC が 12/19 の PATCH の直前・直後に取った microCMS の GET とも 184 値すべて一致した（(0) に書いた）。
2. 本番の sitemap.xml は見ていない（便 §4-4 の本番の確かめは 2 ページだけ）。ローカルでは 46 件の lastmod が全部前の日時だった。
3. 次に本文以外（カテゴリなど）だけを PATCH すると、同じことがまた起きる。今の `scripts/patch-explainer-category.ts` は前後の日時を `src/data/explainer-category-only-revisions.json` に書き足さないので、そのときは手で足す必要がある（今回は便のとおり何もしていない）。
4. 一時物は scratchpad（リポジトリの外）の `dd1220` に置いたまま（ローカルと本番の HTML・sitemap・ログ）。消していない。rm・Remove-Item は使っていない。
5. microCMS への書き込み 0。更新履歴・訂正履歴は足していない（便 §3 のとおり）。deploy 後 30 分の確かめはユウ。

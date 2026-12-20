# 更新履歴の便 — 監修者の紹介ページ（/about/supervisor）の公開を更新履歴に足す（2026-12-20・CC）

## (0) 開始
- 絶対パス: `C:\Users\kenji\Documents\GitHub\bess-net`
- 開始: 2026-12-20 21:59:16 JST
- HEAD: `1246ef1`（origin/main も `1246ef1`＝道具の便の報告の後）
- `_QUEUE.md`: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md`（GO は本便の 1 行だけ・READY 0）
- 便: `更新履歴の便_監修者の紹介ページの公開を更新履歴に足す_コードのみ_Claude_Code投入_2026-12-20起草_ユウ.md` sha256 先頭 16 桁 `a0eeb523d9240cb8`（一致）
- 差分: `更新履歴の便_差分_2026-12-20_ユウ.patch` sha256 先頭 16 桁 `3a7493b49acaad56`（一致）
- `git apply --check`: ok → 当てた。変えたのは `src/data/site-history.ts` だけ（先頭に N17・+11 行）。
- N17 の `ref` の `<実行日>` を `2026-12-20` にした（便 §4-1 のとおり。実行日は JST で 12/20）。`date` は差分のまま 2026-12-20（/about/supervisor が本番に出た日＝道具の便の Vercel success 21:01:29）。

## (1) verify・build・型
- `npm run verify:site-history`（build の前・単独）: ok・検査 1108 件・**項目 74 件・最新 2026-12-20**・ルート 126 本。
- `npm run build`（`.env.local` をシェルに読込・`NEXT_PUBLIC_GA_ID=G-TEST000000`）: 21:59:29 → 22:04:31 JST・**BUILD EXIT 0**。prebuild の検査は全部 ok（`verify:site-history` も同じ ok）。WARN は 0 行。
- `npm run type-check`（build の後）: exit 0・誤り 0（前の便の後も 0＝誤りの組は同じ）。

## (2) ローカルと本番の確かめ・IndexNow
- ローカル（`next start`・`/milestones`・<script> と `<!-- -->` を除いて数えた）: 200・**先頭の項目が「2026年12月20日」「ページ」「解説記事の監修者を紹介するページを公開」**・文「解説記事の監修者（江田健二）の肩書きと著書、監修の範囲、蓄電所ネットとの関係をまとめたページを公開しました。」・リンク「監修者について」（`href="/about/supervisor"` 1）。その次が N16（2026年12月19日）。ローカルのサーバーは確かめの後に止めた。
- commit `0c2f01d` を 22:05:10 に push → Vercel（GitHub の commit status）: pending 22:05:11 → **success 22:12:06 JST**。
- 本番（素の URL・1 回）: `/milestones` 200・x-vercel-cache PRERENDER・age 0・Date 13:12:24 GMT。ローカルと同じ（先頭が N17「2026年12月20日」「ページ」「解説記事の監修者を紹介するページを公開」・`href="/about/supervisor"` 1・次が N16）。
- IndexNow（22:12:34）: `/milestones` の 1 URL を `--urls reports/site-history-supervisor-2026-12-20.indexnow-urls.txt --apply --log=reports/site-history-supervisor-2026-12-20.indexnow.json` で 1 回。先に dry run で 1 件・変電所の詳細 0・noindex 0・本番の鍵のファイル HTTP 200・中身一致。本実行「1〜1 件目: HTTP 200（受理）」・鍵は `605d…`。

## (3) 申告・気づき
1. 差分のほかに変えたのは N17 の `ref` の `<実行日>` → `2026-12-20` だけ（便 §3・§4-1 のとおり）。
2. microCMS への書き込み 0。訂正履歴は足していない。
3. 一時物は scratchpad（リポジトリの外）の `sh1220` に置いたまま（build のログ・ローカルと本番の HTML・数える Python）。消していない。rm・Remove-Item は使っていない。
4. deploy 後 30 分の確かめはユウ。

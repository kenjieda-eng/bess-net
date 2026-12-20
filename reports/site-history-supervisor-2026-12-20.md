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

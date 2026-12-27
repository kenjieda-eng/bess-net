# 上限価格の古い解説を、新しい解説へまとめる便（2026-12-27 起草・ユウ）

## (0) 実行の記録（CC が書く）
- 開始 2026-12-27 16:29:55 JST（今日の日付は JST で 2026-12-27＝便の前提どおり）・`C:/Users/kenji/Documents/GitHub/bess-net`・HEAD＝origin/main `69d9144`（234 行の報告の commit）・ほかの node・tsc のプロセス 0。`src/data/corrections.json` に `20261227-01`（と 20261227 の id）は無かった。
- 便: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\解説の統合便_上限価格の古い解説を転送_Claude_Code投入_2026-12-27起草_ユウ.md`（9,353 バイト・最終更新 12/27 15:40）。`_QUEUE.md` 235 行目（GO: ユウ 12/27 15:59・EDAさん 15:59「GOしてください」）。
- sha256 先頭 16 桁（どちらも一致）: 便 `b1042c83eaf5b595`・差分 `dc7a063c804f2f10`。`git apply --check` ok（234 行の commit の上でも当たる）→ 当てた（6 ファイル・77 行足し・5 行消し）。
- commit: `c97ba23`（push 21:51:59・コードと本報告の (0)(4) の前半）＋本報告の本番の分の commit。
- Vercel success（JST）: **21:59:24**（EeUQca・`/build-info.json` の builtAt 21:55:07＝本番に出た日は 2026-12-27・訂正の日付と同じ）。待つ間は本番を見に行っていない。
- IndexNow（統合先の 1 URL と /explainer・/corrections・/tracker/balancing-rules）: 22:01:14 に 4 URL（`reports/explainer-merge-cap-cut-2026-12.indexnow-urls.txt`）を `--urls … --apply --log=reports/explainer-merge-cap-cut-2026-12.indexnow.json` で 1 回。本番の鍵のファイル HTTP 200・中身一致、1〜4 件目 HTTP 200（受理）。鍵は先頭 4 文字だけ（`605d…`）。

## (1) 何をしたか（下書き・ユウ）
- `/explainer/balancing-market-cap-cut-2026`（2026年3月 需給調整市場 上限価格引下げ ── 一次・二次調整力①の19.51→15円が業界に与える影響）を、同じ主題の
  `/explainer/balancing-price-cap-10yen-explainer`（需給調整市場の上限価格は10円に：下がった理由と蓄電所の収入。12/26 に書き直し・監修つき）へ恒久の転送（301）にした。
- 理由: 2 回の引き下げ（19.51円 → 15円 → 10円）の説明が 2 本に分かれていて、古いほうは引き下げの理由を「系統用蓄電池の急増により応札量が増え、価格適正化のフェーズに入ったとされる」と書いていた。
  国の資料（第110回 制度検討作業部会 資料4）の説明と違う。統合先は 12/26 に国の説明に合わせて書き直してある。古いほうを直すより、1 本にまとめる。
- 古い記事の数字（11/16〜12/13 の 4 週）: Google の表示 27・クリック 0・GA4 の表示 7。
- microCMS の古い記事は消さない（DELETE しない）。書き込みは無い。

## (2) 変えたファイル
- `src/data/explainer-301.json`（新しい。転送の表・定義は 1 か所）
- `next.config.js`（`redirects()` に、表から作った 1 行）
- `src/lib/explainer-excluded.ts`（表の古い slug を `EXPLAINER_EXCLUDED_SLUGS` に自動で入れる＝一覧・カテゴリ・関連・sitemap・トップの新着から同時に外れる）
- `src/data/balancing-rules.ts`（`npm run gen:balancing-rules` で作り直した。A-3 の関連から古い解説の 4 行が消えただけ）
- `src/data/corrections.json`（「表示の停止」1 件。日付は本番に出す日）
- 更新履歴（site-history）には足さない（新しいページではない）。

## (3) ユウが起草のときに確かめたこと（2026-12-27）
- 本番の古い記事に「系統用蓄電池の急増により応札量が増え、価格適正化のフェーズに入ったとされる」の文が在る（12/27 14:2x に PC から素の curl）。
- 古い記事と統合先は、たがいにリンクしていない（統合先から古い記事へのリンクは無い＝転送で自分に戻るリンクは出来ない）。
- `node -e "require('./next.config.js').redirects()"` で、`/explainer/balancing-market-cap-cut-2026` → `/explainer/balancing-price-cap-10yen-explainer`（permanent）が 1 行。
- `npm run verify:corrections`: 記録 713 件（表示の停止 126）。`npm run verify:balancing-rules`（データの検査）と `npm run verify:news-related`: 結果は便の md に書いた。

## (4) CC が確かめること（結果をここに書く）
- build: 1 回目（16:30:53〜21:35:40）は EXIT 0 だったが、途中で PC が止まったとみられ（16:3x に始めて 5 時間）、ログに `TypeError: fetch failed`（ETIMEDOUT）が **1,823 回**。中身を信用せず、21:42:50〜21:49:55 に **build をやり直した**（BUILD EXIT 0・fetch failed 0・prebuild の verify は全部 ok・WARN 0 行）。1 回目のログは scratchpad に `build-1-slept.log` として残した。以下は 2 回目の出力で確かめた。
- `npm run type-check`: EXIT 0。`npm run verify:corrections`: ok（記録 **713 件**・訂正 586・表示の停止 126・表示の再開 1）。`npm run verify:balancing-rules`: ok（生成一致・関連 31 本）。
- build の出力に `/explainer/balancing-market-cap-cut-2026` のページが無い（作られない）: **無い**（`.next/server/app/explainer/balancing-market-cap-cut-2026.html` が無い）。
- build の出力で、`/explainer/balancing-market-cap-cut-2026` へのリンクが残っているページ（microCMS の本文からのリンク。転送で届くので壊れないが、数と場所を書く。直すなら別の便）: **2 ページ**＝`/news/hirasol-izumizaki-negaposi-3800kw-2026-09`・`/news/news-weekly-2026-09-w4`（どちらも記事の本文の中のリンク）。前の build（14:46）では 21 ページ（`/corrections`・`/explainer/category/制度・市場`・用語集 15・ニュース 3・`/tracker/balancing-rules`）で、19 ページは関連・一覧・訂正履歴のリンクが外れた。
- `next start` で `/explainer/balancing-market-cap-cut-2026` が 308 か 301 で統合先へ行く: **`HTTP/1.1 308 Permanent Redirect`・`location: /explainer/balancing-price-cap-10yen-explainer`**（21:51）。統合先は 200。（(1) の下書きの「301」は、`permanent: true` の転送なので実際は 308。）
- sitemap に古い URL が無い: **無い**（古い slug 0・統合先 1・解説の URL 185）。
- /explainer の一覧の本数（前と後。1 本減る）: `/explainer` は入口のページで、古い解説はもともと載っていない（前も後も題名 0・リンク 0）。古い解説が載っていたのはカテゴリの一覧 `/explainer/category/制度・市場`＝「制度・市場の解説記事（**58本**）」→「（**57本**）」・題名 0・リンク 0。トップの「解説記事 **180本**」→「**179本**」。
- そのほか: `/tracker/balancing-rules` に古い slug へのリンク 0（統合先へのリンク 4）。`/corrections` は「いま 713 件（訂正 586 件・表示の停止 126 件・表示の再開 1 件）」。`20261227-01` は古い題名が出るが、古い slug へのリンクはページ全体で 0（題名だけ）。
- 本番（22:00:36〜・素の URL・1 回ずつ・5 秒おき）:
  - `/explainer/balancing-market-cap-cut-2026`: **`HTTP/1.1 308 Permanent Redirect`・`Location: /explainer/balancing-price-cap-10yen-explainer`**。
  - `/explainer/balancing-price-cap-10yen-explainer`: 200・PRERENDER・age 0・`<h1>`「需給調整市場の上限価格は10円に：下がった理由と蓄電所の収入」・古い slug へのリンク 0。
  - `/explainer`: 200・HIT・age 46（本 deploy の公開の後に作られたもの）・古い題名 0・リンク 0。
  - `/corrections`: 200・PRERENDER・age 0・「いま 713 件（訂正 586 件・表示の停止 126 件・表示の再開 1 件）」・`20261227-01` の古い題名は出るが、古い slug へのリンクはページ全体で 0。
  - `/tracker/balancing-rules`: 200・PRERENDER・age 0・古い slug へのリンク 0・統合先へのリンク 4。
  - 数え方: `<script>` と `<!-- -->` を除き、タグを剥がした見える文字で数えた。
- 申告:
  - 1 回目の build の途中で PC が止まったとみられ（16:30 開始 → 21:35 終了・fetch failed 1,823 回）、2 回目の build をやり直してから確かめた（上の (4)）。この間、本番・microCMS には何もしていない（commit も push もしていない）。
  - 本番の確かめの記録の 1 行目のラベルは、Git Bash がパスに書き換えた（`C:/Program Files/Git/explainer…`）が、取った URL は `https://bess-net.jp/…` のまま（取った中身で確かめた）。
  - 一時物は scratchpad（`em1227\`: 1 回目と 2 回目の build のログ・前と後のリンク元の一覧・ローカルと本番の取得物）にだけ作った。消していない。30 分後の確かめはユウ。
  - 古い slug へのリンクが本文に残るニュースの 2 本（上の (4)）は、転送で統合先に届く。直すなら別の便（news の PATCH）。

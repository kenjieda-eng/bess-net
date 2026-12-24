# 小さな直し便 — 記事の表の見た目・/faq のリンク切れ 48 本・出典の欄のリンク・直しの道具 2 つ

(0) 絶対パス・時刻・HEAD・sha256:
- 開始 2026-12-24 22:19:07 JST・`C:/Users/kenji/Documents/GitHub/bess-net`・HEAD＝origin/main `5574251`・ほかの node のプロセス 0。
- `_QUEUE.md` 219 行目（GO・「12/24 20:00 EDAさん「任せます　進めてください」で GO」）。
- sha256 先頭 16 桁（一致）: 便 `cd2d55dc532aa9bc`・差分 `17afac0ef5485151`。
- `git apply --check` ok → 当てた（23 ファイル・485 行足し・51 行消し）。microCMS には書いていない。

(1) 試験・build・型・push・Vercel・本番の結果:
- 試験: `test-article-tables` 19 件 ok・`test-faq-related` 291 件 ok（別名: 用語 41・解説 7／欄が空の FAQ 31）・`test-patch-explainer-ops` 30 件 ok・`test-explainer-content-tools` 74 件 ok・`test-explainer-display-dates` 331 件 ok。
- 変える前の写し: build の前に、前の build（18:09・差分を当てる前）を `next start` で出し、比べる 11 ページ（下の表の無い 4 種類・出典の 5 本・表の 2 本・`/faq`）の HTML を scratchpad に取った（22:20）。比べる解説は microCMS の GET（解説 267 件の slug・sources・body）から選んだ: 出典が HTML の欄 42 本のうち、`<a>` の外に素の URL があるのは jera-cross-bess-hybrid・itochu-bess-self-developed・yonden-bess-entry の 3 本だけ（＝出典の直しが効くのはこの 3 本だけ）。
- `npm run build`（`.env.local` を読み込み・ダミーの GA の ID・ほかの node のプロセス 0）: 22:20:45〜22:25:51・BUILD EXIT 0・prebuild の verify は全部 ok・**`[faq] WARN` は 0 行**。★★★ WARN は `verify:eprx-monthly` の FY2026（前の便と同じ・この便と関係なし）。
- `npm run type-check`: EXIT 0。
- ローカル（`next start`・22:26〜22:29。microCMS に書いていないので #116 の旧い中身は無し）:
  - `/explainer/bess-ma-valuation`: `class="article-table"` 4・`data-cols` 4・4・5・3。読み込む CSS 1 本（`/_next/static/css/f68dda6c68c53e3a.css`）に `.article-table` が在る。`/explainer/buying-operating-bess-checklist`: 4（3・3・3・2）。
  - 幅 375px（内蔵のブラウザ）で `bess-ma-valuation` を見た: 表に罫線と余白、5 列の表は箱の中で横に動き（`overflow-x: auto`）、ページの横幅は 375＝はみ出し無し。
  - 表の無いページの `<main>` の見える文字は前と同じ: `kyocera-enerezza-clay`（解説・出典が HTML）1,470 字・`multi-use-operation-strategy`（解説・出典が素の文字）2,340 字・`/news/news-2026-1-makinohara-city` 1,399 字・`/glossary/low-voltage-bess` 1,838 字・`/projects/orix-maibara` 1,768 字。
  - 出典: jera-cross-bess-hybrid・itochu-bess-self-developed・yonden-bess-entry は「電気事業法」の URL がリンクになった（出典の `<a>` 1→2・e-Gov のリンク 1）。kyocera-enerezza-clay と multi-use-operation-strategy の出典の欄は HTML が前と同じ。
  - `/faq`: 「▶ 関連用語」74 本（63 種類）・「▶ 関連解説」64 本（47 種類）・リンクの文字に英字の slug 0・`href="/glossary/bms"` 0・`href="/explainer/bess-fire-safety"` 0。行き先 110 種類（重複を除く）を全部開いて **110 本とも 200**（前は 48 本が 404）。
- commit `9494651`・push 22:28:52 → Vercel の commit status **22:36:39 success**。本番は短い間隔で見に行かず、success の後に素の URL で 1 回ずつ（5 秒おき・22:37:19〜22:38:10）:

| ページ | HTTP・x-vercel-cache・age | 結果 |
|---|---|---|
| `/explainer/bess-ma-valuation` | 200・PRERENDER・0 | `class="article-table"` 4・`data-cols` 4・4・5・3・CSS（`f68dda6c68c53e3a.css`）に `.article-table` |
| `/explainer/buying-operating-bess-checklist` | 200・PRERENDER・0 | `class="article-table"` 4（3・3・3・2） |
| `/explainer/jera-cross-bess-hybrid`・`itochu-bess-self-developed`・`yonden-bess-entry` | 3 本とも 200・PRERENDER・0 | 出典の `<a>` 2・e-Gov（電気事業法）のリンク 1 |
| `/explainer/kyocera-enerezza-clay`・`multi-use-operation-strategy` | 2 本とも 200・PRERENDER・0 | 出典の `<a>` 1・5（ローカルの前と同じ数） |
| `/faq` | 200・HIT・61 | 関連用語 74 本（63 種類）・関連解説 64 本（47 種類）・英字の slug の文字 0・`href="/glossary/bms"` 0・`href="/explainer/bess-fire-safety"` 0 |

  行き先は数本だけ本番で: `/glossary/battery-management-system`・`/explainer/bess-safety-and-fire`・`/glossary/depth-of-discharge` とも 200。
- IndexNow（22:38:36）: `/faq` と出典の 3 本の 4 URL（`reports/small-fixes-faq-links-2026-12-24.indexnow-urls.txt`）を `--urls … --apply --log=reports/small-fixes-faq-links-2026-12-24.indexnow.json` で 1 回。本番の鍵のファイル HTTP 200・中身一致、`1〜4 件目: HTTP 200（受理）`。鍵は先頭 4 文字だけ（`605d…`）。表は見た目だけなので送っていない（便のとおり）。

(2) 直したこと（下書き: ユウ）
- 記事の本文の表: CSS の決まりが無く、罫線も余白も無かった（スマートフォンでは列どうしの文字がくっつき、1 列目が 4 文字ほどの幅だった）。`src/lib/article-tables.ts` が表を箱で包み、`globals.css` の `.article-table` で罫線・余白・見出しの色を付ける。4 列以上は、せまい画面では横に動かして読む。解説・低圧投資ガイド・ニュース・お知らせ・案件・補助金・用語集の 7 種類のページの本文に効く。
- `/faq` の「▶ 関連用語」「▶ 関連解説」: microCMS に書いてある slug のうち、ページが一度も無かった 48（用語 41・解説 7）が 404 だった。`src/data/faq-related-aliases.ts` の表で、同じことを説明しているページへ付け替える。リンクの文字は英字の slug ではなく、用語の名前・解説の題名にした。
- 「関連解説」の欄が空の FAQ 31 件に、合う解説を 1〜2 本出す（同じファイルの表）。
- 行き先の無い slug が残っていれば、出さずに、ビルドのログに「[faq] WARN」と出る。
- 解説の出典の欄（`src/lib/source-links.ts`）: 欄が HTML でも、外に書いてある素の URL はリンクにする（jera-cross-bess-hybrid・itochu-bess-self-developed・yonden-bess-entry の 3 本の、12/24 に足した 1 行）。
- `scripts/patch-explainer-ops.ts`: 文を足す op（to が from を含む）は、もう足してあれば飛ばす（再実行の見かけの HOLD と、2 度足すのを防ぐ）。
- `scripts/lib/explainer-content-tools.ts`: 12/19 にカテゴリだけを書き換えた 46 本は、ページに出る更新日を下書きの元にしていても HOLD にしない。
- microCMS の書き込みは無い。事実の書き換えではないので、訂正履歴には足さない。

(3) 申告・気づき:
- microCMS には書いていない（GET は比べる解説を選ぶための 3 回だけ: explainer の slug・sources・body・limit 100 × 3）。
- build の ★★★ WARN（`verify:eprx-monthly`・FY2026）は前の便と同じ。次の行（需給調整市場の値を2026年度上期に）が後始末する。
- 一時物: scratchpad（リポジトリの外）の `sf1224/` に、変える前と後の HTML・GET の JSON・確かめの道具・ビルドのログを残した（消していない）。リポジトリ内には一時物を作っていない。
- 便に無い変更はしていない。30 分後の確かめはユウ。

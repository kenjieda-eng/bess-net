# 週次メモ便（2026-12-07）— JEPX 週次マーケットメモ（/market/weekly）を作る（市場の週次レポートの第 1 弾）

コードのみ（16 ファイル）。microCMS の書き込み 0・訂正履歴 0。差分のとおり（差分に無い変更 0）。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\週次メモ便_JEPX週次マーケットメモのページを作る_市場の週次レポート第1弾_コードのみ_Claude_Code投入_2026-12-06起草_ユウ.md`（15,985 バイト・sha256 の先頭 16 桁 `801ce525a18b5e59`＝`_QUEUE.md` と一致） |
| 差分 | 同フォルダの `週次メモ便_JEPX週次マーケットメモ_差分_2026-12-06_ユウ.patch`（83,155 バイト・sha256 の先頭 16 桁 **`e02c3f39a4bd3a78`**＝便と一致・`3bcb93b` に当てて作られた） |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 168 行（GO: ユウ 12/07 08:25・EDAさん 12/7 08:22「もろもろOKです　進めてください」） |
| 開始 | 2026-12-07 09:46:02 JST・HEAD `3bcb93b`（＝origin/main＝差分を作った土台） |
| 当て方 | `git apply --check` が通ったので `git apply`（`--3way`・手での入れ直しは無し）。16 ファイル（新 8: `src/lib/market-weekly.ts`・`src/lib/market-weekly-data.ts`・`src/components/MarketWeekly.tsx`・`src/app/market/weekly/page.tsx`・`src/app/market/weekly/[week]/page.tsx`・`src/data/market-weekly-notes.json`・`scripts/precompute-market-weekly.ts`・`scripts/verify-market-weekly.ts`／変更 8: `package.json`・`scripts/verify-generated-present.ts`・`src/app/globals.css`・`src/app/market/jepx/page.tsx`・`src/app/sitemap.ts`・`src/components/IRRSimulator.tsx`・`src/data/site-history.ts`・`src/lib/site-config.ts`）。+1,600／−4 |
| 停止条件 | rm 系 0・push --force 0・.env の表示 0（ビルドのための読み込みだけ）・microCMS の書き込み 0 |

## (1) 検査と build

- `npm run build`（〜09:52）**`BUILD EXIT 0`**・★WARN 0。prebuild の該当の行:
  - `[market-weekly] 号 1 本（最新 2026-11-30）・見どころ 0 本・集計した日 2026-12-07・平均の系列は 2026-12-07 の受渡分まで → src\lib\generated\market-weekly.json（10,997 bytes）`
  - `[verify:generated] ok   market-weekly.json ← build:market-weekly OK 10,997 bytes`
  - `[verify:market-weekly] 号 1 本（最新 2026-11-30）・集計した日 2026-12-07・数え直した値 30 個・見どころ 0 本` → `ok   日付の計算・号の一覧（月曜・そろった週だけ・新しい順・集計した日まで）・生成物は作り直しと同じ・表の値は素朴な数え直しと同じ・定型の文の数は表にある・見どころの決まり・ブラウザの部品は読まない`
  - `[verify:site-history] 検査 956 件・項目 63 件（最新 2026-12-07・0 日前）` → ok（便の「N6 が未来の日付」の WARN は、今日が 12/7 なので出なかった）
  - ほかの verify も全部 ok（`verify:eic-license`・`verify:no-301-links:static`・`verify:source-names:src`・`verify:jst-today` など）。
- `npm run type-check`: **build の前は EXIT 2**（`src/lib/market-weekly-data.ts(8,23): error TS2307: Cannot find module '@/lib/generated/market-weekly.json'`＝生成物がまだ無かったため。`src/lib/generated` は追跡外）。**build の後は EXIT 0**。Vercel では prebuild の `build:market-weekly` が先に生成物を作ってから型の検査が走るので、同じことは起きない（prebuild のスクリプトはこの読み口を import しない＝生成物ゼロから起動できる）。

## (2) 2 本のページと、表の数字（push の前）

ローカルのビルドの HTML（`.next/server/app/market/weekly/2026-11-30.html`）と `next start`（`.claude/launch.json` の next-start）で見た。

- `/market/weekly`: 200・title「JEPX 週次マーケットメモ｜スポット価格のエリア別の平均と値差 | 蓄電所ネット」・h1「JEPX 週次マーケットメモ」・canonical `https://bess-net.jp/market/weekly`・`index, follow`。最新号（11/30〜12/6）の要点と「この号のページ」。
- `/market/weekly/2026-11-30`: 200・title「JEPX 週次マーケットメモ 2026年11月30日〜12月6日｜エリア別の平均と値差 | 蓄電所ネット」・h1「JEPX 週次マーケットメモ 2026年11月30日〜12月6日」・canonical 同じ URL・`index, follow`。
- `/market/weekly/2026-11-23`: **404**（noindex）。
- **表の数字は便 §5 の見本と全部同じ**: エリア別の平均の表と値差の表の 10 行 × 9 値（この週・前の週との差・前の週・52 週前・4 時間ぶん・その差・2 時間ぶん・最も大きかった日・0.1 円以下の日）・推移の表 8 行（システムの平均・4 時間ぶんの値差・最も大きいエリア）・要点の 4 文。カタログは 12/7 の受渡分まで進んでいたが、11/30 の週と前の週の値は変わっていない。
- 2 本とも、出所の行「出典: 一般社団法人 日本卸電力取引所 (JEPX)「スポット市場」（市場情報） JEPX 免責事項・著作権（https://www.jepx.jp/disclaimer/）に従い、出所を明示して利用。」・「EIC Data」・「集計した日: 2026年12月7日」が script の外に。JEPX へのリンクは `https://www.jepx.jp/` だけ（深いリンク 0）。
- **スマホ幅（375）**: 2 本とも横にはみ出さない（`scrollWidth` 375＝幅）。表 3 つは表の中で横に送る（`overflow-x: auto`・中身の幅 407／565／448）。棒の列は出ない（`display: none`）。

## (3) `/market/jepx` と見本 5 本

本番の「前」: 素の curl で 5 秒あけて 6 本（09:46:14〜09:46:43・builtAt 07:23:39＝毎朝の再ビルド）。`next start` で取ったものと比べた。

| ページ | title・description・h1・canonical | ほか |
|---|---|---|
| `/market/jepx` | 4 つとも同じ | 足した 2 行（説明の下「週ごとのまとめ（エリア別の平均と、蓄電池の目線の値差）は JEPX 週次マーケットメモ へ。」・関連「JEPX 週次マーケットメモ（週ごとのエリア別の平均と値差）」）。リンク: `/explainer/spot-market` 1 → 0・`/glossary/jepx` 1 → 0（**12/6 に本番で 404 だった 2 本**）、`/explainer/jepx-arbitrage` 0 → 1・`/glossary/spot-market` 0 → 1・`/glossary/japan-electric-power-exchange` 0 → 1・`/market/weekly` 0 → 3（本文・関連・フッター） |
| `/tools/irr-simulator` | 4 つとも同じ | 用語のリンク `/glossary/jepx` 1 → 0・`/glossary/japan-electric-power-exchange` 0 → 1 |
| `/`・`/projects`・`/grid`・`/milestones` | 4 つとも同じ | フッターに「JEPX 週次マーケットメモ」。`/milestones` に「2026年12月7日 ページ JEPX 週次マーケットメモを公開」 |

## (4) サイトマップ・IndexNow

- ローカルの `/sitemap.xml`: `https://bess-net.jp/market/weekly`（lastmod `2026-12-06T00:00:00.000Z`・weekly・0.8）と `https://bess-net.jp/market/weekly/2026-11-30`（lastmod `2026-12-06T00:00:00.000Z`・monthly・0.6）の 2 本（`/market/weekly` で始まる URL は 2 本だけ）。

- IndexNow: `reports/market-weekly-2026-12-07.indexnow-urls.txt` の 3 URL（`/market/weekly`・`/market/weekly/2026-11-30`・`/market/jepx`）。本番で `/market/weekly` が 200 になったのを確かめてから（(5)）、dry run（本番の鍵のファイル 200 一致）→ `--apply`（10:06:51）→ **1〜3 件目 HTTP 200（受理）**。記録 `reports/market-weekly-2026-12-07.indexnow.json`。

## (5) 本番の確認

commit **`fc4b25b`**（16 ファイル・ファイル名で add）。push 09:54:21 JST → Vercel success **10:01:11**（`commits/fc4b25b/status`）。デプロイを待つ間は本番を見に行かず、GitHub の commit の状態だけを 45 秒ごとに見た。新しい 2 本の URL は、デプロイの前には開いていない。

本番（素の URL・1 本ずつ 5〜7 秒あけて）:

| URL | 時刻（JST） | HTTP・x-vercel-cache・age | 確かめたこと |
|---|---|---|---|
| `/market/weekly` | 10:01:21 | **404・HIT・1,878**（`X-Matched-Path: /404`・Last-Modified 09:30:02） | ★下の申告 |
| `/market/weekly/2026-11-30` | 10:01:28 | 200・PRERENDER・0 | title・description・h1・canonical と本文（script の外）が push の前のローカルと同じ。**表の数字・推移・要点の文が便 §5 と全部同じ**（合わないもの 0） |
| `/market/jepx` | 10:01:35 | 200・PRERENDER・0 | 4 つと本文がローカルと同じ（足した 2 行・直したリンク 3 本） |
| `/sitemap.xml` | 10:01:42 | 200・PRERENDER・0 | `/market/weekly`（lastmod 2026-12-06T00:00:00.000Z・weekly・0.8）と `/market/weekly/2026-11-30`（同・monthly・0.6） |
| `/build-info.json` | 10:06:15 | 200・PRERENDER・0 | builtAt **2026-12-07T09:57:07+09:00**（`fc4b25b` のビルド。10:01 の時点ではまだ旧い 07:23:39 が出ていた） |
| `/market/weekly`（取り直し） | 10:06:20 | **200**・HIT・275（`X-Matched-Path: /market/weekly`） | title・description・h1・canonical と本文がローカルと同じ |

- **`/market/weekly` の 404（申告）**: success の 10 秒後に取った 1 回目は、デプロイの前（09:30:02）に作られた 404 のキャッシュ（`X-Matched-Path: /404`・age 1,878）だった。同じ時点の `/build-info.json` も旧いビルドの値だった＝**デプロイ直後の、CDN が旧いものを配る短い窓**と判断し、短い間隔で見に行かずに 4 分あけて 1 回だけ取り直した（10:06:20）→ 200・本文はローカルと同じ。09:30 にこの URL を開いたのは CC ではない（CC が本番を開いたのは 09:46 からで、新しい 2 本の URL はデプロイの前に開いていない）。IndexNow は 200 を確かめた後に送った。
- 号のページ・`/market/jepx`・サイトマップは 1 回目から新しい内容（PRERENDER / age 0）。

## (6) 申告・気づき

- 差分に無い変更 0。更新履歴 N6 の日付は差分の `2026-12-07` のまま（本番に出た日＝今日）。停止条件の操作 0。microCMS は GET だけ（ビルドの prebuild）。
- **type-check は build の前に 1 回落ちた**（(1)・生成物がまだ無かったため・build の後は ok）。手元で build の前に type-check を回すと毎回こうなる（`src/lib/generated` は追跡外）。prebuild の中の順番は正しい。
- **`/market/weekly` の 1 回目の 404**（(5)）。デプロイ直後の短い窓で、4 分後には解消していた。
- **GA4 にローカルの page_view 3 回**: `next start` を内蔵ブラウザの preview で起動したときのトップ（localhost）と、スマホ幅の確認で開いた `/market/weekly/2026-11-30`・`/market/weekly`（ホスト名 localhost）。ほかの確認は curl（GA4 は動かない）。
- 次の号: 12/13（日）の朝の再ビルドで 12/7〜12/13 の受渡分の号が自動で出る見込み（CC は何もしない）。
- 一時物（リポジトリの外の scratchpad・消していない）: `C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\mw1207\`（差分の写し `mw.patch`・見本の写し `expected.json`・本番の前 `prod_before\`〔6 本と頭〕・ローカルの `local\`〔9 本とサイトマップ〕・本番の後 `prod_after\`・道具 `check_issue.py`・`check_local.py`・`compare_prod.py`・`prod.sh`・`build.log`・`typecheck.log`〔build の前・EXIT 2〕・`typecheck2.log`〔build の後・EXIT 0〕）。リポジトリの中に作った一時物は 0（`next start` が `.next` の中に作ったものはビルドの出力＝追跡外）。
- 作業ツリーにもとからある変更（`src/data/substations/*.json`・`scripts/experimental/operators/alias-expansion-report.json`）は commit に入れていない。

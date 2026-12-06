# 変電所の県のページ便（2026-12-06）— 「変電所名で探す」と、「この県の蓄電所案件」を県で絞った一覧へ（アクセス議論 §11 案 A・B）

コードのみ（microCMS の書き込み 0・訂正履歴 0）。差分のとおり＋**検査の台帳の行番号の直し 1 か所**（(1) に申告）。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\変電所の県のページ便_変電所名で探す・この県の蓄電所案件を県で絞った一覧へ_案A・B_コードのみ_Claude_Code投入_2026-12-05起草_ユウ.md`（9,109 バイト・sha256 の先頭 16 桁 `e11e88d59b8302ef`＝`_QUEUE.md` と一致） |
| 差分 | 同フォルダの `変電所の県のページ便_案A・B_差分_2026-12-05_ユウ.patch`（22,720 バイト・sha256 の先頭 16 桁 **`b8a01251e1d26a59`**＝便と一致） |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 164 行（GO: ユウ 12/05 12:44・EDAさん 12/05 12:43「OK」） |
| 日付の止め | 12/5 の依頼（13:25 JST）では、便の「JST の今日が 2026-12-05 なら何もしないで止める」のとおり止めた（行は GO のまま・報告なし）。**今回は 2026-12-06 16:38 JST に着手**＝止めは外れた |
| 開始 | 2026-12-06 16:38 JST・HEAD `544a00a` |
| 当て方 | `git apply --check` が通ったので `git apply`（`--3way`・手での入れ直しは無し）。変わったファイル 10 本（新 3: `src/lib/substation-name-filter.ts`・`src/components/SubstationNameSearch.tsx`・`scripts/verify-substation-name-filter.ts`／変更 7: `package.json`・`scripts/verify-projects-list.ts`・`src/app/globals.css`・`src/app/grid/[slug]/page.tsx`・`src/app/grid/prefecture/[prefecture]/page.tsx`・`src/app/grid/search/page.tsx`・`src/lib/projects-list.ts`） |
| 停止条件 | rm 系 0・push --force 0・.env の表示 0（ビルドのための読み込みだけ）・microCMS の書き込み 0 |

## (1) 検査と build

- `npm run verify:substation-name-filter` **ok 14**・`npm run verify:projects-list` **ok（軸 1・2）**・`npm run type-check` ok。
- `npm run build` 1 回目（16:4x）: **BUILD EXIT 1**。原因は `Error: UNKNOWN: unknown error, mkdir '…\.next\server\app\glossary'`（`/glossary/aemo-australia` の書き出しで Windows のファイルの一時的な誤り）で、差分の中身とは関係しない。2 回目（〜16:49）: **`BUILD EXIT 0`**・★WARN 0・prebuild の verify は全部 ok（`verify:generated` 14/14・`verify:asset-check` ok・`verify:projects-list` ok・`[substation-name-filter] ok 14`）。
- **差分に無い直し 1 か所（最小）**: 1 回目のビルドの prebuild で `verify:asset-check` が ★WARN「D7: `src/app/grid/[slug]/page.tsx` の 501,506,551,555,557,801,803,809 行に逐語が無い（台帳の改版で行がずれた？）」を出した。差分が同じファイルに 2 行足したため、検査の台帳（`reports/tool-asset-check-questions-2026-10-10.data.json` の D7 の `repo_ref.lines`）の行番号が 2 ずつずれた。差分の前後の行の対応（difflib）で写して **503,508,553,557,559,803,805,811** に直した（書式はそのまま・数字だけ）。直した後の `verify:asset-check` は ok（2 回目のビルドでも ok）。逐語（「<dt>空容量（上位系考慮）</dt>」など）と出典は変えていない。

## (2) title・meta description・h1・canonical の比べ（push の前）

- 本番の「前」: 素の curl で 5 秒あけて 58 本（県のページ 47 本＋変電所の詳細の見本 11 本）を 16:39:22〜16:44:49 に取得。58 本とも HTTP 200。
- **県のページ 47 本**（ビルドの HTML）: title・meta description・h1・canonical が本番と **47 本とも全部同じ**。
- **変電所の詳細の見本 11 本**（各エリア 1 本ずつ＋県の区分の無い `thk-kikan-0008`: `hkd-main-0195`・`thk-miyagi-0401`・`thk-kikan-0008`・`tpg-0860`・`cb-3765`・`rkd-ishikawa-iss0078`・`ksi-local-cs-5`・`egz-okayama-s140001-2`・`ydn-kagawa-0042`・`kyu-498`・`oki-honto-66kv-480002`）: 詳細は事前に作られないので、ローカルのビルドを `next start`（`.claude/launch.json` の next-start）で起動して取った。**11 本とも 4 つとも本番と同じ**（詳細はビルド時の JSON から作る＝microCMS には行かない）。
- **宮城県のページ**（ローカル）: 入力欄 **1**（ラベル「変電所名で探す」1）・`id="subs-list"` **1**・`id="s-thk-miyagi-0402"` **1**・`data-name="仙台"` 2（仙台の 66kV と 154kV の 2 行）・`href="/projects?pref=%E5%AE%AE%E5%9F%8E%E7%9C%8C"` **2**（「10 件 → プロジェクトDB」「この県の蓄電所案件 10 件 → プロジェクトDB」）・`href="/projects"` **1**（メニューの「蓄電所一覧」だけ）・一覧の li **142**＝h1「宮城県の変電所一覧（142件）」・ページの中の id の重なり **0**。
- `/grid/thk-miyagi-0401`（ローカル）: `href="/projects?pref=…宮城県"` **1**（「宮城県 の蓄電所案件 10 件 → プロジェクトDB」）・`href="/projects"` **1**（メニューだけ）。`/grid/thk-kikan-0008`: 「この県の蓄電所案件」の節は無いまま（0）。`/grid/search?prefecture=宮城県&cap_avail_min=10`: 県で絞ったリンク 1・`href="/projects"` 1。
- **ブラウザで動き**（内蔵ブラウザ・localhost）: 宮城県のページで「仙台」→ 8 件（仙台本町・仙台・仙台港・中仙台・南仙台ほか）と「全国の変電所から『仙台』を探す →」。「西仙台」→「宮城県の一覧には『西仙台』を含む変電所がありません。」と全国の検索へのリンク（`/grid/search?q=%E8%A5%BF%E4%BB%99%E5%8F%B0`）。幅 390px で横のはみ出し 0（scrollWidth 390＝clientWidth）。`/projects?pref=宮城県` は地域の選択が「宮城県（10）」・「10 件（全 307 件中）」＝リンクの「10件」と同じ・URL は書き直されない。
  - GA4: ローカルのページも GA4 を読み込んでいた。入力を試す前にそのタブの `gtag` を記録だけする関数に替えたので、`grid_pref_name_search`（`{"prefecture":"宮城県"}`）は記録されただけで送っていない（入力した文字は入っていない＝便のとおり）。ただし、ページを開いたときの page_view はローカルのホストから 3 回（トップ・宮城県・/projects?pref=）送られている（(5)）。

## (3) commit・push・本番

- commit **`8ee4f21`**（差分の 10 ファイル＋検査の台帳 1 本・ファイル名で add）。push 16:52:12 JST → Vercel success **16:58:57**（`commits/8ee4f21/status`・builtAt 16:54:57）。
- 本番（素の URL・クエリはページのものだけ・キャッシュを避ける頭は付けない・1 本ずつ 5 秒あけて・16:59:08〜16:59:34）:

| URL | HTTP | x-vercel-cache / age | title・description・h1・canonical（前と） | 新しいもの（script の外） |
|---|---|---|---|---|
| `/grid/prefecture/宮城県` | 200 | PRERENDER / 0 | 4 つとも同じ | 「変電所名で探す」1・`id="subs-list"` 1・行の印 `<li id="s-…">` **142**＝h1 の 142 件・`/projects?pref=宮城県` 2（「10件 → プロジェクトDB」「この県の蓄電所案件 10件 → プロジェクトDB」）・素の `/projects` 1（メニュー）・id の重なり 0 |
| `/grid/prefecture/広島県` | 200 | PRERENDER / 0 | 4 つとも同じ | 「変電所名で探す」1・`id="subs-list"` 1・行の印 **293**＝h1 の 293 件・`/projects?pref=広島県` 2（「3件」「この県の蓄電所案件 3件」）・素の `/projects` 1・id の重なり 0 |
| `/grid/thk-miyagi-0401` | 200 | MISS / 0 | 4 つとも同じ | `/projects?pref=宮城県` 1（「宮城県の蓄電所案件 10件 → プロジェクトDB」）・素の `/projects` 1（メニュー） |
| `/grid/thk-kikan-0008` | 200 | MISS / 0 | 4 つとも同じ | 「この県の蓄電所案件」の節は無いまま（0）・`/projects?pref=` 0 |
| `/grid/search?prefecture=宮城県&cap_avail_min=10` | 200 | MISS / 0 | 4 つとも同じ（前は push の前のローカルのビルドと比べた＝本番の前を取っていなかったため） | `/projects?pref=宮城県` 1（「蓄電所案件 10件」）・素の `/projects` 1 |

- 県のページは PRERENDER / age 0＝新しい deploy の事前生成をそのまま配っている。詳細と検索は MISS＝新しい deploy で初めて作られた（詳細はビルド時の JSON から・microCMS には行かない）。「TTL 内の既知の窓」に当たるものは無し。
- 本番では入力欄の動き（「仙台」「西仙台」）は試していない（ブラウザで本番を開くと GA4 に計測が送られるため。動きは push の前にローカルで確かめた＝(2)）。

## (4) IndexNow

送らない（便のとおり）。

## (5) 申告

- **GA4 にローカルの page_view 3 回**: (2) のブラウザ確認で localhost のトップ・宮城県のページ・`/projects?pref=宮城県` を開いたとき、ページの GA4（G-JED3B0VH7Q）が page_view を送ったとみられる（ホスト名 localhost）。`grid_pref_name_search` のイベントは送っていない（タブの `gtag` を記録だけの関数に替えてから試した）。GA4 の集計でホスト名 localhost を除けば影響は無い。
- **差分に無い直し**: (1) の検査の台帳の行番号（D7・8 個の数字を +2）。
- **1 回目のビルドの失敗**: (1) の `mkdir` の一時的な誤り。2 回目で通った。2 回の間に変えたのは台帳の行番号だけ（差分の 10 ファイルは変えていない）。
- 一時物（リポジトリの外の scratchpad・消していない）: `C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\ga1206\`（差分の写し `ab.patch`・`targets.txt`・本番の前 `prod_before\`〔58 本の HTML と頭〕・ローカルの `local\`〔13 本〕・本番の後 `prod_after\`〔5 本と `result.json`〕・`prod_check.py`・ビルドのログ 2 本）。リポジトリの中に作った一時物は 0。
- 作業ツリーにもとからある変更（`src/data/substations/*.json`・`scripts/experimental/operators/alias-expansion-report.json`）は commit に入れていない。

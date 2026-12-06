# サイトの小さな直し便（2026-12-06）— エリアのページの「設備区分別ブレークダウン」を関西と沖縄だけに（案 C の副作用の直し）

コードのみ（`src/app/grid/[slug]/AreaPage.tsx` の 1 行の条件）。microCMS の書き込み 0・訂正履歴 0。差分のとおり（差分に無い変更 0）。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\サイトの小さな直し便_エリアのページの設備区分別の表を関西と沖縄だけに_案Cの副作用_コードのみ_Claude_Code投入_2026-12-06起草_ユウ.md`（3,560 バイト・sha256 の先頭 16 桁 `32492ec5db83e73f`＝`_QUEUE.md` と一致） |
| 差分 | 同フォルダの `サイトの小さな直し便_エリアの設備区分別_差分_2026-12-06_ユウ.patch`（1,359 バイト・sha256 の先頭 16 桁 **`17dce7a93e47d76f`**＝便と一致・`38ec19a` に当てて作られた） |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 167 行（GO: ユウ 12/06 18:50・EDAさん 12/06 18:49「OKでｓ」） |
| 開始 | 2026-12-06 18:50:11 JST・HEAD `38ec19a`（＝origin/main） |
| 当て方 | `git apply --check` が通ったので `git apply`（`--3way`・手での入れ直しは無し）。1 ファイル・+4／−1（条件に `(meta.slug === 'kansai' || meta.slug === 'okinawa')` を足し、経緯のコメント 3 行） |
| 停止条件 | rm 系 0・push --force 0・.env の表示 0（ビルドのための読み込みだけ）・microCMS の書き込み 0 |

## (1) 検査と build

- `npm run type-check` ok。
- `npm run build`（〜18:56）**`BUILD EXIT 0`**・★WARN 0。prebuild の verify は全部 ok（`verify:asset-check`・`verify:grid-pages`・`verify:kansai-prefecture`・`verify:kikan-location`・`verify:source-names` ほか）。

## (2) 5 エリアの節の有無と 10 エリアの比べ（push の前）

本番の「前」: 素の curl で 5 秒あけて 10 エリアのページを 18:50:22〜18:51:15 に取得（10 本とも 200・builtAt 17:54:51 の配信＝166 行の便の後）。これとローカルのビルドの HTML（`.next/server/app/grid/<エリア>.html`）を比べた（本文は script を除き、行に分けて差分を取った）。

| エリア | 「設備区分別ブレークダウン」の節（本番 → ローカル） | title・description・h1・canonical | 本文の差分 |
|---|---|---|---|
| 東北 | あり（「基幹系統 4 0 岩手・岩手・西仙台」）→ **無し** | 4 つとも同じ | 4 行＝節の 4 行（見出し・説明の文・表の見出し・基幹系統の行）が消えただけ |
| 中部 | あり（「基幹系統 1 0 静岡変電所」）→ **無し** | 4 つとも同じ | 4 行＝節の 4 行が消えただけ |
| 中国 | あり（「基幹系統 6 0 新山口・新山口・新西広島」）→ **無し** | 4 つとも同じ | 4 行＝節の 4 行が消えただけ |
| 関西 | あり → あり（**前と同じ**: 関西ローカル系 1,332・基幹系統 10〔西京都・西京都（154）・南河内〕） | 4 つとも同じ | 0 |
| 沖縄 | あり → あり（**前と同じ**: 沖縄本島66kV系・配変 77 ほか 6 行） | 4 つとも同じ | 0 |
| 北海道・東京・北陸・四国・九州 | 無し → 無し | 4 つとも同じ | 0 |

- 東北・中部・中国で県を付けた基幹系統の行（4・1・6）は、上の「都道府県別ブレークダウン」の県の行に入ったまま（本文の差分がその節の 4 行だけ＝ほかの表・一覧は変わっていない）。

## (3) 本番の確認

commit **`8d865bc`**（`AreaPage.tsx` 1 本・ファイル名で add）。push 18:56:53 JST → Vercel success **19:03:36**（`commits/8d865bc/status`・builtAt **18:59:29**）。デプロイを待つ間は本番を見に行かず、GitHub の commit の状態だけを 45 秒ごとに見た。

本番（素の URL・1 本ずつ 5〜6 秒あけて・19:04:01〜19:04:14）:

| URL | HTTP | x-vercel-cache / age | 確かめたこと |
|---|---|---|---|
| `/grid/tohoku` | 200 | PRERENDER / 0 | 「設備区分別ブレークダウン」の節が**無い**・title・description・h1・canonical と本文がローカルのビルドと同じ（本文の差分 0 行） |
| `/grid/chugoku` | 200 | PRERENDER / 0 | 節が**無い**・4 つと本文がローカルのビルドと同じ |
| `/grid/kansai` | 200 | PRERENDER / 0 | 節が**ある**（前と同じ）・4 つと本文がローカルのビルドと同じ |

- 3 本とも PRERENDER / age 0＝新しい deploy の事前生成をそのまま配っている。「TTL 内の既知の窓」に当たるものは無し。

## (4) IndexNow

`reports/grid-area-facility-breakdown-2026-12-06.indexnow-urls.txt` の 3 URL（`/grid/tohoku`・`/grid/chubu`・`/grid/chugoku`）。dry run（本番の鍵のファイル 200 一致）→ `--apply`（19:04:28）→ **1〜3 件目 HTTP 200（受理）**。記録 `reports/grid-area-facility-breakdown-2026-12-06.indexnow.json`。

## (5) 申告・気づき

- 差分に無い変更 0。停止条件の操作 0。microCMS は GET だけ（ビルドの prebuild）。
- 一時物（リポジトリの外の scratchpad・消していない）: `C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\fb1206\`（差分の写し `fb.patch`・本番の前 `prod_before\`〔10 本と頭〕・本番の後 `prod_after\`〔3 本と頭〕・道具 `compare.py`・比べの結果 `compare_prod_before_build.json`・`build.log`・`typecheck.log`）。リポジトリの中に作った一時物は 0。
- 作業ツリーにもとからある変更（`src/data/substations/*.json`・`scripts/experimental/operators/alias-expansion-report.json`）は commit に入れていない。
- 166 行の申告のうち、残るのは「西京都変電所（154）（京都府・関西電力送配電）」と括弧が 2 つ続く title（本便の範囲外・触っていない）。

# データと計算方法便 — 「データと計算方法」のページ・引用の書き方のコピー・編集方針の「しないこと」（コードのみ）の報告（2026-12-09・CC・`_QUEUE.md` 176 行）

コードのみ・**microCMS の書き込み 0**。ユウの差分をそのまま当てた（10 ファイル・差分に無い変更 0）。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\データと計算方法便_ページと引用のコピーと編集方針のしないこと_コードのみ_Claude_Code投入_2026-12-08起草_ユウ.md`（8,796 バイト・sha256 の先頭 16 桁 `9a20579ab86632a9`＝`_QUEUE.md` と一致） |
| 差分 | 同フォルダの `データと計算方法便_差分_2026-12-08_ユウ.patch`（32,675 バイト・sha256 の先頭 16 桁 `f237fac039206076`＝便と一致） |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 176 行（GO: ユウ 12/08 22:54・EDAさん 12/8 22:52「任せます　進めて」）。175 行を DONE にした後で、走っている便は無かった |
| 開始 | 2026-12-09 00:16 JST・HEAD `c1da65d`（175 行の報告。市場のページの直し便のコードは `e82fdb9`） |
| 当て方 | `git apply --check` ok → `git apply`（`--3way` も手直しも不要）。commit **`9f02b56`**（10 ファイル・+476／−1） |
| 日付 | **直していない**。差分の公開日 `2026-12-09`（`METHODOLOGY_HISTORY[0].date`）と「改定：2026年12月9日」は、本番に出した日（JST 2026-12-09）と同じ |
| 停止条件 | rm 系 0・push --force 0・.env 表示 0（読み込みのみ）・microCMS は build の読み込みだけ・`/methodology` は本番でデプロイの成功の前に開いていない |

## (1) build と検査

- `npm run build`（`.env.local` を読み込んで）**`BUILD EXIT 0`**・★WARN 0。その後の `npm run type-check` **`TYPECHECK EXIT 0`**。`/methodology` は静的（○）。
- prebuild の `verify:source-names:src`: 出典として書かれた資料名 **36 箇所**（src 36）・**台帳に無い資料名 0 種**（ユウの「36 か所・0」と同じ）。`verify:no-301-links:static` ok。`verify:market-weekly`・`verify:market-monthly`・`verify:market-monthly-site`・`verify:next-step` ほか全部 ok。

## (2) ローカルの確かめ（`next start`・素の URL・§3 の 3）

| 項目 | 結果 |
|---|---|
| `/methodology` | 200（60,386 バイト）・`<title>`「データと計算方法 \| 蓄電所ネット」。見出し **8 つ**: 共通の決まり／JEPX スポット価格（JEPX スポット価格ハブ・週次メモ・月報）／気温と日照時間（週次メモ）／全国の蓄電所一覧（月報の「蓄電所の 1 か月」・事業者 Top50 を含む）／補助金カレンダー（月報の「次の月に締切があるもの」を含む）／試算のツール／引用の書き方／変更の履歴 |
| 数字 | 「0.1 円/kWh」・「直近 30 日」・「直近 12 か月」・「85%」（NREL ATB 2025 年版「Utility-Scale Battery Storage」）・観測点 **9 か所**（札幌・仙台・東京・名古屋・金沢・大阪・広島・高松・福岡）・最初の号「2026年11月30日からの週」「2026年11月号」が出ている（どれもコードの 1 か所から読んだ値） |
| リンク | 本文のリンク 7 本: `/`・`/corrections`・`/editorial-policy`・`/tracker/pf`（ローカル 200）・`https://data.eic-jp.org/`・`https://www.jepx.jp/`（トップだけ）・`https://atb.nlr.gov/electricity/2025/utility-scale_battery_storage`（素の curl で 3 本とも 200） |
| 引用の例 | 「蓄電所ネット「JEPX 週次マーケットメモ 2026年11月30日〜12月6日」（一般社団法人エネルギー情報センター、集計日 2026年12月7日）https://bess-net.jp/market/weekly/2026-11-30（閲覧日 2026年12月9日）」 |
| `/editorial-policy` | 「しないこと」の節（「中立の立場を保つため、次のことはしません。…」）の 5 行が差分の文のまま: 価格や収益の予測値を出しません／掲載の可否や並び順を、お金で決めません／確かめられない数字を、確かめたように書きません／宅地建物取引の媒介・代理はしません／他社の有料のデータや図を転載しません（それぞれ説明の 1 文つき）。末尾「初版公開：2026年4月30日 ／ **改定：2026年12月9日（「しないこと」の節を足した）**」。title・description・h1 は前と同じ |
| 引用の箱 | 週次メモの号・月報の号・`/market/jepx` の 3 ページ。初めの HTML は「（閲覧日 開いた日）」→ ブラウザで開くと「（閲覧日 2026年12月9日）」に替わった |
| コピー | 3 通りで確かめた。(a) `navigator.clipboard.writeText` を受け取りに差し替えてボタンを押す（週次メモ）＝写った文が箱の 1 行と**同じ**・「コピーしました」。(b) クリップボードの API を無くして textarea の道（`execCommand('copy')`）を通す（月報）＝同じ文・「コピーしました」。(c) 差し替えなしで本物のクリック（JEPX ハブ）＝「コピーしました」。下の 1 行は (a) で写った文をそのまま貼ったもの: |

```
蓄電所ネット「JEPX 週次マーケットメモ 2026年11月30日〜12月6日」（一般社団法人エネルギー情報センター、集計日 2026年12月9日）https://bess-net.jp/market/weekly/2026-11-30（閲覧日 2026年12月9日）
```

| 項目 | 結果 |
|---|---|
| hydration | 3 ページとも、ブラウザのコンソールに hydration の警告なし |
| フッター・サイトマップ | フッターに「データと計算方法」（`/methodology`）。`/sitemap.xml` に `https://bess-net.jp/methodology` |
| スマホ幅 375 | `/methodology`・`/editorial-policy`・週次メモの号（引用の箱の幅 327）で横のはみ出し 0（`scrollWidth` 375） |
| ほかに変わっていないこと | 週次メモの号・月報の号・`/market/jepx`・`/editorial-policy` の title・description・h1 は前と同じ（前＝175 行のビルド・12/8）。見える本文の差は、引用の箱・フッターのリンク・編集方針の節と改定の日と、12/8→12/9 の集計の日付による値だけ |

## (3) 本番・IndexNow

- push 00:23（`9f02b56`）→ Vercel **success 00:31:10**（GitHub の commit の状態を 1 分ごとに見た・待つ間は本番を見に行っていない）。`/build-info.json` の builtAt **2026-12-09T00:26:43+09:00**。`/methodology` は、この成功の後に初めて開いた。
- 照合（00:31:53〜00:32:25・1 本ずつ約 5 秒あけ・素の URL・1 回だけ・403 の challenge なし）:

| ページ | HTTP・x-vercel-cache・age・バイト | 確かめたこと |
|---|---|---|
| `/methodology` | 200・**HIT・24**（本 deploy の成功の後に作られたもの）・60,386 | 見える本文がローカルのビルドと同じ（バイト数も同じ） |
| `/editorial-policy` | 200・PRERENDER・0・52,244 | 「しないこと」の節・改定の日。ローカルと同じ |
| `/market/weekly/2026-11-30` | 200・PRERENDER・0・96,507 | 引用の箱。ローカルと同じ |
| `/market/monthly/2026-11` | 200・PRERENDER・0・141,715 | 引用の箱。ローカルと同じ |
| `/market/jepx` | 200・PRERENDER・0・2,952,114 | 引用の箱。ローカルと同じ |

- **IndexNow**: `reports/methodology-2026-12-09.indexnow-urls.txt` の 5 URL（便のとおり）。dry run（5 件・本番の鍵のファイル 200 一致・鍵 `605d…`）→ `--apply`（00:32:4x）→ **1〜5 件目 HTTP 200（受理）**。記録 `reports/methodology-2026-12-09.indexnow.json`（鍵は記録に無い）。

## (4) 申告・気づき

1. **貼り付けの確かめ**: 内蔵ブラウザはクリップボードの読み出しをさせない（Ctrl+V で一時の textarea に貼っても空だった）ので、「貼り付けて確かめる」は (a)(b) の受け取りで代えた。(c) の本物のクリックは「コピーしました」と出たので、EDAさんの PC のクリップボードに引用の 1 行が入った可能性がある。確かめのために作った一時の textarea はローカルのページの中だけ（読み直しで消える）。
2. **ページの文とコードで気づいたこと（直していない）**: 「全国の蓄電所一覧」の「状態」の行は、コードの `STATUS_ORDER`（稼働中・建設中・接続検討中・計画中・廃止）をそのまま並べる。microCMS の 450 件の状態は 稼働中 210・計画中 169・建設中 61・**空 10**（12/8 23:23 の GET）で、`/projects` は空を「**その他**」として見出しに出す（「その他 7」）。接続検討中・廃止は今 0 件。ページには「その他」の説明が無い。
3. 補助金の状態の行・Top50 の行は、コード（`deriveSubsidyStatus`・`displaySubsidyStatus`・`precompute-operator-ranking.ts` の容量の合計の降順）と合っている。
4. NREL ATB のリンクの行き先は `atb.nlr.gov`（`storage-assumptions.ts` の既存の値・本便で変えていない）。素の curl で 200。
5. 一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\md1209\`: `before\`〔当てる前のビルドの HTML 4 本〕・`local\`〔`next start` から取った 6 本〕・`build.log`・`typecheck.log`）にだけ作った。消していない。内蔵ブラウザはローカル（localhost:3000）だけを開いた。

# projects 便（2026-12-12）— 会津若松蓄電所の更新・パシフィコ・エナジー小金井の所在地の訂正・219MWh の受注の行の表示の直し

microCMS `projects` の **PATCH 3（16 op）**＋ `src/data/corrections.json` に 2 件。POST・DELETE・PUT・301・除外 0。リポは書込の道具（12/3 の道具の写し）・計画の写し・資料名の台帳 4 件・訂正履歴 2 件。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\projects便_会津若松の更新と小金井の所在地と219MWhの行_PATCH3・訂正履歴2件_Claude_Code投入_2026-12-12起草_ユウ.md`（9,314 バイト・sha256 の先頭 16 桁 `ccea83da5da9c8c8`＝`_QUEUE.md` と一致） |
| 計画 | 同フォルダの `projects-plan-2026-12-12_Z_会津若松と小金井と219MWhの行_一次照合済み_ユウ.json`（21,620 バイト・sha256 の先頭 16 桁 `1ca28bff4e23a20e`＝便と一致）。リポに `reports/projects-plan-2026-12-12-Z_ユウ.json` として写した |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 188 行（GO: ユウ 12/12 12:5x・EDAさん 12:51「Goしてください」）。188・189 の 2 本の 1 本目 |
| 開始 | 2026-12-12 13:11 JST・HEAD `b6c9149`（187 行の報告） |
| 道具 | `scripts/build-projects-2026-12-12.ts --part=Z`（GET だけ・12/3 の道具の写しで、計画と出力の名前だけ変えた）→ `scripts/apply-projects-2026-12-03.ts`（`runApplier`・既定 dry run）。計画 `reports/projects-banpu-pacifico-patch-2026-12-12.json`、記録は `-dry-`／`-apply-`／`-rerun-` |
| 停止条件 | rm 系 0・push --force 0・.env 表示 0（読み込みのみ）・microCMS は PATCH 3 と GET だけ（POST・DELETE・PUT 0）・webhook は止めていない・除外の一覧は触っていない |

## (1) 照合（一次 6 本）

- **一次 6 本**を素の curl で取り直した（13:11:05〜13:11:21 JST・約 3 秒あけ・ブラウザのふりをする UA なし）。6 本とも HTTP 200。

| key | 取得（バイト・sha256 の先頭 16 桁） | 計画との違い |
|---|---|---|
| PX288（パワーエックス 2026-12-10） | 237,064・`97f014dd06d9f726` | バイト数は同じ・sha は違う（PR TIMES は取るたびに少し変わる） |
| PX164（パワーエックス 2025-06-05） | 255,000・`29bfd154ae916d6a` | 同上 |
| PE1209（パシフィコ・エナジー 2025-12-09） | 45,224・`dcecf37855f6e9c3` | **同じ** |
| PE1201（パシフィコ・エナジー 2026-12-01） | 45,471・`e4575d5a3b82489a` | **同じ** |
| PEESS（事業紹介の蓄電池のページ） | 50,553・`11ff899c8916d269` | **同じ** |
| AP562500（@Press 562500） | 288,866・`fd80e6e633d4ceb8` | バイト数も sha も違う（計画 288,438）。照合は下のとおり合う |

- **照合**（12/2 の道具 `scratchpad\pj1202\check_primary.py`。本文の「」は入れ子を外側で 1 つに数え、**その行の `own_primary` の一次だけ**に照らした・訂正履歴の「」は basis だけ）:
  - `<title>` の主見出し 6/6 が計画の題名と同じ。
  - P1: `ev` **11/11**・本文の「」**17/17**・出典リンク 2/2（PX288・PX164）
  - P2: `ev` **10/10**・本文の「」**11/11**・出典リンク 2/2（PE1209・PE1201）
  - P3: `ev` **3/3**・本文の「」**6/6**・出典リンク 1/1（PX164）。道具は P3 の本文の **当サイトの 2 拠点のページへのリンク**（`/projects/banpu-fukushima-bess`・`/projects/banpu-miyazaki-bess`）も「own_primary 以外のリンク」と数えて 2 件を出したが、これは便の「2 拠点への案内」のリンクで、出典のリンクではない（計画の source_links も P3 は 1/1）。
  - 計 `ev` **24/24**・本文の「」**34/34**＝計画の checks（ev 24・body_quotes 17／11／6）と同じ。空白を除いて合ったもの 0。
  - 訂正履歴 2 件: 「」**3/3**（pacifico-tokyo）・0/0（pr-219mwh-bess）・basis の題名 3/3。
- **書く前の確かめ**（GET だけ・13:12:34）: 計画の old と **16/16 一致**（本文 3 は GET の値を old に使う＝P1 902 字・P2 658 字・P3 556 字）・keep **17/17 一致**・problems 0。P1 の id は slug から引いて **`sl9lnsskyf4h`**（185 行の報告と同じ）。P2 `wd73geq13`・P3 `zmqozxnvz`。dry run: PATCH 3・中止 0・失敗 0・生の文字列の不一致 0。
- **#127**: 書込の前に、書込対象の 3 ページと `/projects`・`/corrections` は本番で開いていない。事業者の判定の前の状態は、判定の道具の写し（`scratchpad\pc1122e\dump_g_sim.ts`・GET だけ・13:12）で取った。

## (2) PATCH と GET 照合

- **PATCH 3**（13:12:52〜13:13:01 JST）: 3 件とも **送った欄が送信値と一致・他の欄の変化 0**（#106／#122）→ dry run の再実行: **skip 3**（最終状態と一致）。直接の GET でも、送った 16 欄が全部計画の new と同じ・P1 の状態 `["建設中"]`（select の値が黙って落ちていない）・P2 の prefecture が空・P3 の状態 `[]` と cod が空を確かめた。

| | slug（id） | 旧 → 新（GET で読み戻したもの） |
|---|---|---|
| P1 | `banpu-fukushima-bess`（`sl9lnsskyf4h`） | 名前 福島県特別高圧蓄電所（バンプージャパン）→ **会津若松蓄電所（バンプージャパン）**／市区町村 空 → **会津若松市**／状態 計画中 → **建設中**／事業者 バンプージャパン株式会社 → **会津若松バッテリー事業合同会社（バンプージャパン株式会社の出資先）**／運転開始予定 2028年 → **2027年度**／出典 PX164 → **PX288**／本文 902 → 1,036 字。都道府県（福島県）・出力 26・容量 109.6・EPC（空）・市場（空）は変えていない |
| P2 | `pacifico-tokyo`（`wd73geq13`） | 名前 小金井蓄電池プロジェクト（パシフィコ・エナジー）→ **パシフィコ・エナジー小金井蓄電池プロジェクト**／都道府県 東京都 → **空**／事業者 パシフィコ・エナジー → **パシフィコ・エナジー株式会社**／運転開始 2025年12月 → **2025-12-09**／出典 @Press → **PE1209**／本文 658 → 893 字。市区町村（空）・状態（稼働中）・出力 2・容量 10・EPC（空）・市場（容量市場・需給調整市場・JEPX）は変えていない |
| P3 | `pr-219mwh-bess`（`zmqozxnvz`） | 状態 建設中 → **空**／運転開始予定 2025-06-05 → **空**／本文 556 → 604 字。名前・都道府県（空）・出力 26・容量 219・事業者（パワーエックス）・出典（PX164）は変えていない |

- **事業者の判定の前後**（判定の道具の写し・書込の前 13:12 と後 13:13・576 社）: **変化 0 社**。パシフィコ・エナジー株式会社（`pacifico-energy`）の保有は前後とも 3 件（`pacifico-nasushiobara-bess`・`pacifico-oita-bess`・`pacifico-tokyo`）。株式会社パワーエックス（`agg-01159056`）の関与 15 件も同じ。バンプージャパンの事業者ページは無い（便のとおり）。

## (3) 訂正履歴・台帳・build

- **訂正履歴** `src/data/corrections.json` に 2 件（624 → 626）: `20261212-01`（`/projects/pacifico-tokyo`）・`20261212-02`（`/projects/pr-219mwh-bess`）・kind「訂正」・date 2026-12-12（本番に出た日も 12/12）。before・after・basis は計画のとおり。internalRef はこの報告（データと同じ commit に入れた）。
- **資料名の台帳** `src/data/source-documents.json` に **4 件**（619 → 623）: PX288・**PX164**・PE1209・PEESS。PE1201 は 12/8 の便で登録済み。**PX164 は便の列挙に無いが、P1・P3 の本文と訂正履歴 `20261212-02` の basis に資料名が出るのに未登録だったので、受け入れ基準（資料名は台帳に登録）と 12/3 の前例に合わせて足した**。AP562500（@Press）は直した後の出典・本文に出ないので足していない。`title_verbatim` は 13:11 に取った `<title>` の逐語。既存の行は変えず、配列の末尾に足しただけ（差は 36 行の追加だけ。最初に JSON の書き出しで既存の行の書式〔1 行の配列〕まで崩したので、HEAD の本文の末尾に 4 件を文字列で足す形に作り直した）。
- `npx tsc --noEmit` exit 0・誤り 0 件。`npm run build`（`BUILD EXIT 0`）の prebuild の verify: `verify:generated` 18/18・`verify:corrections` 626 件（訂正 500）・`verify:source-names` 台帳 623 件・台帳に無い資料名 0・`verify:projects-list` 軸 1・2 ok・`verify:no-301-links:static` ok。
- **WARN 1 件（便の「全部 ok」と違う）**: `verify:corrections` が `20261212-02: 訂正なのに projects/pr-219mwh-bess が除外の一覧に在る`。`pr-219mwh-bess` は 2026-09-25 から `EXCLUDED_PROJECT_SLUGS`（一覧・件数・合計・sitemap の外・詳細は 200 で noindex）で、便はそれを変えずに詳細ページの表示を直して訂正履歴を足すもの＝検査の決まり（除外の一覧に在る記録は「表示の停止」のはず）と便の設計が合わないための警告。ビルドは止まらない（exit 0）。直していない（決まりを変えるか、例外にするかはユウの判断）。
- build の後: `verify:corrections --html .next/server/app` は同じ WARN 1 件だけ・`verify:projects-labels --html`（HTML 367 件・状態のバッジ無し 0）ok・`verify:projects-list --html`（軸 3: 表 4・行 316・`data-list-total` 316・見出し **稼働中 168／建設中 53／計画中 88／その他 7**・年 2027 **22**／2028 **19**）ok・`verify:no-301-links` All checks passed。
- **ローカルの詳細ページの古い表示（#116）**: ビルドした直後の `next start` で、`/projects` の一覧は新しい値なのに、3 本の詳細ページ（ISR・`revalidate = 600`・実行時の microCMS の取得）だけが**直す前の表示**だった（訂正履歴の節は新しい）。手元の `.next/cache/fetch-cache` に書込前の取得結果が残っていたため。ビルドから 10 分を過ぎた 13:30 にもう一度開くと作り直され、3 本とも新しい表示になった（下の (4) の本番と見える本文が同じ）。本番には出ていない（本番は (4) のとおり最初から新しい）。

## (4) 本番の確認

Vercel: データの commit `09fd2d1`（この報告の (0)〜(2) を含む）success **2026-12-12 13:35:33 JST**（push 13:22:57）。書込の webhook のビルドは `b6c9149` に 3 本（13:13:05〜08 に開始）・success 13:21:30 と 13:28:38・1 本は取り消し。`/build-info.json` の builtAt **13:31:35**（`09fd2d1` のビルド）。デプロイを待つ間は本番を見に行かず、GitHub の commit の状態だけを 1 分ごとに見た。本番は success の後に素の URL を curl で 1 本ずつ・約 6〜7 秒あけて 1 回（13:36:22〜13:37:04）。

| ページ | HTTP・x-vercel-cache・age | 確かめたこと |
|---|---|---|
| `/build-info.json` | 200 | builtAt 2026-12-12T13:31:35+09:00 |
| `/projects` | 200・HIT・6 | **316 掲載件数・3,512.9 合計出力 MW（293 件分）・11,861.6 合計容量 MWh（279 件分）**（件数と合計は前と同じ）・見出し **稼働中（168件）・建設中（53件）・計画中（88件）・その他（7件）**・地域 **東京都（2）・関東 全体（60）・所在地が未記載・確認中（2）・福島県（11）**・運転開始の年 **2027年（22）・2028年（19）**（2025年 43・2026年 81）＝便の見込みと全部同じ。新しい名前 2 つが一覧に・旧の名前「福島県特別高圧蓄電所（バンプージャパン）」0・`pr-219mwh-bess` へのリンク 0 |
| `/projects/banpu-fukushima-bess` | 200・PRERENDER・0 | h1「会津若松蓄電所（バンプージャパン）」・状態のバッジ **建設中**・**所在地 福島県 会津若松市**・事業者「会津若松バッテリー事業合同会社（バンプージャパン株式会社の出資先）」・**運転開始予定 2027年度**・出典 PX288・本文（PX164 へのリンクも）・`index, follow`・訂正履歴なし（便のとおり） |
| `/projects/pacifico-tokyo` | 200・PRERENDER・0 | h1「パシフィコ・エナジー小金井蓄電池プロジェクト」・**所在地の行が無い**・稼働中・事業者 パシフィコ・エナジー株式会社・**運転開始 2025-12-09**・市場参加「容量市場 / 需給調整市場 / JEPX」（前と同じ）・出典 PE1209・`index, follow`・記事末の訂正履歴 **`20261212-01`**。「東京都」「小金井市」は訂正履歴の文にだけ残る |
| `/projects/pr-219mwh-bess` | 200・PRERENDER・0 | **`noindex, follow`** のまま・**状態と運転開始の行が無い**・2 拠点のページへのリンク（`/projects/banpu-fukushima-bess`・`/projects/banpu-miyazaki-bess`）各 1・訂正履歴 **`20261212-02`**。「建設中」「2025-06-05」は訂正履歴の文にだけ残る |
| `/corrections` | 200・PRERENDER・0 | **いま 626 件（訂正 500 件・表示の停止 125 件・表示の再開 1 件）**（+2）・先頭が 2026年12月12日の 2 件 |
| `/operators/pacifico-energy` | 200・PRERENDER・0 | title「…案件3件・関連ニュース3本…」・案件のリンク 3（那須塩原・大分・小金井）＝件数は前と同じ（便の見込みどおり） |

- 3 本の詳細ページ・`/corrections`・`/operators/pacifico-energy` の見える本文は、(3) で作り直したローカルと**同じ**。

## (5) IndexNow

`reports/projects-banpu-pacifico-2026-12-12.indexnow-urls.txt` の 4 URL（`/projects/banpu-fukushima-bess`・`/projects/pacifico-tokyo`・`/projects`・`/corrections`。`pr-219mwh-bess` は noindex なので入れていない）。dry run（4 件・本番の鍵のファイル 200 一致・鍵 `605d…`）→ `--apply`（13:37:30）→ **1〜4 件目 HTTP 200（受理）**。記録 `reports/projects-banpu-pacifico-2026-12-12.indexnow.json`（鍵は記録に無い）。

## (6) 申告・気づき

- 停止条件の操作 0。microCMS は PATCH 3 と GET だけ。一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\pj1212\`: `pri\`〔一次 6 本〕・`pri_list.txt`・`dump_before.json`／`dump_after.json`〔と log〕・`get3.ts`・`add_c_and_ledger.py`・`sd_head.json`・`chk188.py`・`local\`・`local2\`・`local3\`・`prod\`・`build.log`）にだけ作った。消していない。事業者の判定の道具は `src/lib/generated/` に生成物を書く（gitignore・ビルドで作り直す）。
- 便の「変えないもの」（`banpu-miyazaki-bess`）は触っていない。
- 上の (3) の 2 つ（台帳に PX164 を足したこと・`verify:corrections` の WARN 1 件）。

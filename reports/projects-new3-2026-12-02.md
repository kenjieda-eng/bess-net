# projects 便（2026-12-02 夜）— 新規 3 件（埼玉滑川〔クラダシ〕・岡山市〔コクエイ〕・小豆島の併設蓄電池〔コスモ〕）

microCMS `projects` の **POST 3** だけ。PATCH・DELETE・PUT・301・除外・訂正履歴 0。リポは書込の道具の更新（12/2 の POST の道具に `--part=O` を足した）・計画の写し・資料名の台帳 5 件。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\projects便_新規3件_埼玉滑川・岡山市コクエイ・小豆島の併設蓄電池_POST3_Claude_Code投入_2026-12-02起草_ユウ.md`（6,564 バイト・sha256 の先頭 16 桁 `421848b12ad983cb`＝`_QUEUE.md` と一致） |
| 計画 | 同フォルダの `projects-plan-2026-12-02_O_新規3件_埼玉滑川・岡山・小豆島_一次照合済み_ユウ.json`（16,382 バイト・sha256 の先頭 16 桁 `59fd1215fc9e89b5`＝便と一致）。リポに `reports/projects-plan-2026-12-02-O_ユウ.json` として写した |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 155 行（GO: ユウ 12/02 20:09・EDAさん 20:08「任せます」） |
| 開始 | 2026-12-02 20:09 JST・HEAD `059069d`（154 行の報告の commit の後） |
| 道具 | `scripts/build-projects-posts-2026-12-02.ts --part=O`（GET だけ）→ `scripts/apply-projects-2026-12-02.ts --plan=reports/projects-new3-posts-2026-12-02.json`（`runApplier`・既定 dry run）。記録は `reports/projects-new3-posts-{dry,apply,rerun}-2026-12-02.json` |
| 停止条件 | rm 系 0・push --force 0・.env 表示 0（読み込みのみ）・microCMS は POST 3 と GET だけ（PATCH・DELETE・PUT 0）・webhook は止めていない |

## (1) 照合と書く前の確かめ

- **一次 5 本**（PR TIMES・クラダシ 000000755.000014485・Sustech 000000098.000092942・テスホールディングス 000000194.000143072・コスモエネルギーHD 000000347.000098598・パワーエックス 000000287.000109041）を素の curl で取り直した（20:09:39〜20:09:50 JST・1.5 秒あけ・ブラウザのふりをする UA なし）。5 本とも HTTP 200。バイト数は Sustech が 255,934（計画 256,536・−602）のほかは計画と同じ。sha256 はパワーエックスだけ計画と同じ（ほかはページの動く部分で違う）。`dateModified` は 5 本とも 12/2 より前（最新はパワーエックスの 2026-12-01 15:02:31）。`<title>` の主見出しは 5 本とも計画の題名と同じ（クラダシの題名の「辻󠄀」の異体字の印も同じ）。
- **照合**（scratchpad の `pj1202\check_primary.py`。本文の「」は入れ子を外側で 1 つに数え、**その行の `own_primary` の一次だけ**に照らした）:

| 行 | 照らした一次 | `ev` | 本文の「」 | 出典リンク（題名・URL） |
|---|---|---|---|---|
| P1 埼玉滑川 | クラダシ 755・Sustech 98 | 11/11 | 14/14 | 2/2 |
| P2 岡山市（コクエイ） | テスHD 194 | 6/6 | 7/7 | 1/1 |
| P3 小豆島の併設 | コスモ 347・パワーエックス 287 | 9/9 | 8/8 | 2/2 |

  - 合わないもの 0。どれも空白をそのまま 1 つにした本文で合った（空白を全部除いてやっと合ったもの 0）。
- **書く前の確かめ**（GET だけ）: slug 3 つ（`kuradashi-namegawa-bess`・`kokuei-okayama-bess`・`cosmo-shodoshima-heisetsu-bess`）は microCMS に 0 件。名前のほか、所在地と出典でも全 428 件を見た: 「滑川」「コクエイ」「小豆」・香川県の案件・岡山市の案件・一次 5 本の URL のどれも既存に無い（クラダシ・Sustech・テス・コスモの既存の案件は、所在地・出力・容量の違う別の設備）。select の値（稼働中・計画中・JEPX）は選択肢にある。dry run: POST 3・中止 0・失敗 0・生の文字列の不一致 0。
- **#127**: 書込の前に、書込対象の 3 ページと `/projects` は本番で開いていない。書く前の記録は、香川県の県のページ（書込対象ではない・20:10:48 に 1 回）と、事業者の判定の道具の写し（`pc1122e\dump_g_sim.ts`・GET だけ）で取った。

## (2) 書込と GET 照合

- **POST 3**（20:11:29〜20:11:38 JST）: 3 件とも **全 13 field が送信値と一致**（#106）→ dry run の再実行: **skip 3**（既存あり）。id は自動採番。

| | slug（id） | 値 |
|---|---|---|
| P1 | `kuradashi-namegawa-bess`（`n8cl9ga6ueim`） | 埼玉滑川蓄電所・**稼働中**・1.996MW／8.146MWh・埼玉県 比企郡滑川町・事業者 合同会社クラダシ・インベストメント・運転開始 2026-11-24・市場 JEPX・EPC は空・出典 クラダシ 755・本文 3 段落（Sustech 98 も出典） |
| P2 | `kokuei-okayama-bess`（`vubxy037g`） | 岡山県岡山市の系統用蓄電所（コクエイ）・**計画中**・1.998MW／8.266MWh・岡山県 岡山市・事業者 株式会社コクエイ・EPC テス・エンジニアリング株式会社・運転開始と市場は空・出典 テスHD 194・本文 3 段落 |
| P3 | `cosmo-shodoshima-heisetsu-bess`（`dx8wgmgbmx9`） | 小豆島太陽光発電所の併設蓄電池（コスモエネルギーグループ）・**計画中**・1.99MW／8.226MWh・香川県 小豆郡小豆島町・事業者 コスモエネルギーホールディングス（コスモエネルギーソリューションズが運営）・EPC 昭電テックス株式会社・運転開始 2028年1月・市場は空・出典 コスモ 347・本文 4 段落（パワーエックス 287 も出典） |

## (3) 台帳・build

- **資料名の台帳** `src/data/source-documents.json` に **5 件**（590 → 595・一次 5 本は全部未登録だった）。`title_verbatim` は 20:09 に取った `<title>` の逐語。既存の行は変えず、配列の末尾に足しただけ（差は 45 行の追加だけ）。
- **事業者の判定の前後**（判定の道具の写し・書込の前 20:10 と後 20:12）: 577 社のうち変わったのは 4 社だけ＝見込みどおり。
  - 株式会社Sustech（`agg-sustech-0957`）: 関与 ＋ 滑川（運用・最適化）
  - テス・エンジニアリング株式会社（`agg-01056993`）: 関与 ＋ 岡山（EPC・施工）
  - 株式会社パワーエックス（`agg-01159056`）: 関与 ＋ 小豆島（機器供給）
  - コスモエネルギーホールディングス株式会社（`cosmo-energy-hd`）: 保有 ＋ 小豆島
  - 合同会社クラダシ・インベストメント2号（`kuradashi-investment-2`）: 変化 0（保有 2 件のまま）。
- `npm run type-check` ok。`npm run build`（`BUILD EXIT 0`・〜20:17）の prebuild の verify は全部 ok（`verify:generated` 14/14・`verify:corrections` 616 件・`verify:source-names` 台帳 595 件・台帳に無い資料名 0・`verify:projects-list` 軸 1・2）。`--html .next/server/app` で `verify:projects-labels`（HTML 367 件・状態のバッジ無し 0）・`verify:projects-list`（軸 3: 行 295・`data-list-total` 295・見出し 稼働中 160／建設中 53／計画中 76／その他 6）とも ok。`verify:operators` PASS・`verify:linkify` 15 ページとも clean。
- ビルドの生成物: `projects-listed-count.json` 295・`projects-pref-count.json` 埼玉県 14・岡山県 7・香川県 1。
- **香川県の県のページ（便 §2 の push の前の確かめ）**: ローカルのビルドの `/grid/prefecture/香川県` の title・meta description・h1 は、本番（20:10:48 に取得・x-vercel-cache PRERENDER）と **3 つとも同じ**（title「香川県の変電所 系統空き容量 — 四国電力送配電管内58件｜蓄電所ネット」・h1「香川県の変電所一覧（58件）」）。違いは「この県の蓄電所案件 1件 → プロジェクトDB」の節が新しく出ることだけ → push した。
- **変電所のページ（12/5 の近藤さんの調査まで変えないもの）**: ビルドした `/grid` の HTML 1,142 本の title・meta description・h1 を、154 行のビルド（scratchpad の `pj1202\grid_meta_now.json`）と比べて **変化 0**。本文が変わったのは **埼玉県・岡山県・香川県の県のページ 3 本だけ**（案件数）。

## (4) 本番の確認

Vercel: `6fd87e1` success 2026-12-02 20:34:27 JST（push 20:22:16）。書込の webhook のビルドは `059069d` に 3 本（20:11:43〜20:11:46 に開始）・success 20:20:18 と 20:26:58・1 本は取り消し。`/build-info.json` の builtAt **20:30:10**（`6fd87e1` のビルド）。デプロイを待つ間は本番を見に行かず、GitHub の commit の状態だけを 30 秒ごとに見た。本番は success の後に素の URL を curl で 1 本ずつ・約 4 秒あけて 1 回（20:34:50〜20:35:48）。

| ページ | HTTP・x-vercel-cache・age | 確かめたこと |
|---|---|---|
| `/build-info.json` | 200・PRERENDER・0 | builtAt 2026-12-02T20:30:10+09:00 |
| `/projects` | 200・HIT・18 | **295 掲載件数・3,122.2 合計出力 MW（273 件分）・10,098.6 合計容量 MWh（258 件分）**・見出し **稼働中（160件）・建設中（53件）・計画中（76件）・その他（6件）**・`data-list-total` 295・新規 3 件の行あり＝見込みと同じ（age 18＝20:34:36 の生成で、success の後） |
| `/projects/kuradashi-namegawa-bess` | 200・PRERENDER・0 | title「埼玉滑川蓄電所 \| 蓄電所ネット」・稼働中・出力 1.996 MW・容量 8.146 MWh・埼玉県 比企郡滑川町・事業者 合同会社クラダシ・インベストメント・運転開始 2026-11-24・市場参加 JEPX・出典 755・本文 3 段落（script の外）・`index, follow` |
| `/projects/kokuei-okayama-bess` | 200・PRERENDER・0 | 計画中・出力 1.998 MW・容量 8.266 MWh・岡山県 岡山市・事業者 株式会社コクエイ・EPC テス・エンジニアリング株式会社・運転開始の行なし・出典 194・本文 3 段落・`index, follow` |
| `/projects/cosmo-shodoshima-heisetsu-bess` | 200・PRERENDER・0 | 計画中・出力 1.99 MW・容量 8.226 MWh・香川県 小豆郡小豆島町・事業者 コスモエネルギーホールディングス（コスモエネルギーソリューションズが運営）・EPC 昭電テックス株式会社・運転開始予定 2028年1月・出典 347・本文 4 段落・`index, follow` |
| `/operators/agg-sustech-0957` | 200・PRERENDER・0 | 「株式会社Sustechが関与する案件（保有以外）」に **滑川（運用・最適化・1.996MW / 8.146MWh）**。保有・開発は米原の 1 件のまま |
| `/operators/agg-01056993` | 200・PRERENDER・0 | テス・エンジニアリングの関与に **岡山（EPC・施工）** |
| `/operators/cosmo-energy-hd` | 200・PRERENDER・0 | 保有・開発案件に **小豆島**。title「…— 案件3件・関連ニュース1本…」（保有が 2 → 3 件になったので、title の件数も 2 → 3） |
| `/operators/agg-01159056` | 200・PRERENDER・0 | パワーエックスの関与に **小豆島（機器供給）** |
| `/operators/kuradashi-investment-2` | 200・PRERENDER・0 | 滑川へのリンク無し・title「…案件2件…」（変化なし） |
| `/grid/prefecture/埼玉県`・`岡山県` | 200・PRERENDER・0 | 「この県の蓄電所案件」**14 件・7 件** |
| `/grid/prefecture/香川県` | 200・PRERENDER・0 | 「この県の蓄電所案件」**1 件**（前は節が無かった）。title・meta description・h1 は **20:10:48 の本番と同じ** |
| `/grid/kyu-836` | 200・MISS・0 | title・meta description・h1 は **154 行の確認（19:35:54）の本番と同じ** |

## (5) IndexNow

`reports/projects-new3-2026-12-02.indexnow-urls.txt` の 4 URL（3 ページ＋`/projects`）。dry run（4 件・本番の鍵のファイル 200 一致）→ `--apply`（20:36:3x）→ **1〜4 件目 HTTP 200（受理）**。記録 `reports/projects-new3-2026-12-02.indexnow.json`。

## (6) 申告・気づき

- 停止条件の操作 0。microCMS は POST 3 と GET だけ。一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\pn1202\`: `pri\`・`prod_before\`・`prod\`・`projects_all.json`・`dump_before.json`／`dump_after.json`・`grid_meta_now.json`・`build.log`）にだけ作った。消していない。
- **資料名の台帳**（便に書かれていない・受け入れ基準の「資料名は書く前に一次の title を取り台帳に登録」による）に 5 件を足した。
- 便 §2 の「載せないもの」（岐阜下呂・愛知県東郷町）は触っていない。
- コスモエネルギーHD の事業者ページの title の件数が 2 → 3 件に変わった（保有に小豆島が入ったため。変電所・県・エリアのページではない）。
- 書込の webhook のビルド（20:20:18 公開）から `6fd87e1` の公開（20:34:27）までの約 14 分は、データは新しく、資料名の台帳だけが入る前の形だった（台帳はページの表示に出ない）。
- 新規 3 件の id は自動採番（slug と違う）。projects ではこれまでと同じで、詳細は slug で引く。

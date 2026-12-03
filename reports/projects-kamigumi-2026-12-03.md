# projects 便（2026-12-03 夜）— 上組の蓄電所の整理（重複 1 件の 301・新規 2 件〔東京都海の森・上組日吉原（仮称）〕・事業者ページ kamigumi の直し）

microCMS `projects` の **POST 2**・`operators` の **PATCH 1（2 op）**・`src/lib/projects-301.ts` に **1 行（35 番）**・`src/data/corrections.json` に **3 件**・資料名の台帳 3 件。DELETE・PUT 0（`kamigumi-bess` のレコードは消していない）。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\projects便_上組の蓄電所の整理_重複1件の301と新規2件・事業者ページの直し_POST2・PATCH1・訂正履歴3件_Claude_Code投入_2026-12-03起草_ユウ.md`（9,215 バイト・sha256 の先頭 16 桁 `2a8b28fc0ca30208`＝`_QUEUE.md` と一致） |
| 計画 | 同フォルダの `projects-plan-2026-12-03_T_上組の重複1件と新規2件・事業者ページの直し_一次照合済み_ユウ.json`（26,370 バイト・sha256 の先頭 16 桁 `b7256ed3b7956d83`＝便と一致）。リポに `reports/projects-plan-2026-12-03-T_ユウ.json` として写した |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 159 行（GO: ユウ 12/03 20:47・EDAさん 20:47「両方OK」） |
| 開始 | 2026-12-03 22:11 JST（158 行を DONE にした後）・HEAD `44cfa5f` |
| 道具 | `scripts/build-kamigumi-2026-12-03.ts`（新規・GET だけ: POST の slug の空き・事業者 kamigumi の `bessRelation` の old・本文の「蓄電所事業」の直後の `<p>` を照らして applier の形に書く）→ `scripts/apply-projects-2026-12-03.ts --plan=…`（157 行の applier・`runApplier`・既定 dry run・ep は計画の行ごと）。計画 `reports/projects-kamigumi-{posts,patch}-2026-12-03.json`、記録は各 `-dry-`／`-apply-`／`-rerun-` |
| 停止条件 | rm 系 0・push --force 0・.env 表示 0（読み込みのみ）・microCMS は POST 2・PATCH 1 と GET だけ（DELETE・PUT 0）・webhook は止めていない・158 行と同時に走らせていない（158 行の DONE の後に着手） |

## (1) 照合と書く前の確かめ

- **一次 5 本**（上組のニュース 2026-05-27・2024-06-27・2025-03-11・2026-02-27〔会社のサイトの HTML〕・パワーエックスの PR TIMES 000000243.000109041）を素の curl で取り直した（22:12:07〜22:12:18 JST・1.5 秒あけ・ブラウザのふりをする UA なし）。5 本とも HTTP 200 で、**バイト数は 5 本とも計画と同じ**・sha256 は上組の 4 本が計画と同じ（PR TIMES はページの動く部分で違う・`dateModified` 2026-05-12 17:10:35）。`<title>` の主見出しも 5 本とも計画の題名と同じ。
- **照合**（scratchpad の `kg1203\check_T.py`。本文の「」は入れ子を外側で 1 つに数え、**その行の `own_primary` の一次だけ**に照らした）:

| 行 | 照らした一次 | `ev` | 本文の「」 | 出典リンク（題名・URL） |
|---|---|---|---|---|
| P1 東京都海の森蓄電所 | 上組 2025-03-11 | 7/7 | 10/10 | 1/1 |
| P2 上組日吉原蓄電所（仮称） | 上組 2026-02-27・パワーエックス 243 | 11/11 | 15/15 | 2/2 |
| M1 301（`kamigumi-bess`） | 上組 2026-05-27・2024-06-27・パワーエックス 243 | 4/4 | — | — |
| K1 事業者 kamigumi | 上組 4 本 | 6/6 | 0（新しい段落に「」は無い） | — |

  - 合わないもの 0（M1 の 1 つ「５月27日」は一次の HTML の「５月<span>27</span>日」のタグの境目で、空白を除いて合った）。
  - 訂正履歴 3 件: basis の題名 9/9。「」のうち 5 つ（「上組系統用蓄電所」「蓄電所事業」「蓄電所事業との関係」「2026/2竣工」）は一次ではなくサイトの今の文を引いたもの（照らす対象ではない）。
- **書く前の確かめ**（GET だけ・22:13〜22:15）:
  - 301 元 `kamigumi-bess`（id `lfk17vmuidzi`）の値は計画の `from_now` と **11 欄とも同じ**（市場の欄 JEPX・需給調整市場を含む）。統合先 `kasai-megapower`（id `2plc5-traw4`）も `to_now` と 11 欄とも同じ。
  - POST の slug 2 つ（`kamigumi-uminomori-bess`・`kamigumi-hiyoshibaru-bess`）は 0 件。全 431 件を名前・所在地・出典でも見た: 「海の森」「日吉原」・東京都江東区・大分県大分市の案件・一次 3 本の URL のどれも既存に無い（バンプージャパンの既存の案件は宮崎・福島・岩手で別の設備）。
  - 事業者 `kamigumi`: `bessRelation` は計画の old と同じ。本文の見出しは「会社概要」「蓄電所事業」の 2 つで、「蓄電所事業」の直後の `<p>` のタグを除いた文字は、空白を除いて計画の `old_text` と同じ。keep 3（slug・name・description）も同じ。
  - dry run: POST 2・PATCH 1・中止 0・失敗 0・生の文字列の不一致 0。
- **#127**: 書込の前に、書込対象の 4 ページ（新規 2・`/operators/kamigumi`・`/projects`）と 301 の 2 ページは本番で開いていない。前の状態は GET と、判定の道具の写し（`pc1122e\dump_g_sim.ts`・22:15）で取った。県のページ 3 本と `/grid/kyu-836` は書込対象ではないので、push の前の確かめのために 22:16 に本番から取った（builtAt 22:04:47＝158 行のデプロイ）。

## (2) 書込とコードの差分

- **POST 2**（22:15:10〜 JST）: 2 件とも **全 13 field が送信値と一致**（#106）→ dry run の再実行: **skip 2**。
- **PATCH 1**（〜22:15:22）: 事業者 `kamigumi` の **2 欄が送信値と一致・他の欄の変化 0**（#106／#122）→ 再実行: **skip 1**。本文は GET でも確かめた: 新しい段落が生の文字列で入り・古い段落は残っていない・本文の長さの差 172 字＝段落の差 172 字（見出し「会社概要」`#hd8e3a95884`・「蓄電所事業」`#hab47816977` と「会社概要」の段落は変わっていない）。

| | 対象（id） | 値／旧 → 新 |
|---|---|---|
| P1 | `kamigumi-uminomori-bess`（`ev6pntgow`） | 東京都海の森蓄電所・**計画中**・1.999MW／8.226MWh・東京都 江東区・事業者 東京都海の森バッテリー事業合同会社・運転開始と市場は空・出典 上組 2025-03-11・本文 3 段落 |
| P2 | `kamigumi-hiyoshibaru-bess`（`nkeo-0250gl`） | 上組日吉原蓄電所（仮称）・**計画中**・20MW／80MWh・大分県 大分市・事業者 上組日吉原蓄電事業合同会社・運転開始 2029年3月・市場は空・出典 上組 2026-02-27・本文（パワーエックス 243 も出典） |
| K1 | 事業者 `kamigumi`（`kamigumi`） | `bessRelation`: 「…(13MW/54.84MWh、**2026/2竣工**)を開発。」→「…(13MW/54.84MWh、**2026/5竣工**)を開発。東京都江東区『東京都海の森蓄電所』(1,999kW/8,226kWh、バンプージャパンとの共同出資)と大分県大分市『上組日吉原蓄電所（仮称）』(20MW/80MWh)でも、合同会社を設立して建設を決定。」（67 → 168 字）／本文の「蓄電所事業」の段落（自家消費型太陽光・ピークカット・BCP・EV 充電器の記述）を、上組の発表にある 3 か所の記述に差し替え（337 → 509 字） |

- **コード** `src/lib/projects-301.ts`: `PROJECTS_301` に 35 番 `'/projects/kamigumi-bess' → '/projects/kasai-megapower'` と注記（計画の `code.comment` の 7 行）。`src/middleware.ts` の matcher に `/projects/:slug*` が入っていることを確かめた。統合先 `kasai-megapower` は変えていない（移す値は無い）。

## (3) 訂正履歴・台帳・build

- **訂正履歴** `src/data/corrections.json` に 3 件（619 → 622）: `20261203-04`（表示の停止・`/projects/kamigumi-bess`）・`20261203-05`（訂正・`/projects`・record なし＝11/24 の一覧の訂正と同じ形）・`20261203-06`（訂正・`/operators/kamigumi`）。before・after・basis は計画のとおり。internalRef はこの報告。
- **資料名の台帳** `src/data/source-documents.json` に **3 件**（600 → 603）: 上組 2025-03-11・2026-02-27・パワーエックス 243（上組 2026-05-27・2024-06-27 は 157 行で登録済み）。`title_verbatim` は 22:12 に取った `<title>` の逐語。配列の末尾に足しただけ。
- `npm run type-check` ok。`npm run build`（`BUILD EXIT 0`・〜22:22）の prebuild の verify は全部 ok（`verify:generated` 14/14・`verify:corrections` 622 件〔訂正 496・表示の停止 125〕・`verify:no-301-links:static` 軸0＝301 の宛先 projects 63 本 All checks passed・`verify:source-names` 台帳 603 件・台帳に無い資料名 0・`verify:projects-list` 軸 1・2）。`--html .next/server/app` で `verify:projects-labels`（HTML 367 件・状態のバッジ無し 0）・`verify:projects-list`（軸 3: 行 296・`data-list-total` 296・見出し **稼働中 161／建設中 52／計画中 76／その他 7**）・`verify:corrections` とも ok。`verify:operators` PASS・`verify:linkify` 15 ページとも clean。
- ビルドの `/projects`: **296 掲載件数・3,131.2 合計出力 MW（274 件分）・10,132.0 合計容量 MWh（259 件分）**＝見込みと同じ・`kamigumi-bess` の行 0。`projects-pref-count.json` 兵庫県 9・東京都 3・大分県 6。
- **push の前の確かめ（便 §0）**: ローカルのビルドの `/grid/prefecture/兵庫県`・`東京都`・`大分県` の title・meta description・h1 は、本番（22:16 に取得・builtAt 22:04:47）と **3 本とも 3 つとも同じ**（違うのは「この県の蓄電所案件」10 → 9・2 → 3・5 → 6 だけ）。`/grid/kyu-836` は事前に作られないページなので、ローカルのビルドを `next start`（`.claude/launch.json` の next-start）で起動して 1 本だけ取り、本番と title・description・h1 が同じことを確かめてから止めた → push した。
- **変電所のページ**: ビルドした `/grid` の HTML を 158 行のビルドと比べて、title・meta description・h1 の変化 0。本文が変わったのは **兵庫県・東京都・大分県の県のページ 3 本だけ**。本数は 1,142 → 1,143 だが、増えた 1 本は上の確かめで開いた `kyu-836` がそのときに作られたもの（データの変化ではない）。
- **事業者の判定の前後**（判定の道具の写し・書込の前 22:15 と後 22:2x）: 576 社のうち変わったのは 2 社＝見込みどおり。
  - 株式会社上組（`kamigumi`）: 保有 − `kamigumi-bess`（2 → 1 件＝加西だけ）・関与 ＋ 東京都海の森蓄電所（**出資**）。上組日吉原蓄電所（仮称）は上組には出ない。
  - 株式会社パワーエックス（`agg-01159056`）: 関与 ＋ 上組日吉原蓄電所（仮称）（**機器供給**）。

## (4) 本番の確認・(5) IndexNow・(6) 申告と気づき

（本番の確認の後に追記する）


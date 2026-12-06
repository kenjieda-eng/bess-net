# projects 便（2026-12-06）— auリニューアブルエナジーの西日本 6 地点の追加と、瀬戸の運転開始の予定（POST 6・PATCH 1）

microCMS `projects` の **POST 6・PATCH 1（2 op）**。DELETE・PUT・301・除外・訂正履歴 0。webhook は止めていない。

**先に申告（計画の見込みとの違い 1 点）**: 事業者の判定の前後で、計画の見込み（「ほかの事業者ページは変わらない」「TMEIC は本文の『株式会社TMEIC製』に結び付かない＝関与は増えない」）と違い、**東芝三菱電機産業システム株式会社（TMEIC）（`/operators/tmeic`）の「関与する案件」に新しい 6 行が「機器供給」で増えた**（関与 12 → 18 行）。本文の「蓄電設備は株式会社TMEIC製」と「TMEICが『蓄電設備の製作・供給』」が、サイトの関与の判定（`src/lib/project-involvement.ts` の「社名に直結した『製』」と「社名から 12 字以内の『供給』」＝機器供給）に掛かったため。一次（2025-11-19 の発表）は TMEIC の役割を「蓄電設備の製作・供給」とするので、**関与の中身は一次どおり**（誤りではない）と判断し、そのままにした（書込は判定の確認より前に済んでいた＝事業者の判定は書込の後に見た。(6)）。
- 表示への影響: 事業者ページの「関与する案件」は**上位 10 行だけ**出す（`scripts/precompute-operators-detail.ts` の `.slice(0, 10)`）。本番の `/operators/tmeic` は、前の 10 行（日本蓄電池の NC・pr-co161802 の 10 行）から、**新しい 6 行＋前の上の 4 行**に入れ替わった（日本蓄電池の 6 行〔`pr-co161802-yamaguchi`・`-fukushima`・`-kumamoto`・`-shimane`・`-miyagi`・`-gifu`〕が表示から外れた・データには残る）。title・description・h1 は前と同じ。
- auリニューアブルエナジーの「保有」に 6 行が増えたのは見込みどおり（事業者ページの title・description の「案件2件」は「案件8件」になった＝件数の動的な表示）。ほかの 574 社は変化 0。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\projects便_auリニューアブルエナジーの西日本6地点の追加と瀬戸の運転開始の予定_POST6・PATCH1_Claude_Code投入_2026-12-05起草_ユウ.md`（6,448 バイト・sha256 先頭 16 桁 `c56b8dc8eea20f13`＝`_QUEUE.md` と一致） |
| 計画 | 同フォルダの `projects-plan-2026-12-05_W_auの西日本6地点の追加と瀬戸の運転開始の予定_一次照合済み_ユウ.json`（23,531 バイト・sha256 先頭 16 桁 **`c4b5336801e6e009`**＝便と一致）→ 写し `reports/projects-plan-2026-12-05-W_ユウ.json`（同じ sha） |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 165 行（GO: ユウ 12/05 14:21・EDAさん 12/05 14:20「OK」） |
| 開始 | 2026-12-06 17:00:46 JST・HEAD `c214b19`（164 行の便の報告の後。164 行とは同時に走らせていない） |
| 道具 | `scripts/build-projects-2026-12-06.ts`（12/5 の `build-projects-2026-12-05.ts` の写し・計画と出力のファイル名だけ変えた・GET だけ）→ `scripts/apply-projects-2026-12-03.ts --plan=…`（`runApplier`・既定 dry run）。計画 `reports/projects-auwest-{posts,patch}-2026-12-06.json`、記録は各 `-dry-`／`-apply-`／`-rerun-` |
| 停止条件 | rm 系 0・push --force 0・.env の表示 0（読み込んで使っただけ）・microCMS は POST 6・PATCH 1 と GET だけ |

## (1) 照合（書く前）

- **一次 2 本**を素の curl で取り直した（17:01）: AUW `https://www.kddi-re.com/news/grid-battery-stations-west-japan-expansion/` **200・65,709 バイト・sha256 先頭 16 桁 `0891f44f1e874d4b`**／AUO `https://www.kddi-re.com/news/orem-battery-station-safety-management-notice/` **200・68,062 バイト・`71ce981dcb98ed51`**（2 本とも計画のバイト数と sha に一致＝ユウの照合の後に変わっていない）。
- `ev`・本文の「」（**各行の自分の一次だけ**）: X1〜X6 は各 ev 5/5・「」5/5（AUW にそのまま）・出典リンク 1/1（題名が一次の title と一致）。Y1 は ev 2/2・「」2/2（「本蓄電所の定格出力は 1.9MW、商業運転開始は 2026 年 10 月を予定しています」は一次の HTML で「2026 年」と「10 月」の間が改行＝空白を除いて一致）。
  - 照合の道具が出した「合わない」2 件はどちらも想定どおり: ① AUO の title は HTML の中で「O&M」と「で連携」の間に改行と字下げがある（空白を除けば計画の題名と一致）。② Y1 の出典リンクの文字は計画のとおり「auリニューアブルエナジー株式会社のお知らせ（2026年7月13日）」（題名の O&M・OREM の語で関与の判定が掛からないように＝便 §0）。
- **POST の 6 slug は未使用**（書込直前の GET で 0 件）・select（状態「計画中」・市場は空）は選択肢の中。既存 444 件のうち `PROJECTS_301` の 301 元 63 件を除いた 381 件と、**名前・出典の URL の重なり 0**。所在地は県までなので、同じ県で市町村が空の既存の行も見た: 宮崎県 `banpu-miyazaki-bess`（Banpu）・大分県 `tokyogas-tsunokobaru`（東京ガス）＝事業者が違う別の行。三重県の au の既存は `au-tsu`（津市・28MW＝本文のとおり別の計画）だけ。
- **PATCH Y1**（`au-jpn-seto-bess`・id `8ytaonzzuai`・updatedAt 2026-11-26T01:38:46.581Z）: cod の old「2026年下期」＝GET・本文の `old_text` は **ちょうど 1 回**・keep 8/8 一致（名前・状態 建設中・1.9 MW・8.2 MWh・愛知県 瀬戸市・事業者と EPC は空）。

## (2) 書いたもの

dry run（17:02・POST 6／PATCH 1・中止 0・送る値と計画の適用後の値の不一致 0）→ **本実行（17:03:16〜17:03:36）** → 再実行（dry run）**skip 7**（POST 6 は slug が既にある・PATCH 1 は expect_final と一致）。

| | slug（id） | 値 | GET 照合 |
|---|---|---|---|
| X1 | `au-re-west-mie-1-bess`（`e0r8yufyqpk5`） | 三重県の系統用蓄電所その1（auリニューアブルエナジー）・計画中・2 MW／8 MWh・三重県（市町村なし）・事業者 auリニューアブルエナジー株式会社・EPC JFEテクノス株式会社・運転開始と市場は空・出典 AUW | 全 13 field 一致 |
| X2 | `au-re-west-mie-2-bess`（`hhzm4ro2vk`） | 三重県の系統用蓄電所その2（同）・同上 | 全 13 field 一致 |
| X3 | `au-re-west-kyoto-bess`（`u8iox-p-b0l`） | 京都府の系統用蓄電所（同）・京都府・同上 | 全 13 field 一致 |
| X4 | `au-re-west-kagoshima-bess`（`rwfu3qpv75e`） | 鹿児島県の系統用蓄電所（同）・鹿児島県・同上 | 全 13 field 一致 |
| X5 | `au-re-west-miyazaki-bess`（`w0ds84bbx`） | 宮崎県の系統用蓄電所（同）・宮崎県・同上 | 全 13 field 一致 |
| X6 | `au-re-west-oita-bess`（`e4t0kpb5g`） | 大分県の系統用蓄電所（同）・大分県・同上 | 全 13 field 一致 |
| Y1 | `au-jpn-seto-bess`（`8ytaonzzuai`）PATCH | cod「2026年下期」→ **「2026年10月」**・本文 820 → 1,140 字（「…事業者の欄は空にした。」の後に、AUO の「」2 つと出典リンク・「当サイトの運転開始の予定は、このお知らせによる。」を足した＝計画の `new` のとおり・ほかの文とリンクは変えていない） | 送った 2 field 一致・他の欄の変化 0 |

- 本文は計画の `payload.body` のまま（POST）。id は POST の自動採番（slug と違う）＝projects の詳細は slug で引くので影響なし。
- **資料名の台帳** `src/data/source-documents.json` に **2 件**（613 → 615）: AUW・AUO（配列の末尾に足しただけ）。AUO の `title_verbatim` は HTML の改行と字下げを空白 1 つにした形で、注記にその旨と「出典リンクの文字は『auリニューアブルエナジー株式会社のお知らせ（2026年7月13日）』」を書いた。`verify:source-names` ok（台帳に無い資料名 0）。

## (3) 事業者の判定・build

- **事業者の判定の前後**（判定の道具の写し `scratchpad\pc1122e\dump_g_sim.ts`・書込の前 17:02 と後 17:04・576 社）: 変わったのは **2 社**。
  - `au-renewable-energy`（auリニューアブルエナジー株式会社）: 保有 2 → **8**（`au-tsu`・`oyama-au-bess` に X1〜X6）＝見込みどおり。関与・ニュースは変化なし。
  - `tmeic`（東芝三菱電機産業システム株式会社（TMEIC））: 関与する案件に X1〜X6 の **6 行が「機器供給」で増えた**（冒頭の申告）。保有は 0 のまま。
  - JFEテクノスは事業者ページが無い（見込みどおり）。瀬戸（Y1）の本文の追加で関与が変わった事業者は 0（OREM も変化なし）。
- `npm run type-check` ok。`npm run build`（〜17:10）**`BUILD EXIT 0`**・★WARN 0。prebuild の verify は全部 ok（`verify:generated` 14/14・`verify:asset-check` ok・`verify:corrections` 622 件・`verify:no-301-links:static` ok・`verify:source-names` 台帳 615 件・台帳に無い資料名 0・`verify:projects-list` 軸 1・2・`[substation-name-filter] ok 14`）。`--html .next/server/app` で `verify:projects-labels`（HTML 367 件・状態のバッジ無し 0）・`verify:projects-list`（軸 3: 行 313・`data-list-total` 313・見出し **稼働中 167／建設中 51／計画中 88／その他 7**）とも ok。`verify:operators` PASS・`verify:linkify` 15 ページとも clean。
- ビルドの `/projects`: **313 掲載件数・3,409.9 合計出力 MW（290 件分）・11,447.6 合計容量 MWh（276 件分）**＝見込み（3,409.9094 MW・11,447.6374 MWh）と同じ。`projects-pref-count.json` 三重県 12・京都府 5・鹿児島県 5・宮崎県 6・大分県 7・愛知県 8（見込みと同じ・0 → 1 の県なし）。
- **変電所のページ**: ビルドした `/grid` の HTML 1,142 本を 163 行のビルドと比べて、title・meta description・h1 の変化 **0**。本文の変化は 180 本＝県のページ 47 本（164 行の便の「変電所名で探す」）と、三重県の変電所の詳細 133 本（「この県の蓄電所案件」10 → 12）だけ。
- 関連ニュース（`build:related-news`）: 新しい 6 行に、それぞれ 1 本（auリニューアブルエナジーと日本エネルギー総合システムの建設着手のニュース＝同じ会社のニュース）が付いた。今の仕組みどおり（同じ会社の既存の行と同じ）。

## (4) 本番の確認

Vercel: `2363ee1` success **2026-12-06 17:21:44 JST**（push 17:14:45）。書込の webhook のビルドは `c214b19` に 7 本（17:03:28〜17:03:44）・公開 1 本（`CHRheA1…`・17:15:01）・ほか 6 本は取り消し（Canceled from the Vercel Dashboard＝失敗ではない）。`/build-info.json` の builtAt **17:17:39**（`2363ee1` のビルド）。デプロイを待つ間は本番を見に行かず、GitHub の commit の状態だけを 45 秒ごとに見た。

本番の「前」は、書込の後・webhook のビルドの公開の前（17:05:11〜17:05:54・builtAt 16:54:57＝書込の前のデータ）に素の URL で取った（県のページ 5・事業者ページ 2・`/projects`）。新しい 6 slug と瀬戸の詳細は書込の前後とも開いていない（#127）。

本番は success の後に素の URL を curl で 1 本ずつ・5〜6 秒あけて 1 回（17:22:35〜17:24:07）:

| ページ | HTTP・x-vercel-cache・age | 確かめたこと |
|---|---|---|
| `/build-info.json` | 200・HIT・0 | builtAt 2026-12-06T17:17:39+09:00 |
| `/projects` | 200・PRERENDER・0 | **313 掲載件数・3,409.9 合計出力 MW（290 件分）・11,447.6 合計容量 MWh（276 件分）**・見出し **稼働中（167件）・建設中（51件）・計画中（88件）・その他（7件）**・`data-list-total` 313＝見込みと同じ。title・description・h1 は前と同じ |
| `/projects/au-re-west-mie-1-bess`・`-mie-2-`・`-kyoto-`・`-kagoshima-`・`-miyazaki-`・`-oita-bess` | 6 本とも 200・PRERENDER・0 | title「（名前） \| 蓄電所ネット」・h1 ＝名前・計画中・事業者 auリニューアブルエナジー株式会社・EPC JFEテクノス株式会社・本文の「2027年3月までに全案件の完工を目指します」が script の外に・`index, follow` |
| `/projects/au-jpn-seto-bess` | 200・PRERENDER・0 | 「更新日 2026年12月6日」・表の**運転開始予定 2026年10月**・足した文（「商業運転開始は 2026 年 10 月を予定しています」・リンクの文字「auリニューアブルエナジー株式会社のお知らせ（2026年7月13日）」・「当サイトの運転開始の予定は、このお知らせによる。」）が script の外に。「2026年下期」は 1 回だけ＝2025-11-14 の発表の表を引いた前からの文（変えていない）。建設中・1.9 MW・8.2 MWh・愛知県 瀬戸市は前のまま |
| `/grid/prefecture/三重県`・`京都府`・`鹿児島県`・`宮崎県`・`大分県` | 5 本とも 200・PRERENDER・0 | 「この県の蓄電所案件」**三重 12・京都 5・鹿児島 5・宮崎 6・大分 7**（前は 10・4・4・5・6）。title・meta description・h1 は **17:05 の本番と 5 本とも同じ** |
| `/operators/au-renewable-energy` | 200・PRERENDER・0 | title・description の「案件2件」→「案件8件」（h1 は同じ）・新しい 6 行へのリンク 6 |
| `/operators/tmeic` | 200・PRERENDER・0 | title・description・h1 は前と同じ。「関与する案件」の 10 行が新しい 6 行＋前の上の 4 行に（冒頭の申告） |

## (5) IndexNow

`reports/projects-auwest-2026-12-06.indexnow-urls.txt` の 8 URL（7 ページ＋`/projects`）。dry run（8 件・本番の鍵のファイル 200 一致）→ `--apply`（17:25:01）→ **1〜8 件目 HTTP 200（受理）**。記録 `reports/projects-auwest-2026-12-06.indexnow.json`。

## (6) 申告・気づき

- **順番の申告**: 便 §2 の手順（照合 → dry run → 書込）のとおり書いたが、事業者の判定の「後」は書込の後に取ったため、TMEIC の関与の増加（冒頭）を書込の前には見つけられなかった。12/5 の便までは見込みどおりで差が出なかった。今後は、本文に「（社名）製」「（社名）が…供給」を含む POST では、書込の前に判定の関数を計画の本文に当てて見る。
- **TMEIC を外したい場合**（裁定があれば）: 本文の 2 か所（「役割は、…TMEICが『蓄電設備の製作・供給』とする」と「蓄電設備は株式会社TMEIC製。」）が判定に掛かる。外すには 6 行の本文の書き方を変える PATCH が要る（今回はしていない）。関与の中身は一次どおりなので、このままでもよいと考える。
- 関連ニュース: 新しい 6 行に、同じ会社のニュース 1 本（auリニューアブルエナジーと日本エネルギー総合システムの建設着手）が付く（(3)）。中身は中部の 3 か所の話で、西日本の 6 地点の話ではない。仕組みどおり。
- 停止条件の操作 0。microCMS は POST 6・PATCH 1 と GET だけ。一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\aw1206\`: `pri\`〔一次 2 本〕・`prod_before\`・`prod_after\`・`projects_all.json`・`fetch_all.ts`・`absence.py`・`add_ledger.py`・`prod_check.py`・`dump_before.json`／`dump_after.json`〔＋ログ〕・`grid_meta_now.json`・`build.log`・`typecheck.log`〔0 バイト・type-check の出力が無かったため〕）にだけ作った。消していない。
- **資料名の台帳**（便に書かれていない・受け入れ基準による）に 2 件を足した。
- 便の「変えないもの」（瀬戸の事業者の欄・OREM・小山・中部の 3 か所の値）は触っていない。
- 作業ツリーにもとからある変更（`src/data/substations/*.json`・`scripts/experimental/operators/alias-expansion-report.json`）は commit に入れていない。

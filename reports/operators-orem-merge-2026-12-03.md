# operators 便（2026-12-03 夜）— 事業者ページの重複をまとめる（オリックス・リニューアブルエナジー・マネジメント株式会社: orix-eco → renewable-energy-management へ 301・社名を正式名に）

microCMS `operators` の **PATCH 1 件（6 op＝計画の 5 op＋計画に無い 1 op）**＋ `src/lib/operators-301.ts` に 1 行＋ `src/data/corrections.json` に 1 件＋**計画に無いコードの直し 2 か所**（301 元をリンクの対象・用語集の関連事業者から外す・(2) に申告）。DELETE・PUT 0（`orix-eco` のレコードは消していない）。

**★計画に無い op を 1 つ足した（先に申告）**: `prefecture` 空 → **「東京都」**。計画の keep は `prefecture: 東京都`・`websiteUrl: https://www.orix.co.jp/orem/` を前提にしていたが、GET ではどちらの欄も**空**だった（本番の「公式サイト: …」「所在地: 東京都」は本文〔リッチエディタ〕の箇条から出ていた）。事業者のページの「本社所在地」は `prefecture` と `city` をつないで出す（`src/app/operators/[slug]/page.tsx` 200 行目）ので、計画どおり `city`「江東区」だけを入れると「本社所在地 江東区」（都道府県なし）になる。一次の所在地「〒135-0042 東京都江東区木場一丁目4番12号」に合わせて `prefecture` に「東京都」も入れた。`websiteUrl` は入れていない（計画に無く、本文の箇条に公式サイトがある）。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\operators便_事業者ページの重複をまとめる_オリックスREM_301とPATCH1・訂正履歴1件_Claude_Code投入_2026-12-03起草_ユウ.md`（5,099 バイト・sha256 の先頭 16 桁 `c07554b89c53ca34`＝`_QUEUE.md` と一致） |
| 計画 | 同フォルダの `operators-plan-2026-12-03_S_オリックスREMの重複をまとめる_一次照合済み_ユウ.json`（6,203 バイト・sha256 の先頭 16 桁 `d5abd44e7bda0fa0`＝便と一致）。リポに `reports/operators-plan-2026-12-03-S_ユウ.json` として写した |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 158 行（GO: ユウ 12/03 20:47・EDAさん 20:47「両方OK」） |
| 開始 | 2026-12-03 20:54 JST・HEAD `9210130` |
| 道具 | `scripts/build-operators-2026-12-03.ts --part=S`（GET だけ）→ `scripts/apply-operators-2026-12-03.ts`（`runApplier`・既定 dry run）。12/3 の projects の道具の写し（取り先を operators に・「GET の値」の欄は配列だけ本番の表示と照らす・計画に無い op を `EXTRA_OPS` で 1 つ足す）。計画 `reports/operators-orem-patch-2026-12-03.json`、記録は `-dry-`／`-apply-`／`-rerun-` |
| 停止条件 | rm 系 0・push --force 0・.env 表示 0（読み込みのみ）・microCMS は PATCH 1 と GET だけ（DELETE・PUT 0）・webhook は止めていない |

## (1) 照合と書く前の確かめ

- **一次 2 本**（会社概要 https://www.orix.co.jp/orem/company/outline.html ・オリックス環境のページ https://www.orix.co.jp/eco/ ）を素の curl で取り直した（20:55:31〜20:55:33 JST・ブラウザのふりをする UA なし）。2 本とも HTTP 200 で、**バイト数・sha256 とも計画と同じ**。`<title>` は「企業情報詳細 | 企業情報 | オリックス・リニューアブルエナジー・マネジメント株式会社」「オリックス環境株式会社」。
- **照合**: `ev` **7/7**（会社概要 6・オリックス環境 1。「事業内容 太陽光発電所・蓄電所のアセットマネジメント業務および運営・維持管理業務」は表のタグの境目のため空白を除いて合った）。訂正履歴の「」**4/4**（会社概要の社名に含まれる）。オリックス環境のページは「蓄電」0 回・「リニューアブル」0 回、会社概要は「2012」0 回・「港区」0 回＝便の §0 のとおり。
- **書く前の確かめ**（GET だけ・20:56）: `renewable-energy-management`（id `6sM0t8aeCnNJ`）の name は「リニューアブルエナジー・マネジメント株式会社」＝計画の old と同じ。nameEn・corporateType・city・foundedYear は空（計画の「GET の値」）。old **6/6**（計画に無い prefecture も空であること）。keep 5 のうち slug・category（O&M）・sourceUrl の 3 つは同じ、**prefecture・websiteUrl の 2 つは GET で空**（上の申告）。`orix-eco` の今の値（name 正式名・category 開発事業者・city 港区・foundedYear 2012・sourceUrl オリックス環境のページ）も GET で確かめた（書いていない）。operators の corporateType は文字の欄（配列ではない＝select でない）。
- `src/middleware.ts` の matcher に `/operators/:slug*` が入っていることを確かめた（8/23 の件）。
- **#127**: 書込の前に `/operators/renewable-energy-management`・`/operators/orix-eco` は本番で開いていない（前の状態は 157 行の本番の確認〔20:05〕の取得で取る）。

## (2) PATCH とコードの差分

- **PATCH 1**（20:56:56〜20:57:00 JST）: **送った 6 欄が送信値と一致・他の欄の変化 0**（#106／#122）→ dry run の再実行: **skip 1**（最終状態と一致）。直接の GET でも 6 欄を確かめた。

| 欄 | 旧 → 新 |
|---|---|
| name | リニューアブルエナジー・マネジメント株式会社 → **オリックス・リニューアブルエナジー・マネジメント株式会社** |
| nameEn | 空 → **ORIX Renewable Energy Management Corporation** |
| corporateType | 空 → **株式会社** |
| city | 空 → **江東区** |
| foundedYear | 空 → **2018** |
| prefecture（計画に無い） | 空 → **東京都** |

- **コード** `src/lib/operators-301.ts`: `OPERATORS_301` に `'/operators/orix-eco': '/operators/renewable-energy-management'` を 1 行と、経緯のコメント（計画の `code.comment`）。一覧・件数・集計・sitemap・detail-index からの除外は `operators-excluded.ts` が `OPERATORS_301_SOURCE_SLUGS` を自動で足す。
- **★計画に無いコードの直し 2 か所（申告）**: 1 回目のビルドで、米原湖東・紀の川のページの「関連事業者」に**同じ名前「オリックス・リニューアブルエナジー・マネジメント株式会社」のバッジが 2 つ**並び、片方が 301 元の `/operators/orix-eco` に向いていた（構造化データの mentions も同じ）。社名を正式名に直したので、2 つのレコードの名前が同じになったため。リンクの対象を作る所が、非表示の事業者は外していたが **301 元は外していなかった**（8/23 の `e-flow-unyo`・`noval-holdings` も同じ穴で、4 ページ・1 ページが 301 元に向いていた）。`operators-excluded.ts` の「301 元は突合でも除外する」に合わせて、2 か所を直した:
  - `src/lib/microcms.ts` の `getLinkableTargets`（本文の自動リンク・案件のページの関連事業者・mentions の元）: `isHiddenOperator` → `EXCLUDED_OPERATOR_SLUGS`（301 元＋非表示）で外す。
  - `scripts/precompute-glossary-detail.ts` の用語集の関連事業者: `isExcludedOperator` で外す（関連案件で 301 元を外しているのと同じ形）。
  - 影響（ビルドの HTML の script の外を、直す前と後の 2 回比べた）: 変わったのは **9 ページだけ**＝案件 3（`orix-maibara`・`kepco-orix-kinokawa`・`kepco-eflow-aso-chikugo`）・解説 1（`wakayama-bess-outlook`）・用語集 5（`orix-energy`・`demand`・`kansai-electric`・`kepco`・`catl-contemporary-amperex`）。301 元（3 社）へのリンクは **9 ページ → 0 ページ**。用語集の 5 ページの関連事業者は、301 元が外れて正のページ（`renewable-energy-management`・`agg-e-flow-3766` など）か次の候補が並ぶ。

## (3) 訂正履歴・台帳・build

- **訂正履歴** `src/data/corrections.json` に 1 件（618 → 619）: `20261203-03`・kind「訂正」・`/operators/renewable-energy-management`。before・after・basis は計画のとおり。internalRef はこの報告。
- **資料名の台帳** `src/data/source-documents.json` に **1 件**（599 → 600）: 「企業情報詳細（会社概要）」（訂正履歴の basis の名前）・`title_verbatim` は 20:55 に取った `<title>` の逐語。オリックス環境のページは、サイトの文に出典として書いていない（コードのコメントだけ）ので足していない。
- `npm run type-check` ok。`npm run build` は 3 回（1 回目〔直す前〕21:0x・2 回目〔getLinkableTargets〕21:25・3 回目〔用語集〕〜21:5x）、どれも `BUILD EXIT 0`・prebuild の verify は全部 ok（`verify:generated` 14/14・`verify:corrections` 619 件〔訂正 494〕・`verify:source-names` 台帳 600 件・台帳に無い資料名 0・`verify:no-301-links:static` All checks passed・`verify:projects-list` 軸 1・2）。3 回目の出力で `verify:corrections --html`・`verify:projects-list --html`（軸 3: 295 行・稼働中 161／建設中 52／計画中 75／その他 7＝変化なし）とも ok・`verify:operators` PASS・`verify:linkify` 15 ページとも clean。
- ビルドの出力: `/operators/orix-eco` の HTML は作られない・`operators-detail-index.json` 576 社（`orix-eco` なし）・sitemap に `/operators/orix-eco` 0・`/operators/renewable-energy-management` 1。`/operators` の title「蓄電所事業者ナビ（全国576社）」。残るページの title「オリックス・リニューアブルエナジー・マネジメント株式会社の蓄電所事業｜蓄電所事業者ナビ」・h1 同じ・表の行「法人形態 株式会社」「本社所在地 東京都 江東区」「設立 2018年設立」・関与（運用・最適化）に米原湖東・紀の川の 2 件。
- **変電所のページ**: ビルドした `/grid` の HTML 1,142 本を 157 行のビルドと比べて、title・meta description・h1・本文とも **変化 0**。
- **事業者の判定の前後**: 判定の元（`operators-detail-index.json`）で、`renewable-energy-management` の関与は前後とも米原湖東・紀の川の 2 件。`orix-eco` は索引から外れた。ほかの事業者の保有・関与は変わらない（301 元を外す直しは、リンクの対象と用語集の関連だけに効く）。

## (4) 本番の確認・(5) IndexNow・(6) 申告と気づき

（本番の確認の後に追記する）


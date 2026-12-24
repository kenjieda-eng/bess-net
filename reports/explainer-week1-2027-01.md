# 解説の便・1月1週 — 新しい記事 2 本・書き直し 9 本・文だけの直し 5 本

(0) 絶対パス・時刻・HEAD・sha256:
- 開始 2026-12-24 17:55:41 JST・`C:/Users/kenji/Documents/GitHub/bess-net`・HEAD＝origin/main `5bb22f1`（前の「低圧の保安の便」の報告の commit。code `323e4d1` は Vercel success 17:51:44・`_QUEUE.md` 217 行目は DONE にした後）・ほかの node のプロセス 0。
- `_QUEUE.md` 218 行目（GO・「EDAさんの OK の日 2026-12-24（17:15・監修シート確認済み）＝監修あり・checkedOn は 2026-12-24」）。
- sha256 先頭 16 桁（全部一致）: 便 `498048e6054f94c8`・差分 `02bbde1916bf96cb`・`新規_buying-operating-bess-checklist.json` `2a54edf83aafa113`・`新規_selling-bess-process.json` `4028bc8c9c90dc6b`・`直し_aggregator-business.json` `9a9309fc6380a02b`・`直し_ai-optimization-for-bess.json` `39ab6f85cd10900a`・`直し_battery-types-and-specs.json` `5c2015d6eaa2d4c4`・`直し_bess-ma-valuation.json` `1bc4ed85e233dee0`・`直し_c-rate-application-design.json` `b88eb7772b0ce9e8`・`直し_global-bess-fire-cases.json` `f5ba89d253446360`・`直し_grid-capacity-map-reading.json` `753ef3817633fcdc`・`直し_low-voltage-resources-and-vpp.json` `a82223c393c3071b`・`直し_tepco-pg-grid-info-suspension-2026.json` `4f92b4e3f43d151a`・`ops_文だけの直し_5本.json` `64acd08e78f8928c`。
- `git apply --check` ok → 当てた（8 ファイル・385 行足し・3 行消し）。監修の 12 本の checkedOn は差分のとおり `2026-12-24`（行の「OK の日」と同じ＝直していない）。
- 新しい 2 本の URL（`/explainer/buying-operating-bess-checklist`・`/explainer/selling-bess-process`）は POST の前に開いていない（#127）。

(1) 合格の線・形の検査・dry run・書き込み・再実行・verify・build・型:
- `check-explainer-quality.ts`: 11 本とも合格の線 ok（この道具の本文の字数: buying-operating-bess-checklist 2708・selling-bess-process 2577・aggregator-business 3105・ai-optimization-for-bess 2116・battery-types-and-specs 2570・bess-ma-valuation 2354・c-rate-application-design 1976・global-bess-fire-cases 2343・grid-capacity-map-reading 2716・low-voltage-resources-and-vpp 2890・tepco-pg-grid-info-suspension-2026 1905。便の表とは数え方が少し違う）。
- `--check-only`: post-explainer-json 2 本・patch-explainer-content 9 件・patch-explainer-ops 5 件 op 15、どれも形の検査 ok。
- dry run（17:56〜57）: POST 2 は「同じ slug は無い」・書き直し 9 は HOLD 0。**文だけの直し 5 のうち 3 本が HOLD**（`jera-cross-bess-hybrid`・`itochu-bess-self-developed`・`yonden-bess-entry`。今の revisedAt 2026-12-19T13:32:21.879Z／24.616Z／27.338Z・下書きの baseRevisedAt 2026-07-04T11:52:00.366Z／01.992Z／03.813Z）。
  - HOLD の原因: 2026-12-19 22:30〜22:33 の「カテゴリ振り分け便」（`5a79ce3`・`scripts/patch-explainer-category.ts`＝PATCH で送るのは category の欄だけ）が、この 3 本の category を「動向」にした時刻。下書きの baseRevisedAt は、ページに出る更新日（`17599ef`・12/20 で category だけの書き換えの前の日付を出すようにした）から採ったとみられる。本文・lead・sources はその後に変わっていない（便 §2 で from が 12/24 13:57〜58 の本番に 1 回ずつ在ることも確かめ済み）。
  - 3 本だけ書かずに進めると、訂正 20261224-53〜55（この 3 本の「登録」→「届出」）が、直っていない本文の下に「修正しました」と出る。そこで、HOLD でない 13 件を先に書いてから、EDAさんにチャットで伺った（「この 3 本を書く（base をいまの revisedAt に）」か「書かずに 53〜55 を外す」か）→ **EDAさんの答え（18:02 ごろ）: 「Write them (Recommended)」＝書く**。
  - 元の JSON は変えず、この 3 本だけの写し `ops_文だけの直し_3本_base1219.json`（baseRevisedAt をいまの revisedAt に置き換えただけ・ops は元と同一を確かめた）を作って、形の検査 ok → dry run HOLD 0・op 9 → `--apply`。
- 書き込み（順は便どおり (a)→(b)→(c)）:
  - (a) POST 2（17:58:22〜17:58:36）: `buying-operating-bess-checklist`（id `3-l9ehuuf`）・`selling-bess-process`（id `cb0bf6g33f3y`）。category 法務 を読み戻しで確認。
  - (b) PATCH 9（17:58:43〜17:59:23）: 9 件とも読み戻し一致。
  - (c) PATCH 2（17:59:33〜17:59:45）: multi-use-operation-strategy・low-voltage-balancing-market-launch 読み戻し一致（HOLD 3 は書かず）→ 伺いの後に PATCH 3（18:02:36〜18:02:51）: jera-cross-bess-hybrid・itochu-bess-self-developed・yonden-bess-entry 読み戻し一致。
  - 合計 16 件（POST 2・PATCH 14）。webhook は ON のまま（20 件まで）。
- もう一度 dry run: POST は skip 2（同じ slug が既にある）・書き直し skip 9・文の直し skip 2（元の JSON。残りの 3 本は元の base のままなので HOLD と出る＝再実行は何も書かない）・3 本の写しは skip 3。
- 本番に出る日は 12/24（corrections 14 件と N19 の date は `2026-12-24` のまま）。JSON 13 個（元の 12＋3 本の写し）を `scripts/explainers/week1-2027-01/` に写した。
- `verify-corrections --strict`: 記録 683 件 ok（訂正 557・表示の停止 125・表示の再開 1）。`test-explainer-supervision`: 68 件 ok・監修した記事 20 本。`verify:site-history -- --strict`: 項目 76 件 ok。`verify:next-step`: ok。
- `npm run build`（`.env.local` を読み込み・ダミーの GA の ID・ほかの node のプロセス 0）: 18:03:45〜18:09:32・BUILD EXIT 0・prebuild の verify は全部 ok（verify:corrections 683 件・verify:site-history 76 件）。★★★ WARN は `verify:eprx-monthly` の FY2026（前の 2 便と同じ・外のカタログ由来・この便と関係なし）。ほかに `[microcms] WARN getExplainerDisplayCount: ページングの欠落 2 件（totalCount 267・取得 265）` が 2 行＝POST した 2 本の分で、ローカルの `.next/cache/fetch-cache` の新旧が混ざった形（#116 と同じ根・本番は Vercel のビルド）。ローカルのトップの「解説記事 177本」（175＋2）は正しかった。
- `npm run type-check`: EXIT 0。

(2) 訂正として直した所と根拠（下書き: ユウ。`src/data/corrections.json` と同じ）

| id | ページ | 直す前 | 直した後 | 根拠 |
|---|---|---|---|---|
| 20261224-42 | `explainer/bess-ma-valuation` | 「MW単価3〜5億円、kWh単価100〜250万円」「EBITDAマルチプル：8〜12倍」「商業運転中案件（1MW/4MWh）：2〜4億円」「開発権（認定取得済み）：5,000万円〜2億円」と記載 | 裏づけとなる一次資料を確認できず、数字どうしの桁も合わないため、外しました。公表された取得の金額2件（約2MWで約6.84億円と約7億円）と、条件を示した計算の例に差し替えました | 中小企業庁「中小M&Aガイドライン（第3版）（2024年8月）」 https://www.meti.go.jp/press/2024/08/20240830002/20240830002-b.pdf<br>株式会社多摩川ホールディングス「当社子会社における固定資産（系統用蓄電所）の取得に関するお知らせ（2026年5月25日）」 https://www.tmex.co.jp/dcms_media/other/20260525J.pdf<br>株式会社ジェイホールディングス「連結子会社による固定資産の取得（系統用蓄電所）に関するお知らせ（2026年7月30日）」 https://jholdings.co.jp/jhwp/wp-content/uploads/2026/07/20260730-0019CTjMdHNwnk.pdf |
| 20261224-43 | `explainer/aggregator-business` | 「日本の電気事業法では「特定卸供給事業者」または「リソースアグリゲーター」と呼ばれます」と記載<br>国内の主なアグリゲーターとして、出典の無い会社の一覧を記載 | 電気事業法にあるのは「特定卸供給」の区分で、「リソースアグリゲーター」は業界のガイドラインの用語、に修正しました<br>一覧は外し、資源エネルギー庁の「特定卸供給事業者一覧」と、当サイトの一覧で確かめられるようにしました | e-Gov法令検索「電気事業法」 https://laws.e-gov.go.jp/law/339AC0000000170<br>一般社団法人 日本電機工業会「VPPにおける需要家エネルギーリソースの活用に関するガイドライン 第1版」 https://www.jema-net.or.jp/engineering/hems/evefa20000001h27-att/VPP_guideline.pdf<br>資源エネルギー庁「特定卸供給事業者一覧」 https://www.enecho.meti.go.jp/category/electricity_and_gas/electricity_measures/009/list/aguri-list.html |
| 20261224-44 | `explainer/ai-optimization-for-bess` | 「e-Flow(中部電力ミライズ系)」と記載<br>Tensor Energyについて「METIアグリ登録(2024/11)」と記載 | E-Flowは、関西電力の100%子会社、に修正しました<br>特定卸供給事業は登録ではなく届出の制度のため、この記述を外しました | E-Flow合同会社「日本におけるアグリゲーションビジネスの可能性（2026年7月2日）」 https://www.renewable-ei.org/pdfdownload/activities/01_ERA_GridScaleBatterySymposium_260702.pdf<br>E-Flow合同会社「系統用蓄電池事業の運用受託容量が1.5GWを突破（2026年11月6日）」 https://eflow.co.jp/news/?p=1602<br>e-Gov法令検索「電気事業法」 https://laws.e-gov.go.jp/law/339AC0000000170 |
| 20261224-45 | `explainer/low-voltage-resources-and-vpp` | 「特定卸供給事業者（アグリゲーター）登録：経産大臣への登録が必要」と記載 | 経済産業大臣への届出が必要（他の人から集める電力が1,000kWを超える見込みのとき）、に修正しました | e-Gov法令検索「電気事業法」 https://laws.e-gov.go.jp/law/339AC0000000170<br>e-Gov法令検索「電気事業法施行規則」 https://laws.e-gov.go.jp/law/407M50000400077 |
| 20261224-46 | `explainer/battery-types-and-specs` | 重さあたりの容量を、LFPは「90〜160Wh/kg程度」、NMCは「150〜250Wh/kg程度」と、出典なしで記載 | 国際エネルギー機関の報告書の値（最新のセルで、LFPは最大205Wh/kg、NMCは最大265Wh/kg）に差し替えました | 国際エネルギー機関（IEA）「Global EV Outlook 2026」 https://www.cleanenergyministerial.org/content/uploads/2026/05/globalevoutlook2026.pdf |
| 20261224-47 | `explainer/c-rate-application-design` | 「0.5C×4時間：1MW/4MWh」「1C×2時間：1MW/2MWh」「0.25C×8時間：1MW/8MWh」と記載<br>それぞれの初期投資の額を、出典なしで記載 | 1MW・4MWhは0.25C（4時間）、1MW・2MWhは0.5C（2時間）、1MW・8MWhは0.125C（8時間）です。計算の早見表に差し替えました<br>裏づけとなる一次資料を確認できなかったため、外しました | 科学技術振興機構 低炭素社会戦略センター「リチウムイオン電池の劣化挙動調査（2020年3月・2ページのCレートの定義）」 https://www.jst.go.jp/lcs/pdf/fy2019-sr-01.pdf |
| 20261224-48 | `explainer/grid-capacity-map-reading` | 東京電力パワーグリッドを「「当社における系統情報について」で詳細マップ公開」と記載 | 色分けの空き容量マップは再開しておらず、今は都県ごとの図と一覧表（PDFとCSV）で公表、に修正しました | 東京電力パワーグリッド株式会社「当社における系統情報について」 https://www.tepco.co.jp/pg/consignment/system/ |
| 20261224-49 | `explainer/tepco-pg-grid-info-suspension-2026` | 東京電力パワーグリッドの区域を「関東1都7県」と記載<br>「系統空き容量・予想潮流情報の公開を停止中」と記載（冒頭に再開の追記あり） | 関東の1都6県と山梨県、静岡県の富士川より東（福島・長野・新潟の各県は一部の設備）、に修正しました<br>2026年6月2日に再開した後の、今の見方を中心に書き直しました | 東京電力パワーグリッド株式会社「当社における系統情報について」 https://www.tepco.co.jp/pg/consignment/system/<br>東京電力パワーグリッド株式会社「系統情報更新のお知らせ」 https://www.tepco.co.jp/pg/consignment/system/information/index-j.html |
| 20261224-50 | `explainer/global-bess-fire-cases` | 「2022年4月の電気事業法改正で蓄電所が「事業用電気工作物」として明確化」と記載 | 電気事業法で、蓄電用の設備を使う事業が「発電事業」に入ったのは2023年4月1日の施行分のため、この文を外し、2025年11月20日に変わった事故の報告の決まりに差し替えました | e-Gov法令検索「電気事業法」 https://laws.e-gov.go.jp/law/339AC0000000170<br>e-Gov法令検索「電気関係報告規則」 https://laws.e-gov.go.jp/law/340M50000400054 |
| 20261224-51 | `explainer/multi-use-operation-strategy` | 「e-Flow(AI最適化、中部電力ミライズ系)」と記載 | E-Flowは関西電力の100%子会社、に修正しました | E-Flow合同会社「日本におけるアグリゲーションビジネスの可能性（2026年7月2日）」 https://www.renewable-ei.org/pdfdownload/activities/01_ERA_GridScaleBatterySymposium_260702.pdf |
| 20261224-52 | `explainer/low-voltage-balancing-market-launch` | 「METI特定卸供給事業者の登録は2026年3月時点で142社」と記載<br>低圧蓄電池の応動性能を「0.2秒以内のkW応答」と記載 | 登録ではなく届出のため、「届出は2026年3月時点で142社」に修正しました<br>需給調整市場で最も速い一次調整力の応動時間は10秒以内のため、この内容に修正しました | E-Flow合同会社「日本におけるアグリゲーションビジネスの可能性（2026年7月2日）」 https://www.renewable-ei.org/pdfdownload/activities/01_ERA_GridScaleBatterySymposium_260702.pdf<br>e-Gov法令検索「電気事業法」 https://laws.e-gov.go.jp/law/339AC0000000170<br>一般社団法人 電力需給調整力取引所「需給調整市場の商品要件と取引スケジュール（第６版）」 https://www.eprx.or.jp/outline/docs/shouhin_ver.6_20260313.pdf |
| 20261224-53 | `explainer/jera-cross-bess-hybrid` | 特定卸供給事業者として「登録」と記載 | 特定卸供給事業は登録ではなく、経済産業大臣への届出の制度のため、「届出」に修正しました | e-Gov法令検索「電気事業法」 https://laws.e-gov.go.jp/law/339AC0000000170<br>資源エネルギー庁「特定卸供給事業者一覧」 https://www.enecho.meti.go.jp/category/electricity_and_gas/electricity_measures/009/list/aguri-list.html |
| 20261224-54 | `explainer/itochu-bess-self-developed` | 特定卸供給事業者として「登録」と記載 | 特定卸供給事業は登録ではなく、経済産業大臣への届出の制度のため、「届出」に修正しました | e-Gov法令検索「電気事業法」 https://laws.e-gov.go.jp/law/339AC0000000170<br>資源エネルギー庁「特定卸供給事業者一覧」 https://www.enecho.meti.go.jp/category/electricity_and_gas/electricity_measures/009/list/aguri-list.html |
| 20261224-55 | `explainer/yonden-bess-entry` | 特定卸供給事業者として「登録」と記載 | 特定卸供給事業は登録ではなく、経済産業大臣への届出の制度のため、「届出」に修正しました | e-Gov法令検索「電気事業法」 https://laws.e-gov.go.jp/law/339AC0000000170<br>資源エネルギー庁「特定卸供給事業者一覧」 https://www.enecho.meti.go.jp/category/electricity_and_gas/electricity_measures/009/list/aguri-list.html |

(3) ローカルと本番の確かめ・IndexNow:
- ローカル（`next start`・18:10〜18:24）: 1 回目（18:10:41）は、新しい 2 本（`<h1>` が題名・監修の行 1・`data-next-step-box` が introduce／sell）・`/explainer` の一覧・`/start/buy`・`/start/sell`・`/tracker/deals` のリンク・`/milestones` の先頭・`/sitemap.xml`・`/corrections` 683 件・`/about/supervisor` 20 本は ok。PATCH した 14 本は全部旧い中身（旧い題名・旧い文）＝PATCH の直後のビルドが前の取得結果（`.next/cache/fetch-cache`）で描いた形（#116・12/24 の前の 3 便と同じ）。600 秒の後（18:19:40）に 1 回ずつ開いて作り直させ、2 回目（18:20:35〜）は全部便の確かめどおり（下の本番と同じ数）。
- ローカルの内部リンク: 新しい 2 本・`/explainer`・`/start/buy`・`/start/sell`・`/tracker/deals`・`/milestones`・`/about/supervisor` の `<main>` の中 211 本＋作り直した 14 本で新しく出た 108 本＝**319 本とも 200**。
- Vercel: `6e83572` の commit status は **18:33:03 success**。本番は短い間隔で見に行かず、success の後に素の URL で 1 回ずつ（5 秒おき・18:34:07〜18:36:28）:

| ページ | HTTP・x-vercel-cache・age | 結果 |
|---|---|---|
| `/explainer/buying-operating-bess-checklist` | 200・PRERENDER・0 | `<h1>` が題名・監修の行 1・`data-next-step-box`＝introduce |
| `/explainer/selling-bess-process` | 200・PRERENDER・0 | `<h1>` が題名・監修の行 1・`data-next-step-box`＝sell |
| 書き直し 9 本（aggregator-business・ai-optimization-for-bess・battery-types-and-specs・bess-ma-valuation・c-rate-application-design・global-bess-fire-cases・grid-capacity-map-reading・low-voltage-resources-and-vpp・tepco-pg-grid-info-suspension-2026） | 9 本とも 200・PRERENDER・0 | 9 本とも `<h1>` が新しい題名・監修の行 1・訂正履歴 1 |
| `/explainer/multi-use-operation-strategy` | 200・PRERENDER・0 | 「関西電力の100%子会社」本文 1・「中部電力ミライズ系」本文 0・訂正履歴 1 |
| `/explainer/low-voltage-balancing-market-launch` | 200・PRERENDER・0 | 「経済産業省に特定卸供給事業の届出をした会社は」1・「いちばん速い一次調整力で10秒以内」1・訂正履歴 1 |
| `/explainer/jera-cross-bess-hybrid`・`itochu-bess-self-developed`・`yonden-bess-entry` | 3 本とも 200・PRERENDER・0 | 「特定卸供給事業の届出」3（lead・本文・出典）・「特定卸供給事業者として登録」（四国電力は「特定卸供給事業者登録」）本文 0・訂正履歴 1 |
| `/explainer` | 200・HIT・12 | 新しい 2 本が一覧に 1 回ずつ |
| `/start/buy`・`/start/sell` | 200・PRERENDER・0 | 買う前の記事 1・売るときの記事 1 |
| `/tracker/deals` | 200・HIT・154 | bess-ma-valuation・buying-operating-bess-checklist・selling-bess-process 1 本ずつ |
| `/milestones` | 200・PRERENDER・0 | 先頭（年の見出しの次）が「蓄電所の売買の手引きになる解説を公開」 |
| `/sitemap.xml` | 200・PRERENDER・0 | 新しい 2 本 1 回ずつ |
| `/corrections` | 200・HIT・168 | いま 683 件（訂正 557 件・表示の停止 125 件・表示の再開 1 件）＝669 → 683 |
| `/about/supervisor` | 200・HIT・196 | 監修した解説記事 20 本 |

  数え方: `<script>` と `<!-- -->` を除き、タグを剥がした見える文字で数えた。「本文」は `id="correction-history"` より前。HIT の 4 ページも中身は新しい（deploy の後に描かれたもの）。
- IndexNow（18:36:33）: 23 URL（新しい 2 本・書き直し 9 本・文の直し 5 本・`/explainer`・`/start/buy`・`/start/sell`・`/tracker/deals`・`/milestones`・`/corrections`・`/about/supervisor`。`reports/explainer-week1-2027-01.indexnow-urls.txt`）を `--urls … --apply --log=reports/explainer-week1-2027-01.indexnow.json` で 1 回。本番の鍵のファイル HTTP 200・中身一致、`1〜23 件目: HTTP 200（受理）`。鍵は先頭 4 文字だけ（`605d…`）。

(4) 申告・気づき:
- **HOLD 3 本を、EDAさんに伺って書いた**（(1) のとおり）。便の決まり「HOLD が出た分は書かずに残す」から外れたので申告する。理由: (i) HOLD の原因は 12/19 の category だけの PATCH（`patch-explainer-category.ts` は category の欄だけを送る）で、本文・lead・sources は下書きの元のまま、(ii) 書かないと訂正 53〜55 が直っていない本文の下に出る。元の JSON は変えず、base だけを置き換えた 3 本の写しで書いた。
  - 同じ形（category の振り分けで revisedAt だけが新しい 44 本）は、ページに出る更新日（12/20 `17599ef`）を下書きの元にすると、これからも HOLD になる。下書きの baseRevisedAt は microCMS の `revisedAt`（API の値）から採るのがよい（ユウへ）。
- **出典の足しの見え方（3 本）**: jera-cross-bess-hybrid・itochu-bess-self-developed・yonden-bess-entry は、もとの出典の欄が HTML（`<p><a href="…">公式サイト</a></p>`）なので、足した 1 行「e-Gov 法令検索「電気事業法」（特定卸供給事業の届出） https://laws.e-gov.go.jp/law/339AC0000000170」は、段落の後ろの素の文字で出て、URL はリンクにならない（読める・中身は正しい）。ほかの 2 本（もとが素の文字）はリンクになる。直すなら、HTML の欄には `<p><a …>` で足す（道具の op を HTML の欄で分ける）か、表示側で HTML の欄の素の URL もリンクにする（ユウへ）。
- **ローカルの旧い中身（#116）**: PATCH した 14 本。作り直しの後は正しく、本番は Vercel のビルドで新しい中身。ビルドのログの `getExplainerDisplayCount: ページングの欠落 2 件`（totalCount 267・取得 265）も同じ根（ローカルの fetch-cache の新旧の混ざり）で、ローカルのトップの解説の本数 177 は正しかった。
- build の ★★★ WARN（`verify:eprx-monthly`・FY2026）は前の便と同じ外のカタログ由来で、この便と関係なし。
- 新しい 2 本の URL は POST の前に開いていない（#127）。本番の確かめは 1 ページ 1 回。
- 一時物: scratchpad（リポジトリの外）の `wk0101/` に、取得した HTML・dry run と書き込みのログ・確かめの道具・ビルドのログ・3 本の写しの元を残した（消していない）。リポジトリ内には一時物を作っていない。
- 便に無い変更は、上の 3 本の写しの JSON（`scripts/explainers/week1-2027-01/ops_文だけの直し_3本_base1219.json`）を足したことだけ。30 分後の確かめはユウ。

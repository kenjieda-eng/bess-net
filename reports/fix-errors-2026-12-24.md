# 間違いの直しの便 — 公開中の解説 19 本（2026-12-24）

(0) 絶対パス・時刻・HEAD・sha256

- 開始: 2026-12-24 12:53 JST（`_QUEUE.md` の 215 行目・GO。更新 12:52。GO はこの行と次の「よくある質問の直しの便」の 2 行・READY 0）
- リポジトリ: `C:\Users\kenji\Documents\GitHub\bess-net`（HEAD＝origin/main `53407f5`）
- 便: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\間違いの直しの便_解説19本_PATCH19_Claude_Code投入_2026-12-24起草_ユウ.md`（sha256 先頭 16 桁 `ecf816cdfbb54946`＝`_QUEUE.md` と一致）
- 差分: `間違いの直しの便_差分_2026-12-24_ユウ.patch`（`4288744693736d06`＝一致）。`git apply --check` ok → 当てた（5 ファイル・+612／−1）
- 原稿の JSON 8 つ（`間違いの直しの便_2026-12-24_原稿/`）: 便の表と全部一致
  - capacity-market-penalty-calc `b0ee95cf84468952`・ngk-nas-exit-ldes-impact `77121b89272bb7fc`・sumitomo-redox-flow-2025 `8725bb865dd064c8`・long-term-decarbonization-auction `ba340926ad7740cd`・ltdc-3rd-auction-ccs-ldes `4fe79812fce7365c`・capacity-market-advanced `c0144393e55e2e99`・grid-scale-bess `5dbb3a44ce9c4aef`・ops_文だけの直し_12本 `eb7a120df0fdea35`
- 監修シート: `監修シート_2026-12-24_解説7本と小さな直し_ユウ.html`（`19a5246c041b4835`・CC は読んでいない）
- 監修: `_QUEUE.md` の行に「EDAさんの OK の日 2026-12-24（12:51・監修シート確認済み）＝監修あり・checkedOn は 2026-12-24」→ 差分の `explainer-supervision.json` の 7 本（checkedOn 2026-12-24）はそのまま

(1) 合格の線・形の検査・dry run・PATCH の出力・verify・build・型

- `npx tsx scripts/test-patch-explainer-ops.ts` → `27 件 ok・0 件 NG`
- (a) `check-explainer-quality.ts <7 つ>` → 7 本とも `ok 合格の線`（penalty-calc 2557 字・h2 8／ngk 1816・h2 7／sumitomo 2523・h2 8／ltdc 2590・h2 7／ltdc-3rd 2136・h2 6／advanced 2538・h2 7／grid-scale-bess 2826・h2 8）。`patch-explainer-content.ts <7 つ> --check-only` → `ok 形の検査`
- (b) `patch-explainer-ops.ts <ops> --check-only` → `12 件・op 33`・`ok 形の検査`（op 33＝直す文 23＋出典の足し 10）
- dry run（12:53〜12:54・`.env.local` はシェルに読み込むだけ）: (a) 7 本とも差分あり・止めた 0／(b) 12 本とも「直す文」あり・HOLD 0
  - (b) の dry run で、リンクの増減は 2 本だけ: `bess-safety-and-fire` は `/incidents` が 1 本増える（to の文の中）。`balancing-market-fcr-detail` は `/glossary/power-conditioning-system` が 1 本減る（op6 の from「FCRはミリ秒単位の応答…PCSの応答時間（数十ms）で十分。」の中のリンク。to はリンクの無い文＝下書きどおり）
  - `kwh-vs-mwh` は見出し（h4）の文も 1 つ変わる（「誤解2:「100kWhの設備は、100MWhの設備の10分の1」」＝下書きの from が見出しの中）

PATCH（(a) 12:54:21〜12:54:52・(b) 12:54:59〜12:55:50）:

```
[patch-explainer-content] 7 件
  ok 形の検査
  ok PATCH capacity-market-penalty-calc: title 34→30 字・lead 101→140 字・body 956→2550 字・sources 124→748 字・relatedTerms 54→69 字（読み戻し一致）
  ok PATCH ngk-nas-exit-ldes-impact: title 37→31 字・lead 128→152 字・body 1066→1810 字・sources 14→373 字・relatedTerms 34→65 字（読み戻し一致）
  ok PATCH sumitomo-redox-flow-2025: title 37→30 字・lead 126→155 字・body 1038→2511 字・sources 15→1043 字・relatedTerms 25→71 字（読み戻し一致）
  ok PATCH long-term-decarbonization-auction: title 38→27 字・lead 130→147 字・body 2317→2582 字・sources 240→1076 字・relatedTerms 139→72 字（読み戻し一致）
  ok PATCH ltdc-3rd-auction-ccs-ldes: title 52→29 字・lead 116→155 字・body 1155→2122 字・sources 240→1230 字・relatedTerms 60→71 字（読み戻し一致）
  ok PATCH capacity-market-advanced: title 29→29 字・lead 93→146 字・body 1315→2529 字・sources 281→946 字・relatedTerms 84→96 字（読み戻し一致）
  ok PATCH grid-scale-bess: title 24→27 字・lead 153→154 字・body 2228→2808 字・sources 432→947 字・relatedTerms 149→108 字（読み戻し一致）
  計: 書いた 7・skip 0・止めた 0
```

```
[patch-explainer-ops] 12 件・op 33
  ok 形の検査
  capacity-market: 直す文 5
  bess-safety-and-fire: 直す文 4
  bess-supply-chain-responsibility: 直す文 2
  global-bess-fire-cases: 直す文 3
  imbalance-pricing-and-bess: 直す文 1
  kwh-vs-mwh: 直す文 3
  multi-use-operation-strategy: 直す文 2
  renewable-curtailment-and-bess: 直す文 2
  large-bess-ems-architecture: 直す文 2
  balancing-market-fcr-detail: 直す文 7
  bess-pf-merchant-vs-multiuse: 直す文 1
  subsidies-guide: 直す文 1
  ok PATCH capacity-market: body 1476→1516 字・sources 62→403 字（読み戻し一致）
  ok PATCH bess-safety-and-fire: body 1661→1750 字・sources 199→316 字（読み戻し一致）
  ok PATCH bess-supply-chain-responsibility: body 1129→1171 字・sources 179→266 字（読み戻し一致）
  ok PATCH global-bess-fire-cases: body 1196→1154 字・sources 521→638 字（読み戻し一致）
  ok PATCH imbalance-pricing-and-bess: body 730→734 字（読み戻し一致）
  ok PATCH kwh-vs-mwh: body 1324→1365 字・sources 165→244 字（読み戻し一致）
  ok PATCH multi-use-operation-strategy: body 995→1001 字・sources 274→385 字（読み戻し一致）
  ok PATCH renewable-curtailment-and-bess: body 1062→1129 字・sources 279→381 字（読み戻し一致）
  ok PATCH large-bess-ems-architecture: body 1041→1065 字・sources 116→162 字（読み戻し一致）
  ok PATCH balancing-market-fcr-detail: body 1401→1409 字・sources 126→237 字（読み戻し一致）
  ok PATCH bess-pf-merchant-vs-multiuse: body 1242→1268 字（読み戻し一致）
  ok PATCH subsidies-guide: body 1428→1453 字（読み戻し一致）
  計: 書いた 12・skip 0・止めた 0
  計: 書いた 12・skip 0・HOLD 0
```

再実行（12:55:59・dry run）: (a) `書いた 0・skip 7・止めた 0`（7 本とも「もう目標どおり」）／(b) `書いた 0・skip 12・HOLD 0`（12 本とも「もう直っている」）

- microCMS の書き込みは 19（PATCH だけ。DELETE・PUT・POST 0）。webhook は ON のまま（20 件まで）。
- 本番に出る日は 12/24 → corrections の 16 件の `date` は `2026-12-24` のまま（直していない）。supervision の `checkedOn` も `2026-12-24` のまま（`_QUEUE.md` の行の「EDAさんの OK の日 2026-12-24」と一致）。
- JSON 8 つを `scripts/explainers/fix-2026-12-24/` に写した（sha256 は原稿と同じ 8 つ）。
- `npx tsx scripts/verify-corrections.ts --strict` → `記録 644 件（訂正 518・表示の停止 125・表示の再開 1）`・`ok`（20261224-NN は 16 件・date は全部 2026-12-24）
- `npx tsx scripts/test-explainer-supervision.ts` → `ok 29 件通った（監修した記事 7 本）`
- build 前: ほかのプロジェクト（`C:\dev\ANAsyumiCursorNext`）の `tsc --noEmit` が 12:56:33 から走っていたので、終わる（12:57:19）のを待ってから build した。

(2) 直した所と根拠

| id | ページ | 直す前 | 直した後 | 根拠 |
|---|---|---|---|---|
| 20261224-01 | `explainer/capacity-market-penalty-calc` | ペナルティの計算を「未達時間×未達電力量×単価」、OCCTO公表の標準式を「未達kW × 容量料金単価 × ペナルティ率」と記載<br>「発動指令電源では応答時間（10秒・30秒・10分以内）の遵守が必須」と記載<br>「年間収益が想定の60〜80%まで圧縮」「年間収益の20〜40%減事例」「ペナルティバッファ（収益見込みの15〜20%）」と記載 | 容量確保契約約款の計算式（安定電源と発動指令電源で別）に差し替えました<br>発動指令は応動の3時間以上前に届き、1回3時間、1日1回・年12回まで、に修正しました<br>裏づけとなる一次資料を確認できなかったため、外しました | 電力広域的運営推進機関「容量市場 容量確保契約約款（対象実需給年度：2024-2029年度）」 https://www.occto.or.jp/assets/market-board/market/jitsujukyukanren/260730_kakuhokeiyaku_2024-2029.pdf<br>電力広域的運営推進機関「容量市場業務マニュアル 実需給期間中リクワイアメント対応（発動指令電源）編（対象実需給年度：2026年度）第2版」 https://www.occto.or.jp/assets/various/capacity-market/jitsujukyukanren/2026_jitsujukyu_kanren/260427_2026_gyoumumanual_rikuwaiamento_hatsudoushirei.pdf<br>電力広域的運営推進機関「かいせつ容量市場スペシャルサイト「落札後の対応」」 https://www.occto.or.jp/capacity-market/youryouteikyou/main/after/ |
| 20261224-02 | `explainer/ngk-nas-exit-ldes-impact` | NAS電池を「日本ガイシ（NGK）が世界で唯一量産する」とし、「長期脱炭素電源オークション（LTDC）対象電源として再注目される」「生産能力増強発表（2024年以降）」と記載 | 日本ガイシ（いまのNGK株式会社）は2025年10月31日にNAS電池の製造・販売の終了と新規受注の停止を決めており、最終の出荷は2027年1月ごろの予定です。この内容に書き直しました | 日本ガイシ株式会社「ＮＡＳ電池の製造及び販売活動終了に関するお知らせ（2025年10月31日）」 https://ssl4.eir-parts.net/doc/5333/tdnet/2705281/00.pdf<br>NGK株式会社「NAS電池（販売終了）」 https://www.ngk.co.jp/product/nas.html |
| 20261224-03 | `explainer/sumitomo-redox-flow-2025` | 競合する技術として「NAS電池: 日本ガイシが量産、6時間以上の長時間放電で経済優位」と記載 | NAS電池は2025年10月に製造と販売の終了が決まっているため、その内容に修正しました | 日本ガイシ株式会社「ＮＡＳ電池の製造及び販売活動終了に関するお知らせ（2025年10月31日）」 https://ssl4.eir-parts.net/doc/5333/tdnet/2705281/00.pdf |
| 20261224-04 | `explainer/long-term-decarbonization-auction` | 約定電源は「20年契約による容量拠出金（基本収入）に加え、容量市場・需給調整市場・卸電力市場への参加が可能で、複数収益源スタッキングにより事業性を最大化できる」と記載<br>応札年度2024年度の蓄電池・揚水について「募集上限75万kWに対し、応札容量約780万kW（5倍超の応札超過）から96.1万kWが約定」と記載 | ほかの市場で得た利益は約9割を還付する決まりで、収入を受け取る期間中はメインオークション・追加オークションに参加できない、に修正しました。落札した事業者が受け取るのは容量拠出金ではなく容量確保契約金額です<br>蓄電池の応札は695.6万kW、落札は27件・137.0万kW（落札率20%）、に修正しました（96.1万kWは、運転継続時間が3時間以上6時間未満の蓄電池・揚水の落札量です） | 電力広域的運営推進機関「長期脱炭素電源オークション募集要綱（応札年度：2026年度）（案）」 https://www.occto.or.jp/assets/iinkai/youryou_kentoukai/78/youryou_kentoukai_78_besshi04.pdf<br>電力広域的運営推進機関「容量市場 長期脱炭素電源オークション約定結果（応札年度：2024年度）」 https://www.occto.or.jp/news/market-board_market_oshirase_2025_20250428_youryouyakujokekka_kouhyou.html |
| 20261224-05 | `explainer/ltdc-3rd-auction-ccs-ldes` | 第2回（応札年度2024年度）を「27件・137万kWが落札、応札約780万kWに対し落札96.1万kW(落札率24%)」と記載 | 蓄電池の応札は695.6万kW、落札は27件・137.0万kW（落札率20%）、に修正しました（約780万kWは揚水を含む応札の量、96.1万kWは運転継続時間が3時間以上6時間未満の蓄電池・揚水の落札量です） | 電力広域的運営推進機関「容量市場 長期脱炭素電源オークション約定結果（応札年度：2024年度）」 https://www.occto.or.jp/news/market-board_market_oshirase_2025_20250428_youryouyakujokekka_kouhyou.html<br>電力広域的運営推進機関「容量市場 長期脱炭素電源オークション約定結果（応札年度：2025年度）」 https://www.occto.or.jp/assets/various/capacity-market/jitsujukyukanren/2025_boshuyoukou_long/260513_longauction_youryouyakujokekka_kouhyou_ousatsu2025.pdf |
| 20261224-06 | `explainer/capacity-market` | 発動指令電源を「需給逼迫時にOCCTOからの指令を受けて発電・放電する電源」と記載<br>「一般に4時間定格以上の蓄電池が発動指令電源として評価されやすく」と記載 | 指令を出すのはその地域の一般送配電事業者で、応動の3時間以上前に届く、に修正しました<br>期待容量1,000kW以上で、1日1回以上、連続3時間以上の運転を続けられる蓄電池は、安定電源としての参加が基本、に修正しました | 電力広域的運営推進機関「容量市場業務マニュアル 実需給期間中リクワイアメント対応（発動指令電源）編（対象実需給年度：2026年度）第2版」 https://www.occto.or.jp/assets/various/capacity-market/jitsujukyukanren/2026_jitsujukyu_kanren/260427_2026_gyoumumanual_rikuwaiamento_hatsudoushirei.pdf<br>電力広域的運営推進機関「かいせつ容量市場スペシャルサイト「参加要件について」」 https://www.occto.or.jp/capacity-market/youryouteikyou/main/requirement/ |
| 20261224-07 | `explainer/bess-safety-and-fire` | 蓄電池設備は消防法の「指定可燃物（電気を貯蔵する設備）」として規制される、と記載<br>「2023年の消防法施行令改正で、屋外設置の系統用蓄電池に対する基準が明文化されました」と記載<br>業界団体「日本蓄電池ESS協議会（仮称）」の取り組みを紹介 | 蓄電池容量が10kWhを超える設備などが、省令と市町村の火災予防条例で「蓄電池設備」として規制される、に修正しました<br>屋外に置く蓄電池設備は建築物から3m以上離すことが省令の基準（例外あり）、に修正しました<br>団体の実在を一次資料で確認できなかったため、外しました | e-Gov法令検索「対象火気設備等の位置、構造及び管理並びに対象火気器具等の取扱いに関する条例の制定に関する基準を定める省令」 https://laws.e-gov.go.jp/law/414M60000008024 |
| 20261224-08 | `explainer/bess-supply-chain-responsibility` | 広域認定制度の根拠を「電気事業法+資源有効利用促進法」とし、「Canadian Solar(e-STORAGE)等の海外メーカーは広域認定取得済み」と記載 | 根拠は廃棄物処理法（第9条の9・第15条の4の3）で、環境大臣が認定する、に修正しました。特定のメーカーの取得の記述は、一次資料で確認できなかったため外しました | e-Gov法令検索「廃棄物の処理及び清掃に関する法律」 https://laws.e-gov.go.jp/law/345AC0000000137 |
| 20261224-09 | `explainer/global-bess-fire-cases` | 「豪エネルギー規制委員会(AEMO)はBESS消防対応規程を強化、ガス検知・温度監視の常時運用を義務化」と記載<br>日本の消防法上「危険物施設」として位置付けられる、と記載 | 機関の名前が正しくなく、強化・義務化の内容も一次資料で確認できなかったため、この文を外しました<br>蓄電池容量が10kWhを超える設備などが「蓄電池設備」として省令と市町村の火災予防条例の対象になる、に修正しました | e-Gov法令検索「対象火気設備等の位置、構造及び管理並びに対象火気器具等の取扱いに関する条例の制定に関する基準を定める省令」 https://laws.e-gov.go.jp/law/414M60000008024 |
| 20261224-10 | `explainer/imbalance-pricing-and-bess` | 「夏季ピーク時の余剰太陽光(マイナス価格化)」を狙う運用が効果的、と記載 | 太陽光が余って電気が安くなる春や秋の昼に充電する、に修正しました。マイナス価格の記述は、日本のスポット市場の価格として確認できなかったため外しました | 一般社団法人 日本卸電力取引所「市場情報（スポット市場）」 https://www.jepx.jp/ |
| 20261224-11 | `explainer/kwh-vs-mwh` | 「100kWhの設備は100MWの設備の1/1000」を「これは正しい」と説明（容量のkWhと出力のMWを比べていた） | 100kWhは0.1MWhで、100MWhの設備の1,000分の1に当たる、に修正しました | e-Gov法令検索「計量単位令」 https://laws.e-gov.go.jp/law/404CO0000000357 |
| 20261224-12 | `explainer/multi-use-operation-strategy` | 需給調整市場の応札枠を「週・日単位」で確保、と記載 | 2026年3月14日から全商品が前日の取引・30分単位のため、「前日に入札・30分単位」に修正しました | 一般社団法人 電力需給調整力取引所「需給調整市場の商品要件と取引スケジュール（第６版）」 https://www.eprx.or.jp/outline/docs/shouhin_ver.6_20260313.pdf |
| 20261224-13 | `explainer/renewable-curtailment-and-bess` | 制御の順番を「電源の優先順位ルール」に従い「太陽光・風力の順」と記載 | 「優先給電ルール」の順番（火力の抑制・揚水や蓄電設備の活用・ほかのエリアへの送電・バイオマスの抑制のあとに、太陽光・風力）に修正しました | 電力広域的運営推進機関「送配電等業務指針」 https://www.occto.or.jp/assets/occto/article/index/shishin2612_2.pdf |
| 20261224-14 | `explainer/large-bess-ems-architecture` | JEPXへの応札を「前日17時に決定」と記載 | スポット市場の入札の締切は、受け渡しの前日の午前10時、に修正しました | 一般社団法人 日本卸電力取引所「取引規程（第16条 入札受付時間）」 https://www.jepx.jp/ |
| 20261224-15 | `explainer/balancing-market-fcr-detail` | 三次調整力①の応動時間を「45分」、二次調整力②を「周波数追従」と記載<br>一次調整力の要件を「5分間最大出力維持」「制御精度±2%以内」「1秒周期でのテレメータリング」「ミリ秒単位の応答が要求される」と記載 | 三次調整力①は15分以内、二次調整力②は5分以内、に修正しました<br>応動時間10秒以内・継続時間5分以上・最低入札量1MW・監視の間隔1〜数秒（一部はオフラインの監視も可）、に修正しました（制御精度の数字は、一次資料で確認できなかったため外しました） | 一般社団法人 電力需給調整力取引所「需給調整市場の商品要件と取引スケジュール（第６版）」 https://www.eprx.or.jp/outline/docs/shouhin_ver.6_20260313.pdf |
| 20261224-16 | `explainer/bess-pf-merchant-vs-multiuse` | 2023年8月の国内初の案件を「eRex 2MW/8MWh案件」と記載 | 出光興産・レノバ・長瀬産業の共同事業（兵庫県姫路市、出力15MW・容量48MWh）、に修正しました | 三井住友フィナンシャルグループ「再エネ導入の鍵、系統用蓄電池事業に国内初の融資（2024年11月8日）」 https://www.smfg.co.jp/sustainability/social_value/interview/0021.html |

書き直し 7 本のうち `capacity-market-advanced`（発動指令電源）と `grid-scale-bess`（BESSとは）は、間違いではなく中身の足しと書き直しのため、訂正履歴には入れていない。

(3) ローカルと本番の確かめ・IndexNow

- build: 12:57:22〜13:02:37・`BUILD EXIT 0`（`.env.local` をシェルに読み込み・`NEXT_PUBLIC_GA_ID=G-TEST000000`）。prebuild 全部 ok（`verify:corrections` 記録 644 件・`verify:site-history` 項目 75 件・`verify:explainer-supervision` 29 件・監修 7 本）。`✓ Generating static pages (5714/5714)`。★WARN 0
- `npm run type-check` → `TC EXIT 0`・`error TS` 0 件
- ローカル（`next start`・<script> と `<!-- -->` を除いた HTML。文字の数は、タグを外した見える文で数えた）
  - ★1 回目（13:04〜13:05）は、19 本とも**旧い題名・旧い本文**だった（監修の行・/corrections の 644 件・/about/supervisor の 7 本はリポの JSON 由来なので新しい）。ビルドの HTML（`.next/server/app/explainer/capacity-market-penalty-calc.html`）の `<h1>` も旧いまま。一方 `.next/cache/fetch-cache` の同じ記事の取得結果（13:01 に書かれた）は新しい題名・revisedAt `2026-12-24T03:54:24.185Z`。＝ビルドが、期限切れの旧い取得結果（前回のビルドのもの）をそのまま使って描き、裏で取り直した（落とし穴 #116 の形。ページの revalidate は 600 秒）。
  - そこで、ビルドの 600 秒後（13:12:11）に 19 本と `/about/supervisor` を 1 回ずつ開いて作り直させ（ローカルだけ・microCMS への取得は 1 本 1 回まで）、15 秒後に全部を取り直した。結果（13:12:50〜13:14:37）:

```
capacity-market-penalty-calc: 200 cache=- age=- date=Thu, 24 Dec 2026 04:12:50 GMT h1=新しい題名 監修の行=1 訂正履歴=1 「10秒・30秒・10分」=1
ngk-nas-exit-ldes-impact: 200 cache=- age=- date=Thu, 24 Dec 2026 04:12:55 GMT h1=新しい題名 監修の行=1 訂正履歴=1 「2025年10月31日」=3（本文） 「世界で唯一量産」全体=1・訂正履歴より前=0
sumitomo-redox-flow-2025: 200 cache=- age=- date=Thu, 24 Dec 2026 04:13:01 GMT h1=新しい題名 監修の行=1 訂正履歴=1
long-term-decarbonization-auction: 200 cache=- age=- date=Thu, 24 Dec 2026 04:13:06 GMT h1=新しい題名 監修の行=1 訂正履歴=1
ltdc-3rd-auction-ccs-ldes: 200 cache=- age=- date=Thu, 24 Dec 2026 04:13:11 GMT h1=新しい題名 監修の行=1 訂正履歴=1 表の行数（tbody）=[6, 20, 6]
capacity-market-advanced: 200 cache=- age=- date=Thu, 24 Dec 2026 04:13:17 GMT h1=新しい題名 監修の行=1 訂正履歴=1
grid-scale-bess: 200 cache=- age=- date=Thu, 24 Dec 2026 04:13:22 GMT h1=新しい題名 監修の行=1 訂正履歴=1
capacity-market: 200 cache=- age=- date=Thu, 24 Dec 2026 04:13:28 GMT 監修の行=0 訂正履歴=1
bess-safety-and-fire: 200 cache=- age=- date=Thu, 24 Dec 2026 04:13:33 GMT 監修の行=0 訂正履歴=1
bess-supply-chain-responsibility: 200 cache=- age=- date=Thu, 24 Dec 2026 04:13:38 GMT 監修の行=0 訂正履歴=1
global-bess-fire-cases: 200 cache=- age=- date=Thu, 24 Dec 2026 04:13:44 GMT 監修の行=0 訂正履歴=1
imbalance-pricing-and-bess: 200 cache=- age=- date=Thu, 24 Dec 2026 04:13:49 GMT 監修の行=0 訂正履歴=1
kwh-vs-mwh: 200 cache=- age=- date=Thu, 24 Dec 2026 04:13:54 GMT 監修の行=0 訂正履歴=1
multi-use-operation-strategy: 200 cache=- age=- date=Thu, 24 Dec 2026 04:13:59 GMT 監修の行=0 訂正履歴=1
renewable-curtailment-and-bess: 200 cache=- age=- date=Thu, 24 Dec 2026 04:14:05 GMT 監修の行=0 訂正履歴=1
large-bess-ems-architecture: 200 cache=- age=- date=Thu, 24 Dec 2026 04:14:10 GMT 監修の行=0 訂正履歴=1
balancing-market-fcr-detail: 200 cache=- age=- date=Thu, 24 Dec 2026 04:14:15 GMT 監修の行=0 訂正履歴=1 「三次調整力①（15分以内）」=1
bess-pf-merchant-vs-multiuse: 200 cache=- age=- date=Thu, 24 Dec 2026 04:14:21 GMT 監修の行=0 訂正履歴=1
subsidies-guide: 200 cache=- age=- date=Thu, 24 Dec 2026 04:14:26 GMT 監修の行=0 訂正履歴=1
/about/supervisor: 200 cache=- age=- date=Thu, 24 Dec 2026 04:14:32 GMT 監修した解説記事 li=7 hrefs=['/explainer/capacity-market-advanced', '/explainer/capacity-market-penalty-calc', '/explainer/grid-scale-bess', '/explainer/long-term-decarbonization-auction', '/explainer/ltdc-3rd-auction-ccs-ldes', '/explainer/ngk-nas-exit-ldes-impact', '/explainer/sumitomo-redox-flow-2025']
    発動指令電源とは？容量市場のリクワイアメントとベースライン（2026年12月24日 確認）
    容量市場のリクワイアメントとは？ペナルティの計算と蓄電池の例（2026年12月24日 確認）
    BESSとは？系統用蓄電池の仕組み・収益源・参入の手順（2026年12月24日 確認）
    長期脱炭素電源オークションとは？蓄電池の条件と落札結果（2026年12月24日 確認）
    長期脱炭素電源オークション第3回の結果：蓄電池の落札19件（2026年12月24日 確認）
    NAS電池とは？NGK（日本ガイシ）の製造終了と代わりの蓄電池（2026年12月24日 確認）
    レドックスフロー電池とは？住友電工の実績と国内の系統用の案件（2026年12月24日 確認）
/corrections: 200 cache=- age=- date=Thu, 24 Dec 2026 04:14:37 GMT いま 644 件（訂正 518 件・表示の停止 125 件・表示の再開 1 件） 20261224-=16
```

  - 読み方:
    - `capacity-market-penalty-calc` の「10秒・30秒・10分」1 は、記事末の訂正履歴の「直す前」の文（「発動指令電源では応答時間（10秒・30秒・10分以内）の遵守が必須」と記載）。本文（訂正履歴より前）は 0。
    - `ngk-nas-exit-ldes-impact` の「世界で唯一量産」は本文 0・訂正履歴の「直す前」に 1。「2025年10月31日」は本文に 3。
    - `ltdc-3rd-auction-ccs-ldes` の 2 つ目の表は tbody 20 行＝1 行目が見出し（事業者／案件名／電池の種類／落札容量）・落札の行 19。
    - 訂正履歴が 1 の `capacity-market-advanced`・`grid-scale-bess`・`subsidies-guide` は、前からの記録（20260930・20261022）だけ。今回の 20261224 は無い（差分のとおり）。
    - `/corrections` は 644 件（本番の 12:58 の値は 628 件＝16 件増）。
  - 19 本の本文（題名〜訂正履歴の前）にある内部リンク 222 種は、ローカルで全部 200。
  - ローカルのサーバーは確かめの後に止めた。
- commit `7e7ad13`（13 ファイル）→ push 13:15:54 → Vercel `success`（GitHub の commit の状態: pending 13:15:54 → success 13:25:53）。本番は短い間隔で見に行っていない（1 分おきに commit の状態だけを見た）。
  - webhook のビルド（PATCH 19 本ぶん）: 13:02:22 success 1・13:09:37 success 1（最後の PATCH のぶん）・ほか 16 本は「Canceled from the Vercel Dashboard」（途中のものが取り消される・いつもの形）。
- 本番（素の URL・1 回ずつ 5 秒おき・13:26:12〜13:28:08）:

```
capacity-market-penalty-calc: 200 cache=PRERENDER age=0 date=Thu, 24 Dec 2026 04:26:12 GMT h1=新しい題名 監修の行=1 訂正履歴=1 「10秒・30秒・10分」=1
ngk-nas-exit-ldes-impact: 200 cache=PRERENDER age=0 date=Thu, 24 Dec 2026 04:26:18 GMT h1=新しい題名 監修の行=1 訂正履歴=1 「2025年10月31日」=3（本文） 「世界で唯一量産」全体=1・訂正履歴より前=0
sumitomo-redox-flow-2025: 200 cache=PRERENDER age=0 date=Thu, 24 Dec 2026 04:26:24 GMT h1=新しい題名 監修の行=1 訂正履歴=1
long-term-decarbonization-auction: 200 cache=PRERENDER age=0 date=Thu, 24 Dec 2026 04:26:30 GMT h1=新しい題名 監修の行=1 訂正履歴=1
ltdc-3rd-auction-ccs-ldes: 200 cache=PRERENDER age=0 date=Thu, 24 Dec 2026 04:26:36 GMT h1=新しい題名 監修の行=1 訂正履歴=1 表の行数（tbody）=[6, 20, 6]
capacity-market-advanced: 200 cache=PRERENDER age=0 date=Thu, 24 Dec 2026 04:26:41 GMT h1=新しい題名 監修の行=1 訂正履歴=1
grid-scale-bess: 200 cache=PRERENDER age=0 date=Thu, 24 Dec 2026 04:26:47 GMT h1=新しい題名 監修の行=1 訂正履歴=1
capacity-market: 200 cache=HIT age=27 date=Thu, 24 Dec 2026 04:26:25 GMT 監修の行=0 訂正履歴=1
bess-safety-and-fire: 200 cache=PRERENDER age=0 date=Thu, 24 Dec 2026 04:26:59 GMT 監修の行=0 訂正履歴=1
bess-supply-chain-responsibility: 200 cache=PRERENDER age=0 date=Thu, 24 Dec 2026 04:27:04 GMT 監修の行=0 訂正履歴=1
global-bess-fire-cases: 200 cache=PRERENDER age=0 date=Thu, 24 Dec 2026 04:27:10 GMT 監修の行=0 訂正履歴=1
imbalance-pricing-and-bess: 200 cache=PRERENDER age=0 date=Thu, 24 Dec 2026 04:27:16 GMT 監修の行=0 訂正履歴=1
kwh-vs-mwh: 200 cache=PRERENDER age=0 date=Thu, 24 Dec 2026 04:27:22 GMT 監修の行=0 訂正履歴=1
multi-use-operation-strategy: 200 cache=PRERENDER age=0 date=Thu, 24 Dec 2026 04:27:27 GMT 監修の行=0 訂正履歴=1
renewable-curtailment-and-bess: 200 cache=PRERENDER age=0 date=Thu, 24 Dec 2026 04:27:33 GMT 監修の行=0 訂正履歴=1
large-bess-ems-architecture: 200 cache=PRERENDER age=0 date=Thu, 24 Dec 2026 04:27:39 GMT 監修の行=0 訂正履歴=1
balancing-market-fcr-detail: 200 cache=PRERENDER age=0 date=Thu, 24 Dec 2026 04:27:45 GMT 監修の行=0 訂正履歴=1 「三次調整力①（15分以内）」=1
bess-pf-merchant-vs-multiuse: 200 cache=PRERENDER age=0 date=Thu, 24 Dec 2026 04:27:51 GMT 監修の行=0 訂正履歴=1
subsidies-guide: 200 cache=PRERENDER age=0 date=Thu, 24 Dec 2026 04:27:56 GMT 監修の行=0 訂正履歴=1
/about/supervisor: 200 cache=PRERENDER age=0 date=Thu, 24 Dec 2026 04:28:03 GMT 監修した解説記事 li=7 hrefs=['/explainer/capacity-market-advanced', '/explainer/capacity-market-penalty-calc', '/explainer/grid-scale-bess', '/explainer/long-term-decarbonization-auction', '/explainer/ltdc-3rd-auction-ccs-ldes', '/explainer/ngk-nas-exit-ldes-impact', '/explainer/sumitomo-redox-flow-2025']
    発動指令電源とは？容量市場のリクワイアメントとベースライン（2026年12月24日 確認）
    容量市場のリクワイアメントとは？ペナルティの計算と蓄電池の例（2026年12月24日 確認）
    BESSとは？系統用蓄電池の仕組み・収益源・参入の手順（2026年12月24日 確認）
    長期脱炭素電源オークションとは？蓄電池の条件と落札結果（2026年12月24日 確認）
    長期脱炭素電源オークション第3回の結果：蓄電池の落札19件（2026年12月24日 確認）
    NAS電池とは？NGK（日本ガイシ）の製造終了と代わりの蓄電池（2026年12月24日 確認）
    レドックスフロー電池とは？住友電工の実績と国内の系統用の案件（2026年12月24日 確認）
/corrections: 200 cache=PRERENDER age=0 date=Thu, 24 Dec 2026 04:28:08 GMT いま 644 件（訂正 518 件・表示の停止 125 件・表示の再開 1 件） 20261224-=16
```

  - 便の 10 の確かめはローカルと同じ: `capacity-market-penalty-calc` 新しい題名・監修の行 1・訂正履歴 1・「10秒・30秒・10分」は本文 0（1 は訂正履歴の「直す前」）／`ngk-nas-exit-ldes-impact` 新しい題名・「2025年10月31日」本文に 3・「世界で唯一量産」本文 0（訂正履歴の「直す前」に 1）／`ltdc-3rd-auction-ccs-ldes` 一覧の表は見出し 1＋落札 19 行／`balancing-market-fcr-detail`「三次調整力①（15分以内）」1／`/about/supervisor` 監修した解説 7 本（新しい題名・2026年12月24日 確認）／`/corrections` 644 件（628 → 644・16 件増）。
  - x-vercel-cache は 20 本が `PRERENDER`（age 0）、`capacity-market` だけ `HIT`（age 27＝新しい deploy の後に誰かが開いたもの・中身は新しい）。旧い中身は 0 本（ローカルで起きた #116 の形は、本番では出なかった）。
  - 足しの確かめ（本番の HTML・タグを外して NFKC・空白を除いて比べた）: (b) の文の op 23 は全部「to が本文に在り・from が本文に無い」。出典の足し 10 のうち 8 は URL がそのまま出典欄に在る。(a) の 7 本は、JSON の見出し（h2〜h4）・段落・リードが全部本文に在る。

```
capacity-market TF TF TF S S
bess-safety-and-fire TF TF TF S
bess-supply-chain-responsibility TF S
global-bess-fire-cases TF TF S
imbalance-pricing-and-bess TF
kwh-vs-mwh TF TF S
multi-use-operation-strategy TF s!
renewable-curtailment-and-bess TF S
large-bess-ems-architecture TF S
balancing-market-fcr-detail TF TF TF TF TF TF s!
bess-pf-merchant-vs-multiuse TF
subsidies-guide TF
ops NG 0
capacity-market-advanced h 10 missing 0 p 11 missing 0 lead True
capacity-market-penalty-calc h 11 missing 0 p 12 missing 0 lead True
grid-scale-bess h 12 missing 0 p 10 missing 0 lead True
long-term-decarbonization-auction h 12 missing 0 p 12 missing 0 lead True
ltdc-3rd-auction-ccs-ldes h 9 missing 0 p 7 missing 0 lead True
ngk-nas-exit-ldes-impact h 10 missing 0 p 11 missing 0 lead True
sumitomo-redox-flow-2025 h 12 missing 0 p 9 missing 0 lead True
```

  - （`s!` の 2 つ＝`multi-use-operation-strategy`・`balancing-market-fcr-detail` の EPRX の出典の足しは、(4) の 2 を参照。microCMS には PDF の URL のまま入っている）
- IndexNow（13:28:54）: 直した 19 本と `/corrections`・`/about/supervisor` の 21 URL（`reports/fix-errors-2026-12-24.indexnow-urls.txt`）を `--urls … --apply --log=reports/fix-errors-2026-12-24.indexnow.json` で 1 回。本番の鍵のファイル HTTP 200・中身一致、`1〜21 件目: HTTP 200（受理）`。鍵は先頭 4 文字だけ（`605d…`）。

(4) 申告・気づき・HOLD

- HOLD は 0 本（19 本とも書いた）。microCMS の書き込みは PATCH 19 だけ（DELETE・PUT・POST 0）。差分に無い変更はしていない。
1. **ローカルのビルドが旧い本文で描いた（#116）**: PATCH（12:54〜12:55）の 2 分後に始めたビルド（12:57）で、19 本の HTML が旧い題名・旧い本文のまま出た。`.next/cache/fetch-cache` の取得結果（前回のビルドのもの・revalidate 600 秒は過ぎていた）をそのまま使って描き、裏で取り直した形（取り直した結果は 13:01 に新しい値で書かれていた）。ローカルでは、ページの 600 秒の後に 1 回ずつ開いて作り直させてから確かめた。本番（Vercel のビルド）は 19 本とも新しい中身で、この形は出なかった。PATCH の直後にローカルでビルドして確かめる便（解説の直しの便）は、同じことが起きうる（ローカルの確かめで旧い中身が出たら、まず fetch-cache を疑う）。
2. **EPRX の出典の足しは、出典欄ではトップへのリンクになる**: `multi-use-operation-strategy`・`balancing-market-fcr-detail` に足した「需給調整市場の商品要件と取引スケジュール（第６版）」の行は、microCMS には PDF の URL（`https://www.eprx.or.jp/outline/docs/shouhin_ver.6_20260313.pdf`）のまま入っている。出典欄を描く `src/lib/source-links.ts` が `normalizeSourceLinkHref`（`src/lib/eic-license.ts`）を通すので、EPRX と JEPX の URL はトップ（`https://www.eprx.or.jp/`）として出る（前からの決まり・表示も href もトップ）。一方、記事末の訂正履歴の「一次」は PDF の URL のまま出ている。直すかどうかはユウの判断に任せる（触っていない）。
3. **`balancing-market-fcr-detail` の op6 で、本文の `/glossary/power-conditioning-system`（PCS）へのリンクが 1 本減った**: from の文（「…<a href="/glossary/power-conditioning-system">PCS</a>の応答時間（数十ms）で十分。」）の中のリンクで、to はリンクの無い文（下書きどおり）。`bess-safety-and-fire` は to の文の中に `/incidents` が 1 本増えた。
4. **build の前に、ほかのプロジェクトの処理を待った**: 12:56:33 から `C:\dev\ANAsyumiCursorNext` の `tsc --noEmit` が走っていたので、終わる（12:57:19）のを待ってから build を始めた（そのプロセスには触っていない）。
5. 一時物は scratchpad（リポジトリの外）の `fe1224` に置いたまま（dry run と PATCH の出力・build のログ・ローカルと本番の HTML・数える Python）。消していない。rm・Remove-Item は使っていない。
6. 30 分後の確かめはユウ（CC は待っていない）。次の行「よくある質問の直しの便」は、この便の DONE・Vercel success の後に続けて流す。

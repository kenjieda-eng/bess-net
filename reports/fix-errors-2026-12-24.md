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

(3) ローカルと本番の確かめ・IndexNow:（CC が書く）

(4) 申告・気づき・HOLD:（CC が書く）

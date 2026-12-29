# 解説の便・1月4週 — 書き直し 13 本・文の直し 2 本

(0) 絶対パス・時刻・HEAD・sha256:
- 開始 2026-12-29 17:35:41 JST・`C:/Users/kenji/Documents/GitHub/bess-net`・HEAD＝origin/main `a13c816`（238 行の小さな直し便の報告への追記の commit）・ほかの node・tsc のプロセス 0。
- 便: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\解説の便_1月4週_PATCH15_Claude_Code投入_2026-12-29起草_ユウ.md`（13,953 バイト・最終更新 12/29 17:33）。
- `_QUEUE.md` 239 行目（GO 12/29 17:34・「EDAさんの OK の日: 2026-12-29（17:32「全部OK」＝監修シート その6 の OK と本便の GO。checkedOn は 2026-12-29）」）。ほかの GO・READY の行は無かった。
- sha256 先頭 16 桁（全部一致）: 便 `ef6a4046db6cad0f`・差分 `71a5a98401e591c0`・監修シート `e167e17b83e5ea0c`・`ops_発電側課金の書き方_2本.json` `b01f281d8e9ee173`・`直し_wheeling-charge-2027.json` `9bdabd1195453b21`・`直し_interconnection-cost-3-types.json` `06e936e72d5b4742`・`直し_capacity-market-transitional.json` `fe58ebe87687503e`・`直し_national-battery-supply-plan.json` `eac650c018779697`・`直し_environmental-assessment-bess.json` `352cb09ba9d75353`・`直し_bess-annual-inspection-procedures.json` `41d51bbcda988d29`・`直し_transformer-breaker-bess.json` `51759a03aa809c9e`・`直し_kyocera-enerezza-clay.json` `55e52b45f8090223`・`直し_bess-insurance-guide.json` `451131d2c145c858`・`直し_bess-lease-contract.json` `47e3fc90c681bea8`・`直し_bess-investment-funds.json` `73d5e8251e8ee51d`・`直し_lcoe-and-bess-economics.json` `c44c92278ddadb75`・`直し_bess-net-launch-2026.json` `cd2a05b76b9ee469`。
- `git apply --check` ok → 当てた（3 ファイル・corrections.json 238 行足し・explainer-supervision.json 15 行足し 1 行消し・報告の下書き）。監修の 13 本の checkedOn は差分のとおり `2026-12-29`（行の「OK の日」と同じ＝直していない）。訂正 11 件（20261229-01〜11）の date も `2026-12-29`。corrections は 713 → 724 件。

(1) 合格の線・形の検査・dry run・書き込み・再実行・verify・build・push・Vercel・本番の結果:
- `check-explainer-quality.ts`（直し 13 本）: 13 本とも合格の線 ok・WARN 0（この道具の本文の字数: wheeling-charge-2027 2035・interconnection-cost-3-types 1894・capacity-market-transitional 2154・national-battery-supply-plan 1992・environmental-assessment-bess 2658・bess-annual-inspection-procedures 2556・transformer-breaker-bess 2509・kyocera-enerezza-clay 2606・bess-insurance-guide 2925・bess-lease-contract 2165・bess-investment-funds 2729・lcoe-and-bess-economics 3119・bess-net-launch-2026 1955＝便の表と同じ）。
- `--check-only`: patch-explainer-content 13 件・patch-explainer-ops 2 件（op 5）、どちらも形の検査 ok。
- dry run（17:36:12〜）: 書き直し 13 は **HOLD 0**（止めた 0）・文の直し 2 も **HOLD 0**（wheeling-supply-contract は直す文 3＝body の 479 字目から・sources の末尾に 1 行、grid-reinforcement-cost-share は直す文 2＝body の 178 字目から・sources の末尾に 1 行）。下書きの元（12/19 の cmsRevisedAt の 3 本を含む）は、13 本とも今の値と同じだった。
- 書き込み（順は便どおり (a)→(b)）:
  - (a) PATCH 13（17:36:34〜17:37:28）: 13 件とも読み戻し一致（送った欄は title・lead・body・sources・relatedTerms）。
  - (b) PATCH 2（17:37:28〜17:37:38）: `wheeling-supply-contract` の body 1084 → 1124 字・sources 108 → 243 字、`grid-reinforcement-cost-share` の body 1164 → 1176 字・sources 116 → 251 字（2 件とも読み戻し一致）。
  - 合計 15 件（PATCH 15）。webhook は ON のまま（20 件まで）。POST・PUT・DELETE 0。
- もう一度 dry run: 書き直しは skip 13（もう目標どおり）・文の直しは skip 2（もう直っている）・止めた 0・HOLD 0。
- 本番に出る日は 12/29（訂正 11 件の date は `2026-12-29` のまま・checkedOn も `2026-12-29` のまま）。JSON 14 個を `scripts/explainers/week4-2027-01/` に写した（写しの sha256 は元と同じ）。
- `verify-corrections --strict`: 記録 724 件 ok（訂正 597・表示の停止 126・表示の再開 1）。`test-explainer-supervision`: 215 件 ok・監修した記事 69 本。`verify:site-history -- --strict`: 項目 78 件 ok（最新 2026-12-26＝本便は更新履歴を足さない）。`verify:next-step`: ok（拾う 19・拾わない 8・判定 18）。
- `npm run build`（`.env.local` を読み込み・ダミーの GA の ID・ほかの node のプロセス 0）: 17:38:18〜17:44:29・BUILD EXIT 0・prebuild の verify は全部 ok（verify:corrections 724 件・verify:site-history 78 件）・fetch failed 0。WARN は 0 行（★ の行は「抽出断片を除外: 579 → 576」の 1 行で、1月3週の便のビルドにも同じ行がある）。
- `npm run type-check`: EXIT 0。
- ローカル（`next start`）の 1 回目（17:45:03〜）: 13 本とも監修の行 1、足した訂正 11 件はどれも該当のページの訂正履歴に「直した後」の頭と「2026年12月29日」が 1 回ずつ（bess-net-launch-2026 は「2026年12月29日」が 2 回＝直した後の文の「2026年12月29日の時点で322件」の分）、`/corrections` 724 件、`/about/supervisor` 69 本は ok。PATCH した 15 本は全部旧い中身（旧い題名・文の直し 2 本も旧い文）＝PATCH の直後のビルドが前の取得結果（`.next/cache/fetch-cache`）で描いた形（#116・1月1週〜3週の便と同じ）。
- ローカルの 2 回目: 600 秒の後（17:55:13）に 15 本を 1 回ずつ開いて作り直させ、17:55:39 からもう一度見た＝**13 本とも `<h1>` が新しい題名・監修の行 1**、`wheeling-supply-contract` に「発電側課金</strong>：2024年4月に導入ずみ」1・「発電側課金懸念への対応」0、`grid-reinforcement-cost-share` に「(B) 発電側課金（2024年4月に導入ずみ）」1・「(B) 発電側課金導入」0。
  - 申告: 「発電側課金導入の議論」はページ全体では 1 回残る。場所は**記事の末尾の訂正履歴の中**＝本便で足した 20261229-10 の「直す前: 託送料金の項目に「2027年度改定：発電側課金導入の議論」と記載」の引用で、本文（訂正履歴より前）は 0。便の 4 の 8 の「0」は本文の数と読んで、本番は本文とページ全体の両方を数えた（下の表）。
  - `transformer-breaker-bess` は本便の訂正が無く（9 本の外）、前からの訂正も無いので、訂正履歴の枠は 0（監修の行は 1）。
- ローカルの内部リンク: 1 回目に取った 17 ページの `<main>` の中 190 本＝**190 本とも 200**。

- webhook のビルド（書き込み 15 件で `a13c816` に 15 本・17:36:48〜17:37:46 に開始）: 最初の 1 本（BbDozR）が 17:44:55、最後の 1 本（CaiaoT・17:37:46 開始＝最後の書き込み 17:37:38 の後）が 17:52:19 に success・間の 13 本は「Canceled from the Vercel Dashboard」。この間の本番は、新しい本文はあるが、この便のコード（監修・訂正）は入る前の形（便の手順どおりの順）。
- Vercel: `b21f3ed`（コード・push 17:56:37）の commit status は **18:03:36 success**（ACWnUN・本番に出た日は 12/29＝訂正の date は直していない）。`/build-info.json` の builtAt 17:59:29。本番は短い間隔で見に行かず、success の後に素の URL で 1 回ずつ（5 秒おき・18:04:01〜18:05:40）:

| ページ | HTTP・x-vercel-cache・age | 結果 |
|---|---|---|
| 書き直し 13 本（wheeling-charge-2027・interconnection-cost-3-types・capacity-market-transitional・national-battery-supply-plan・environmental-assessment-bess・bess-annual-inspection-procedures・transformer-breaker-bess・kyocera-enerezza-clay・bess-insurance-guide・bess-lease-contract・bess-investment-funds・lcoe-and-bess-economics・bess-net-launch-2026） | 13 本とも 200・PRERENDER・0 | 13 本とも `<h1>` が新しい題名・監修の行 1。訂正履歴の枠は transformer-breaker-bess だけ 0（訂正が無い）・ほかの 12 本は 1 |
| `/explainer/wheeling-supply-contract` | 200・PRERENDER・0 | 「発電側課金</strong>：2024年4月に導入ずみ」本文 1・「発電側課金導入の議論」本文 0（ページ全体 1＝訂正履歴の「直す前」の引用）・「発電側課金懸念への対応」本文 0・ページ全体 0 |
| `/explainer/grid-reinforcement-cost-share` | 200・PRERENDER・0 | 「(B) 発電側課金（2024年4月に導入ずみ）」本文 1・「(B) 発電側課金導入」本文 0・ページ全体 0 |
| `/corrections` | 200・PRERENDER・0 | いま 724 件（訂正 597 件・表示の停止 126 件・表示の再開 1 件）＝713 → 724 |
| `/about/supervisor` | 200・PRERENDER・0 | 監修した解説記事 69 本 |

  数え方: `<script>`・`<style>`・`<!-- -->` を除き、タグを剥がした見える文字で数えた（「発電側課金</strong>：…」だけはタグを残した文で数えた）。
  - 足した訂正 11 件は、どれも該当のページの訂正履歴の中に「直した後」の文の頭と「2026年12月29日」が 1 回ずつ出ている（取ったページで照らした）。
- IndexNow（18:06:00）: 17 URL（書き直し 13 本・文を直した 2 本・`/corrections`・`/about/supervisor`。`reports/explainer-week4-2027-01.indexnow-urls.txt`）を `--urls … --apply --log=reports/explainer-week4-2027-01.indexnow.json` で 1 回。本番の鍵のファイル HTTP 200・中身一致、`1〜17 件目: HTTP 200（受理）`。鍵は先頭 4 文字だけ（`605d…`）。

## (2) 訂正の一覧

| id | ページ | 直す前 | 直した後 | 根拠 |
|---|---|---|---|---|
| 20261229-01 | `explainer/wheeling-charge-2027` | 「2027年度予定の託送料金制度改定」が「発電側課金の導入」を含む、と記載<br>「発電側課金が導入される場合」、蓄電池は放電のときに課金される可能性があり「二重課金のリスク」がある、と記載 | 発電側課金は2024年4月に始まっています。「これから導入される」という書き方を直しました<br>蓄電池と揚水発電は、流した電気の量にかかる分（kWh課金）が免除されています。いまの決まりの説明に改めました | 電力・ガス取引監視等委員会「第6回 制度設計・監視専門会合 資料7-1「発電側課金の状況について」（2025年2月28日）」 https://www.egc.meti.go.jp/activity/emsc_systemsurveillance/pdf/006_07_01.pdf<br>電力・ガス取引監視等委員会「発電側課金の導入について 中間とりまとめ 概要（2023年4月・2025年4月改定）」 https://www.egc.meti.go.jp/info/public/pdf/20241210001.pdf |
| 20261229-02 | `explainer/environmental-assessment-bess` | 風力発電を併設する場合は「風力1万kW以上で法定対象」と記載 | 風力発電所は、出力5万kW以上が必ず手続きの対象（第一種）、3万7,500kW以上5万kW未満が個別に判断する対象（第二種）です（2021年10月31日から）。1万kWは、それより前の線でした | 環境省「環境影響評価法施行令の一部を改正する政令（風力発電所の規模要件・令和3年10月31日施行）」 https://www.env.go.jp/press/110033.html<br>e-Gov 法令検索「環境影響評価法施行令（別表第一）」 https://laws.e-gov.go.jp/law/409CO0000000346 |
| 20261229-03 | `explainer/interconnection-cost-3-types` | 工事費負担金は「特定負担方式・一般負担方式・社会的負担方式の3類型」と記載 | 国の指針の区分は、特定負担と一般負担の2つです。「社会的負担方式」という区分は指針に無いため、外しました | 資源エネルギー庁「発電等設備の設置に伴う電力系統の増強及び事業者の費用負担等の在り方に関する指針（平成27年11月6日・令和6年5月15日改定）」 https://www.enecho.meti.go.jp/category/electricity_and_gas/electric/summary/regulations/pdf/hiyoufutangl_20240515.pdf |
| 20261229-04 | `explainer/bess-annual-inspection-procedures` | 「電気事業法および電気設備技術基準で年1回以上の法定点検が義務付けられています」と記載<br>絶縁抵抗の試験の基準を「1MΩ以上」と記載<br>使い始める前の検査を「国検査（産業保安監督部立会）」と記載<br>「すべての年次点検記録は最低5年保存（電気事業法）」と記載 | 法律に一律の回数の決まりは無く、点検の回数は持ち主が保安規程で決めます。外部に委託する場合の国の基準は、蓄電所の設備の点検が6か月に1回以上、年次点検が1年に1回以上です<br>省令（第58条）の値は、電圧の区分ごとに0.1・0.2・0.4MΩ以上で、「1MΩ」は条文にありません。数字を外しました<br>出力1万kW以上か容量8万kWh以上の蓄電所では、持ち主が自分で検査をし（使用前自主検査）、その体制の審査（使用前安全管理審査）を受けます<br>記録の扱いは保安規程で決める事項で、電気事業法に「5年」の決まりは確認できませんでした。外しました | e-Gov 法令検索「電気事業法（第42条・第51条）」 https://laws.e-gov.go.jp/law/339AC0000000170<br>e-Gov 法令検索「電気事業法施行規則（第50条・第52条）」 https://laws.e-gov.go.jp/law/407M50000400077<br>e-Gov 法令検索「電気設備に関する技術基準を定める省令（第58条）」 https://laws.e-gov.go.jp/law/409M50000400052<br>経済産業省「平成15年経済産業省告示第249号（第4条 点検の頻度。関東東北産業保安監督部の掲載）」 https://www.safety-kanto.meti.go.jp/electric/data/seminar/r6fy_01.pdf |
| 20261229-05 | `explainer/kyocera-enerezza-clay` | 「Enerezza Plus（2022年）」と記載<br>2020年の最初の製品を「2万サイクルの長寿命」と記載<br>「産業用展開（2025年）」と記載 | Enerezza Plus は、2024年2月19日の発表で、2024年春からの販売です<br>2万サイクルは、2024年の Enerezza Plus からの値です（それまでの製品の約1.6倍）<br>公共・産業用の高圧の受電設備への対応は、2026年3月24日に発表された Enerezza Plus Ⅱ からです | 京セラ株式会社「マルチ入力型ハイブリッド蓄電システム「Enerezza Plus」（エネレッツァプラス）を今春より販売開始（2024年2月19日）」 https://www.atpress.ne.jp/news/385456<br>京セラ株式会社「京セラ、公共・産業用途にも対応した蓄電システム「Enerezza Plus Ⅱ」を今春より販売開始（2026年3月24日）」 https://kyodonewsprwire.jp/release/202603195974 |
| 20261229-06 | `explainer/bess-lease-contract` | ファイナンスリースを「実質的所有移転」と説明 | ファイナンス・リースは、「全額回収」と「中途解約禁止」の要件を満たすリースです。所有権が移るかどうかは、この定義に入っていません | 公益社団法人リース事業協会「リース事業協会50年史（第1章・用語の意味）」 https://www.leasing.or.jp/50th/docs/50thhistory01.pdf |
| 20261229-07 | `explainer/bess-investment-funds` | 会社の名前を「合同会社Libra」と記載 | 発表のとおり「合同会社リブラ」に直しました | 日鉄興和不動産株式会社「系統用蓄電池コンソーシアム「合同会社リブラ」へ参画（2026年4月3日）」 https://prtimes.jp/main/html/rd/p/000000570.000001379.html |
| 20261229-08 | `explainer/national-battery-supply-plan` | 「2022年5月成立の経済安全保障推進法で、蓄電池が「特定重要物資」に指定された」と記載 | 特定重要物資は、法律ではなく政令で指定します（法 第7条）。蓄電池の指定は2022年12月で、施行令の第1条に書かれています | e-Gov 法令検索「経済施策を一体的に講ずることによる安全保障の確保の推進に関する法律施行令（令和4年政令第394号。第1条）」 https://laws.e-gov.go.jp/law/504CO0000000394<br>内閣府「サプライチェーン強靱化の取組（重要物資の安定的な供給の確保に関する制度）」 https://www.cao.go.jp/keizai_anzen_hosho/suishinhou/supply_chain/supply_chain.html |
| 20261229-09 | `explainer/bess-net-launch-2026` | 蓄電所の一覧を「国内蓄電所案件 500件超」、用語集を「503 語」と、手で書いた件数で記載<br>当サイトを「日本初の蓄電所（系統用蓄電池）業界専門ポータルサイト」と記載 | いまの件数と合わないため、記事から件数を外しました（蓄電所一覧は2026年12月29日の時点で322件）。件数は、それぞれのページに出ている数が正しい値です<br>「日本初」は確かめられなかったため、外しました | 蓄電所ネット「蓄電所一覧」 https://bess-net.jp/projects<br>蓄電所ネット「蓄電所ネットについて」 https://bess-net.jp/about |
| 20261229-10 | `explainer/wheeling-supply-contract` | 託送料金の項目に「2027年度改定：発電側課金導入の議論」と記載 | 発電側課金は2024年4月に導入ずみです（蓄電池と揚水発電は、流した電気の量にかかる分が免除）。直しました | 電力・ガス取引監視等委員会「第6回 制度設計・監視専門会合 資料7-1「発電側課金の状況について」（2025年2月28日）」 https://www.egc.meti.go.jp/activity/emsc_systemsurveillance/pdf/006_07_01.pdf |
| 20261229-11 | `explainer/grid-reinforcement-cost-share` | 費用の負担の選択肢の1つを「発電側課金導入」と、これから導入するものとして記載 | 発電側課金は2024年4月に導入ずみです。直しました | 電力・ガス取引監視等委員会「第6回 制度設計・監視専門会合 資料7-1「発電側課金の状況について」（2025年2月28日）」 https://www.egc.meti.go.jp/activity/emsc_systemsurveillance/pdf/006_07_01.pdf |

## (3) 申告・気づき（CC）
- HOLD は 0（便の見込みどおり）。便に無い変更は無い（JSON の写し 14 個は便の手順 5 のとおり）。
- ローカルの旧い中身（#116）: PATCH した 15 本。600 秒の後の作り直しで正しくなり、本番は Vercel のビルドで新しい中身。
- 便の 4 の 8 の「発電側課金導入の議論」0 は、本文では 0。ページ全体では、本便で足した訂正 20261229-10 の「直す前」の引用に 1 回出る（訂正履歴は直す前の文を引く作りのため）。直していない。
- 一時物: scratchpad（リポジトリの外）の `ex0104/` に、合格の線・dry run・書き込み・再実行のログ・ビルドのログ・確かめの道具（`check_w4.py`＝1月3週の `check_w3.py` の写しを直したもの）・ローカルと本番の取得物・内部リンクの結果・webhook と Vercel の待ちのログ・ローカルの `next start` のログを残した（消していない）。ローカルの `next start` は確かめの後に止めた。
- 本番の確かめは 1 ページ 1 回。30 分後の確かめはユウ。

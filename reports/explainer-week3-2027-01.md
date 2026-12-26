# 解説の便・1月3週 — 書き直し 15 本・文の追加 1 本

(0) 絶対パス・時刻・HEAD・sha256:
- 開始 2026-12-26 18:53:03 JST・`C:/Users/kenji/Documents/GitHub/bess-net`・HEAD＝origin/main `d34d775`（231 行の週次政策の追い便の報告の commit。その push の Vercel は 17:11:17 success）・ほかの node・tsc のプロセス 0。
- 便: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\解説の便_1月3週_PATCH16_Claude_Code投入_2026-12-24起草_ユウ.md`（12,666 バイト・最終更新 12/26 17:07）。
- `_QUEUE.md` 228 行目（GO・「EDAさんの OK の日: 2026-12-26（16:34「監修　見た　OKです」＝監修シート その4。checkedOn は 2026-12-26）」）。同時に GO にしない「解説の便・需給調整とインバランス」（229 行）は READY のまま＝流していない。
- sha256 先頭 16 桁（全部一致）: 便 `d23ff2b018044e39`・差分 `34e95ced4d139585`・監修シート `6d49ee6bb09e1cf5`・`ops_アグリゲーターの手数料の答え_1本.json` `43b1bfaec15aec5f`・`直し_kwh-vs-mwh.json` `36c05bb7b08f66b9`・`直し_bess-safety-and-fire.json` `285bdb62c646693a`・`直し_bess-epc-selection.json` `a75cb9fbe00bd6f8`・`直し_bess-stakeholder-map.json` `71374369d22f14b4`・`直し_remote-monitoring-selection.json` `a39911e467e9f057`・`直し_interconnection-contract-fit-law.json` `be884be7cc6c1097`・`直し_bess-pf-merchant-vs-multiuse.json` `a79562eff5fd7f1f`・`直し_bess-irr-sensitivity.json` `2bc5351e6260eb7b`・`直し_bess-depreciation-tax.json` `3a9c4bc72c5a7688`・`直し_balancing-price-cap-10yen-explainer.json` `01e9ac7ee77c49a2`・`直し_tertiary-reserve-1-detail.json` `96a46221b53e4dc1`・`直し_balancing-market-fcr-detail.json` `8be0eb34de731327`・`直し_low-voltage-balancing-market-launch.json` `26ded395f9f53d36`・`直し_v2g-vehicle-to-grid.json` `4ae84fe9563ace88`・`直し_island-microgrid-bess.json` `ec0bfff2d188dcd2`。
- `git apply --check` ok → 当てた（3 ファイル・corrections.json 223 行足し・explainer-supervision.json 16 行足し 1 行消し・報告の下書き）。監修の 15 本の checkedOn は差分のとおり `2026-12-26`（行の「OK の日」と同じ＝直していない）。訂正 11 件（20261226-01〜11）の date も `2026-12-26`。corrections は 696 → 707 件。

(1) 合格の線・形の検査・dry run・書き込み・再実行・verify・build・push・Vercel・本番の結果:
- `check-explainer-quality.ts`（直し 15 本）: 15 本とも合格の線 ok（この道具の本文の字数: kwh-vs-mwh 2554・bess-safety-and-fire 2536・bess-epc-selection 2074・bess-stakeholder-map 1806・remote-monitoring-selection 1892・interconnection-contract-fit-law 1987・bess-pf-merchant-vs-multiuse 2513・bess-irr-sensitivity 2055・bess-depreciation-tax 2519・balancing-price-cap-10yen-explainer 2056・tertiary-reserve-1-detail 2663・balancing-market-fcr-detail 1971・low-voltage-balancing-market-launch 1907・v2g-vehicle-to-grid 2507・island-microgrid-bess 2580＝便の表と同じ）。WARN 1 件:「balancing-price-cap-10yen-explainer に EPRX の数字（円/ΔkW・30分）がある: next-step-explainers に入れない記事」＝この記事は `src/data/next-step-explainers.ts` に無い（表にある bess-pf-merchant-vs-multiuse・bess-irr-sensitivity には WARN なし。bess-depreciation-tax は HELD のまま）。`verify:next-step` も ok。
- `--check-only`: patch-explainer-content 15 件・patch-explainer-ops 1 件（op 2）、どちらも形の検査 ok。
- dry run（18:53:46〜）: 書き直し 15 は **HOLD 0**（止めた 0）・文の追加 1 も HOLD 0（aggregator-business の body の 2922 字目から・sources の末尾に 1 本）。
- 書き込み（順は便どおり (a)→(b)）:
  - (a) PATCH 15（18:54:25〜18:55:30）: 15 件とも読み戻し一致（送った欄は title・lead・body・sources・relatedTerms）。
  - (b) PATCH 1（18:55:38〜18:55:44）: `aggregator-business` の body 3099 → 3195 字・sources 1036 → 1163 字（読み戻し一致）。
  - 合計 16 件（PATCH 16）。webhook は ON のまま（20 件まで）。
- もう一度 dry run: 書き直しは skip 15（もう目標どおり）・文の追加は skip 1（もう直っている）・止めた 0・HOLD 0。
- 本番に出る日は 12/26（訂正 11 件の date は `2026-12-26` のまま・checkedOn も `2026-12-26` のまま）。JSON 16 個を `scripts/explainers/week3-2027-01/` に写した（写しの sha256 は元と同じ）。
- `verify-corrections --strict`: 記録 707 件 ok（訂正 581・表示の停止 125・表示の再開 1）。`test-explainer-supervision`: 158 件 ok・監修した記事 50 本。`verify:site-history -- --strict`: 項目 77 件 ok（最新 2026-12-25＝本便は更新履歴を足さない）。`verify:next-step`: ok（拾う 19・拾わない 8・判定 18）。
- `npm run build`（`.env.local` を読み込み・ダミーの GA の ID・ほかの node のプロセス 0）: 18:56:29〜19:02:00・BUILD EXIT 0・prebuild の verify は全部 ok（verify:corrections 707 件・verify:site-history 77 件）。ログに WARN は 0 行（★ の行は「抽出断片を除外: 579 → 576」の 1 行で、1月2週の便のビルドにも同じ行がある）。
- `npm run type-check`: EXIT 0。
- ローカル（`next start`）の 1 回目（19:02:35〜）: 15 本とも監修の行 1・訂正履歴 1、足した訂正 11 件はどれも該当のページの訂正履歴に「直した後」の頭と「2026年12月26日」が 1 回ずつ、`/corrections` 707 件、`/about/supervisor` 50 本は ok。PATCH した 15 本は全部旧い題名、`aggregator-business` の足した文も 0＝PATCH の直後のビルドが前の取得結果（`.next/cache/fetch-cache`）で描いた形（#116・1月1週・1月2週の便と同じ）。
- ローカルの 2 回目: 600 秒の後（19:12:45）に 16 本を 1 回ずつ開いて作り直させ、19:13:06 からもう一度見た＝**15 本とも `<h1>` が新しい題名・監修の行 1・訂正履歴 1**、`aggregator-business` に「対象の売上の8%と、年間の基本料30万円（税別）」1。
- ローカルの内部リンク: 1 回目に取った 18 ページの `<main>` の中 225 本＋作り直した後に新しく出た 63 本＝**288 本とも 200**。

- webhook のビルド（書き込み 16 件で `d34d775` に 16 本・18:54:40〜18:55:52 に開始）: 最初の 1 本（GMynUp）が 19:02:23、最後の 1 本（HXG5cg・18:55:52 開始＝最後の書き込み 18:55:44 の後）が 19:09:29 に success・間の 14 本は「Canceled from the Vercel Dashboard」。この間の本番は、新しい本文はあるが、この便のコード（監修・訂正）は入る前の形（便の手順どおりの順）。
- Vercel: `fdd8880`（コード・push 19:13:46）の commit status は **19:23:55 success**（Uuwa9v・本番に出た日は 12/26＝訂正の date は直していない）。`/build-info.json` の builtAt 19:19:44。本番は短い間隔で見に行かず、success の後に素の URL で 1 回ずつ（5 秒おき・19:24:10〜19:25:55）:

| ページ | HTTP・x-vercel-cache・age | 結果 |
|---|---|---|
| 書き直し 15 本（kwh-vs-mwh・bess-safety-and-fire・bess-epc-selection・bess-stakeholder-map・remote-monitoring-selection・interconnection-contract-fit-law・bess-pf-merchant-vs-multiuse・bess-irr-sensitivity・bess-depreciation-tax・balancing-price-cap-10yen-explainer・tertiary-reserve-1-detail・balancing-market-fcr-detail・low-voltage-balancing-market-launch・v2g-vehicle-to-grid・island-microgrid-bess） | 15 本とも 200・PRERENDER・0 | 15 本とも `<h1>` が新しい題名・監修の行 1・訂正履歴 1 |
| `/explainer/aggregator-business` | 200・PRERENDER・0 | 「対象の売上の8%と、年間の基本料30万円（税別）」1・出典の WATT-TUNE 1 |
| `/corrections` | 200・PRERENDER・0 | いま 707 件（訂正 581 件・表示の停止 125 件・表示の再開 1 件）＝696 → 707 |
| `/about/supervisor` | 200・PRERENDER・0 | 監修した解説記事 50 本 |

  数え方: `<script>`・`<style>`・`<!-- -->` を除き、タグを剥がした見える文字で数えた。
  - 足した訂正 11 件は、どれも該当のページの訂正履歴の中に「直した後」の文の頭と「2026年12月26日」が 1 回ずつ出ている（取ったページで照らした）。
- IndexNow（19:26:02）: 18 URL（書き直し 15 本・`/explainer/aggregator-business`・`/corrections`・`/about/supervisor`。`reports/explainer-week3-2027-01.indexnow-urls.txt`）を `--urls … --apply --log=reports/explainer-week3-2027-01.indexnow.json` で 1 回。本番の鍵のファイル HTTP 200・中身一致、`1〜18 件目: HTTP 200（受理）`。鍵は先頭 4 文字だけ（`605d…`）。

## (2) 訂正の一覧

| id | ページ | 直す前 | 直した後 | 根拠 |
|---|---|---|---|---|
| 20261226-01 | `explainer/tertiary-reserve-1-detail` | 三次調整力①は「再生可能エネルギーの出力予測誤差を補正することを主目的に設計」と記載<br>「蓄電池の主要収益源」と記載 | FITの再エネの予測のはずれを受け持つのは三次調整力②で、三次調整力①は、直前の予測のはずれと発電所の急な停止を埋める商品、に修正しました<br>2025年度の全部の電源の平均の値段（1kW・30分あたり2.47円）と計算の例に差し替えました | 一般社団法人 電力需給調整力取引所「需給調整市場の商品要件と取引スケジュール（第６版）」 https://www.eprx.or.jp/outline/docs/shouhin_ver.6_20260313.pdf<br>電力広域的運営推進機関「前日取引化後の調整力必要量の考え方について（2025年11月13日 第58回 需給調整市場検討小委員会 資料4）」 https://www.occto.or.jp/assets/iinkai/jukyuchousei/58/jukyu_shijyo_58_04.pdf |
| 20261226-02 | `explainer/balancing-price-cap-10yen-explainer` | 上限価格が下がった理由を「背景にあるのは供給側の急増だ」と記載 | 国の説明は、前日の取引に変わった後も売りの量が足りず、上限に近い値段の約定が残っていたため、というもので、逆の説明になっていました。国の説明に差し替えました | 資源エネルギー庁「需給調整市場について（2026年7月14日 第4回 電力安定供給ワーキンググループ 資料6）」 https://www.meti.go.jp/shingikai/enecho/denryoku_gas/jisedai_kiban/stable_power_supply_wg/pdf/004_06_00.pdf |
| 20261226-03 | `explainer/low-voltage-balancing-market-launch` | 低圧の系統用蓄電池を「小規模工場・倉庫・商業施設・オフィスビルに設置された蓄電池」と説明 | 系統用蓄電池は、建物の中ではなく、電力網に単独でつなぐ設備のため、説明を書き直しました。1か所では入札できず、束ねて1,000kW以上にする必要があることも足しました | 一般社団法人 電力需給調整力取引所「取引ガイド（全商品）第10版」 https://www.eprx.or.jp/outline/docs/guide_ver.10_260701.pdf |
| 20261226-04 | `explainer/interconnection-contract-fit-law` | 蓄電所を作る手順に「事業認定申請：経産省FIT/FIP認定」を記載<br>「低圧蓄電池：簡易認定」と記載<br>「紛争事例と裁判所判断」として、出典のない説明を記載 | 単独の蓄電所に再エネの買取制度の認定は要らない、に修正しました<br>そのような手続きは確認できなかったため、外しました<br>裏づけとなる資料を確認できなかったため、外しました | e-Gov法令検索「電気事業法（第2条・第17条）」 https://laws.e-gov.go.jp/law/339AC0000000170<br>e-Gov法令検索「再生可能エネルギー電気の利用の促進に関する特別措置法」 https://laws.e-gov.go.jp/law/423AC0000000108<br>電力広域的運営推進機関「送配電等業務指針（2026年12月4日変更）」 https://www.occto.or.jp/assets/occto/article/index/shishin2612_2.pdf |
| 20261226-05 | `explainer/island-microgrid-bess` | 離島は「電力料金が本土より高い」と記載<br>屋久島の「99%再エネ達成」などの例と会社名の一覧を、出典なしで記載 | 離島の料金は、その送配電会社の本土側の小売の料金と同じくらいの水準にする決まり、に修正しました<br>環境省の手引きと電力会社の公表で確かめられる例に差し替えました | e-Gov法令検索「電気事業法（第21条）」 https://laws.e-gov.go.jp/law/339AC0000000170<br>環境省「離島における再エネ自給率向上ガイド（2026年3月更新）」 https://www.env.go.jp/content/000392102.pdf |
| 20261226-06 | `explainer/v2g-vehicle-to-grid` | V2Gの利点に「新規投資なしで既存資産（EV）を活用」と記載 | 1台ごとに充放電器が要る（機器の値段は50万〜150万円ほど）、に修正しました | Car Watch「豊田自動織機、交流方式V2Gの技術基盤を確立（2026年7月13日）」 https://car.watch.impress.co.jp/docs/news/2124721.html |
| 20261226-07 | `explainer/bess-pf-merchant-vs-multiuse` | 借りられる割合（レバレッジ可能性）を、フルマーチャントは「低い(70%程度)」、マルチユースは「高い(85%程度)」と、出典なしで記載 | 裏づけとなる資料を確認できなかったため、外しました | 三井住友フィナンシャルグループ「系統用蓄電池事業に国内初の融資」 https://www.smfg.co.jp/sustainability/social_value/interview/0021.html |
| 20261226-08 | `explainer/bess-epc-selection` | 「瑕疵担保期間（10年以上が標準）」と記載<br>EPCの会社名の一覧を、出典なしで記載 | 国の標準の約款では、引き渡しから2年が基本、に修正しました<br>裏づけとなる資料を確認できなかったため、外しました | 国土交通省「民間建設工事標準請負契約約款（甲）」 https://www.mlit.go.jp/totikensangyo/const/1_6_bt_000092.html |
| 20261226-09 | `explainer/bess-irr-sensitivity` | 「10〜15%がエクイティIRRの一般的目安、6〜10%がプロジェクトIRR水準」と、根拠を示さずに記載 | 国の委託調査の試算の表（建設費と値段の差ごとのIRR）に差し替えました | 三菱総合研究所（資源エネルギー庁の委託）「令和6年度 定置用蓄電システム等電力貯蔵システムの普及拡大に向けた調査 報告書（2025年3月28日）」 https://www.meti.go.jp/meti_lib/report/2024FY/000325.pdf |
| 20261226-10 | `explainer/remote-monitoring-selection` | 蓄電所の運用には「24時間遠隔監視が必須」と記載 | 国の技術基準の解釈が定める見守り方は3つあり、いつも見る方式はその1つ、に修正しました | 経済産業省「電気設備の技術基準の解釈（第47条の3）」 https://www.meti.go.jp/policy/safety_security/industrial_safety/law/files/dengikaishaku.pdf |
| 20261226-11 | `explainer/bess-stakeholder-map` | 役割ごとの会社名の例を、出典なしで記載 | 裏づけとなる資料を確認できなかったため外し、国や市場の運営者が公表している一覧の見方に差し替えました | 資源エネルギー庁「特定卸供給事業者一覧」 https://www.enecho.meti.go.jp/category/electricity_and_gas/electricity_measures/009/list/aguri-list.html<br>一般社団法人 電力需給調整力取引所「取引会員情報」 https://www.eprx.or.jp/memberinfo/memberinfo.html |

## (3) 申告・気づき（CC）
- HOLD は 0（便の見込みどおり）。便に無い変更は無い（JSON の写し 16 個は便の手順 5 のとおり）。
- ローカルの旧い中身（#116）: PATCH した 15 本と aggregator-business。600 秒の後の作り直しで正しくなり、本番は Vercel のビルドで新しい中身。
- 「解説の便・需給調整とインバランス」（229 行）は READY のまま。便の決まりのとおり、本便の後でユウが `buildx.py bal` で作り直す（corrections.json は 707 件・監修は 50 本になった）。
- 一時物: scratchpad（リポジトリの外）の `ex0103/` に、合格の線・dry run・書き込み・再実行のログ・ビルドのログ・確かめの道具（`check_w3.py`）・ローカルと本番の取得物・内部リンクの結果・webhook と Vercel の待ちのログを残した（消していない）。
- 本番の確かめは 1 ページ 1 回。30 分後の確かめはユウ。

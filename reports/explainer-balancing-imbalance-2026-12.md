# 解説の便・需給調整とインバランス — 新しい記事 1 本・書き直し 5 本・表の列の追加 1 本

(0) 絶対パス・時刻・HEAD・sha256:
- 開始 2026-12-26 19:43:57 JST・`C:/Users/kenji/Documents/GitHub/bess-net`・HEAD＝origin/main `2aacb03`（228 行「解説の便・1月3週」の報告の commit。その push の Vercel は 19:33:58 success）・ほかの node・tsc のプロセス 0。
- 便: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\解説の便_需給調整とインバランス_POST1_PATCH6_Claude_Code投入_2026-12-26起草_ユウ.md`（10,748 バイト・最終更新 12/26 19:33）。
- `_QUEUE.md` 229 行目（GO・「EDAさんの OK の日: 2026-12-26（16:34「監修　見た　OKです」＝監修シート その5。checkedOn は 2026-12-26）」）。同時に GO にしない「解説の便・1月3週」（228 行）は DONE（fdd8880・Vercel success 19:23:55）＝その後で作り直された差分。
- sha256 先頭 16 桁（全部一致）: 便 `8bc7911b91a5054c`・差分 `b9b70dc710f56449`・監修シート `fa21bbea6c46f128`・`新規_bess-grid-code-requirements-2028.json` `cce625fcf11af915`・`直し_balancing-market.json` `e22eb474a3ea380e`・`直し_tertiary-reserve-2-strategy.json` `dbb4972a12466caf`・`直し_response-time-vs-reserves.json` `32290d240cb8fdd5`・`直し_imbalance-pricing-and-bess.json` `306246b579e32125`・`直し_imbalance-2022-reform.json` `342f4bab4f8c004d`・`ops_数字の読み方_上期の列_1本.json` `a438c3938958d70c`。
- `git apply --check` ok → 当てた（4 ファイル・corrections.json 120 行足し・explainer-supervision.json 7 行足し 1 行消し・site-history.ts 11 行足し・報告の下書き）。監修の 6 本の checkedOn は差分のとおり `2026-12-26`（行の「OK の日」と同じ＝直していない）。訂正 5 件（20261226-12〜16）と N21 の date も `2026-12-26`。corrections は 707 → 712 件。
- 新しい 1 本の URL（`/explainer/bess-grid-code-requirements-2028`）は POST の前に開いていない（#127）。

(1) 合格の線・形の検査・dry run・書き込み・再実行・verify・build・push・Vercel・本番の結果:（CC が書く）

## (2) 訂正の一覧

| id | ページ | 直す前 | 直した後 | 根拠 |
|---|---|---|---|---|
| 20261226-12 | `explainer/balancing-market` | 三次調整力②の「取引量と価格は上昇傾向」で「蓄電池事業者にとって重要な収益源」と記載<br>海外の一次調整力の「主役は蓄電池に置き換わりつつあります」と、出典なしで記載 | 平均の値段は年度ごとに上がり下がりがあり（2025年度は1.15円、2026年4〜9月は2.72円）、募集の量は減らされてきたこと、落札された量のうち蓄電池は0.4%であることに差し替えました<br>裏づけとなる資料を確認できなかったため、外しました | 一般社団法人 電力需給調整力取引所「取引実績の取りまとめ結果（2021年度〜2025年度、2026年度上期）」 https://www.eprx.or.jp/ |
| 20261226-13 | `explainer/tertiary-reserve-2-strategy` | 三次調整力②の主な用途を「再エネ予測誤差対応・需要予測誤差対応」と記載<br>JEPXと三次調整力②で「kW価値とkWh価値の双方を確保」と記載 | FITの太陽光・風力などの予測のはずれを埋める商品、に修正しました<br>同じ時間の同じ出力は、片方にしか使えないため、分けて使う説明に改めました | 一般社団法人 電力需給調整力取引所「取引規程（需給調整市場）（2026年7月1日実施）」 https://www.eprx.or.jp/outline/docs/kitei_ver.18_260701.pdf<br>一般社団法人 電力需給調整力取引所「取引ガイド（全商品）第10版」 https://www.eprx.or.jp/outline/docs/guide_ver.10_260701.pdf |
| 20261226-14 | `explainer/response-time-vs-reserves` | 「OCCTO認定」で応答性能の認証を受ける、合格率は99%以上、と出典なしで記載<br>蓄電池は「7市場に同時参加可能」と記載<br>「2026年同時市場開始」と記載 | そのような認定は確認できなかったため外し、送配電会社の事前の審査の説明に差し替えました<br>同じ時間の同じ出力を2つの市場に売ることはできない、に修正しました<br>同時市場は検討中で、始まっていないため、外しました | 一般社団法人 電力需給調整力取引所「取引規程（需給調整市場）（2026年7月1日実施）」 https://www.eprx.or.jp/outline/docs/kitei_ver.18_260701.pdf<br>一般社団法人 電力需給調整力取引所「取引ガイド（全商品）第10版」 https://www.eprx.or.jp/outline/docs/guide_ver.10_260701.pdf<br>電力広域的運営推進機関「同時市場の検討・詳細設計」 https://www.occto.or.jp/gyomusyokai/no4.html |
| 20261226-15 | `explainer/imbalance-pricing-and-bess` | インバランス料金は「需給調整市場約定価格と連動する形で算定される」と記載<br>インバランス料金の高い時間をねらって充放電を調整する、と記載 | ずれを埋めるために動かした調整力の、電力量の値段をもとに計算する、に修正しました<br>実績を計画に合わせることが制度の前提のため、わざとずらさない、という説明に改めました | 電力・ガス取引監視等委員会「2022年度以降のインバランス料金制度について（中間とりまとめ）（2025年6月27日改定）」 https://www.egc.meti.go.jp/info/public/pdf/20250627001.pdf<br>インバランス料金情報公表ウェブサイト「インバランス料金単価（2026年10月分・11月分）」 https://www.imbalanceprices-cs.jp/imbalance-price-list |
| 20261226-16 | `explainer/imbalance-2022-reform` | 2022年の変更を「旧来の固定単価から市場連動単価へ」と記載<br>「同時市場（一体市場）2026年度開始」と記載<br>インバランス料金の高騰時に「1日で年間収益の数%を獲得する事例も」と、出典なしで記載 | 2021年度までも市場の価格をもとに計算していました。「市場の価格をもとにする方法から、調整力の値段をもとにする方法へ」に修正しました<br>同時市場は検討中で、始まっていないため、外しました<br>裏づけとなる資料を確認できなかったため、外しました | 東京電力パワーグリッド「インバランス料金単価（2021年度以前の計算式）」 https://www.tepco.co.jp/pg/consignment/workshop/procedure/fees-terms/imbalance/index-j.html<br>電力・ガス取引監視等委員会「2022年度以降のインバランス料金制度について（中間とりまとめ）（2025年6月27日改定）」 https://www.egc.meti.go.jp/info/public/pdf/20250627001.pdf<br>電力広域的運営推進機関「同時市場の検討・詳細設計」 https://www.occto.or.jp/gyomusyokai/no4.html |

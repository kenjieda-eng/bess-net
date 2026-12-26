# 解説の便・需給調整とインバランス — 新しい記事 1 本・書き直し 5 本・表の列の追加 1 本

(0) 絶対パス・時刻・HEAD・sha256:
- 開始 2026-12-26 19:43:57 JST・`C:/Users/kenji/Documents/GitHub/bess-net`・HEAD＝origin/main `2aacb03`（228 行「解説の便・1月3週」の報告の commit。その push の Vercel は 19:33:58 success）・ほかの node・tsc のプロセス 0。
- 便: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\解説の便_需給調整とインバランス_POST1_PATCH6_Claude_Code投入_2026-12-26起草_ユウ.md`（10,748 バイト・最終更新 12/26 19:33）。
- `_QUEUE.md` 229 行目（GO・「EDAさんの OK の日: 2026-12-26（16:34「監修　見た　OKです」＝監修シート その5。checkedOn は 2026-12-26）」）。同時に GO にしない「解説の便・1月3週」（228 行）は DONE（fdd8880・Vercel success 19:23:55）＝その後で作り直された差分。
- sha256 先頭 16 桁（全部一致）: 便 `8bc7911b91a5054c`・差分 `b9b70dc710f56449`・監修シート `fa21bbea6c46f128`・`新規_bess-grid-code-requirements-2028.json` `cce625fcf11af915`・`直し_balancing-market.json` `e22eb474a3ea380e`・`直し_tertiary-reserve-2-strategy.json` `dbb4972a12466caf`・`直し_response-time-vs-reserves.json` `32290d240cb8fdd5`・`直し_imbalance-pricing-and-bess.json` `306246b579e32125`・`直し_imbalance-2022-reform.json` `342f4bab4f8c004d`・`ops_数字の読み方_上期の列_1本.json` `a438c3938958d70c`。
- `git apply --check` ok → 当てた（4 ファイル・corrections.json 120 行足し・explainer-supervision.json 7 行足し 1 行消し・site-history.ts 11 行足し・報告の下書き）。監修の 6 本の checkedOn は差分のとおり `2026-12-26`（行の「OK の日」と同じ＝直していない）。訂正 5 件（20261226-12〜16）と N21 の date も `2026-12-26`。corrections は 707 → 712 件。
- 新しい 1 本の URL（`/explainer/bess-grid-code-requirements-2028`）は POST の前に開いていない（#127）。

(1) 合格の線・形の検査・dry run・書き込み・再実行・verify・build・push・Vercel・本番の結果:
- `check-explainer-quality.ts`（新規 1・直し 5）: 6 本とも合格の線 ok（この道具の本文の字数: bess-grid-code-requirements-2028 2654・balancing-market 2760・tertiary-reserve-2-strategy 1835・response-time-vs-reserves 1969・imbalance-pricing-and-bess 2280・imbalance-2022-reform 1859＝便の表と同じ）。WARN 0。
- `--check-only`: post-explainer-json 1 本（category 技術）・patch-explainer-content 5 件・patch-explainer-ops 1 件（op 14）、3 つとも形の検査 ok。
- dry run（19:44:38〜）: POST 1 は「同じ slug は無い」・書き直し 5 は **HOLD 0**（止めた 0）・列の追加 1 も HOLD 0。
- 書き込み（順は便どおり (a)→(b)→(c)）:
  - (a) POST 1（19:44:55〜19:45:01）: `bess-grid-code-requirements-2028`（id `b1x3w552sg6`）。category 技術 を読み戻しで確認。
  - (b) PATCH 5（19:45:07〜19:45:30）: 5 件とも読み戻し一致（送った欄は title・lead・body・sources・relatedTerms）。
  - (c) PATCH 1（19:45:34〜19:45:41）: `balancing-market-indicators` の body 2541 → 2852 字・sources 115 → 156 字（op 14・読み戻し一致）。
  - 合計 7 件（POST 1・PATCH 6）。webhook は ON のまま（20 件まで）。
- もう一度 dry run: POST は skip（同じ slug が既にある・id `b1x3w552sg6`）・書き直しは skip 5・列の追加は skip 1（もう直っている）・止めた 0・HOLD 0。
- 本番に出る日は 12/26（訂正 5 件と N21 の date は `2026-12-26` のまま・checkedOn も `2026-12-26` のまま）。JSON 7 個を `scripts/explainers/balancing-imbalance-2026-12/` に写した（写しの sha256 は元と同じ）。
- `verify-corrections --strict`: 記録 712 件 ok（訂正 586・表示の停止 125・表示の再開 1）。`test-explainer-supervision`: 176 件 ok・監修した記事 56 本。`verify:site-history -- --strict`: 項目 78 件 ok（最新 2026-12-26）。`verify:next-step`: ok（拾う 19・拾わない 8・判定 18）。
- `npm run build`（`.env.local` を読み込み・ダミーの GA の ID・ほかの node のプロセス 0）: 19:46:19〜19:50:34・BUILD EXIT 0・prebuild の verify は全部 ok（verify:corrections 712 件・verify:site-history 78 件）。ログに WARN は 0 行（★ の行は「抽出断片を除外: 579 → 576」の 1 行で、1月2週・1月3週の便のビルドにも同じ行がある）。
- `npm run type-check`: EXIT 0。
- ローカル（`next start`）の 1 回目（19:51:24〜）: 新しい 1 本（`<h1>` が題名・監修の行 1）・`balancing-market-indicators`（表の見出しに「2026年度上期」1・「21.9%」1・「164資格（150社）」1）・`/explainer`（新しい 1 本 1）・`/milestones`（先頭が「蓄電池の新しい技術の決まり（グリッドコード）の解説を公開」）・`/sitemap.xml`（新しい 1 本 1）・`/corrections`（712 件）・`/about/supervisor`（56 本）、書き直し 5 本の監修の行 1・訂正履歴 1・足した訂正 5 件（「直した後」の頭と「2026年12月26日」が 1 回ずつ）は ok。書き直し 5 本は全部旧い題名＝PATCH の直後のビルドが前の取得結果（`.next/cache/fetch-cache`）で描いた形（#116・1月の 3 つの便と同じ）。
- ローカルの 2 回目: 600 秒の後（20:01:20）に 7 本を 1 回ずつ開いて作り直させ、20:01:40 からもう一度見た＝**5 本とも `<h1>` が新しい題名・監修の行 1・訂正履歴 1**（ほかも 1 回目と同じ）。
- ローカルの内部リンク: 1 回目に取った 7 本の `<main>` の中 85 本＋作り直した後に新しく出た 15 本＝**100 本とも 200**。

- webhook のビルド（書き込み 7 件で `2aacb03` に 7 本・19:45:11〜19:45:48 に開始）: 最初の 1 本（Gqg3JX）が 19:53:12、最後の 1 本（65g7cN・19:45:48 開始＝最後の書き込み 19:45:41 の後）が 20:00:18 に success・間の 5 本は「Canceled from the Vercel Dashboard」。この間の本番は、新しい本文はあるが、この便のコード（監修・訂正・N21）は入る前の形（便の手順どおりの順）。
- Vercel: `8cf4830`（コード・push 20:02:14）の commit status は **20:11:30 success**（FTYsNz・本番に出た日は 12/26＝訂正と N21 の date は直していない）。`/build-info.json` の builtAt 20:07:12。本番は短い間隔で見に行かず、success の後に素の URL で 1 回ずつ（5 秒おき・20:12:42〜20:13:58）:

| ページ | HTTP・x-vercel-cache・age | 結果 |
|---|---|---|
| `/explainer/bess-grid-code-requirements-2028` | 200・PRERENDER・0 | `<h1>` が題名・監修の行 1 |
| 書き直し 5 本（balancing-market・tertiary-reserve-2-strategy・response-time-vs-reserves・imbalance-pricing-and-bess・imbalance-2022-reform） | 5 本とも 200・PRERENDER・0 | 5 本とも `<h1>` が新しい題名・監修の行 1・訂正履歴 1 |
| `/explainer/balancing-market-indicators` | 200・PRERENDER・0 | 表の見出しに「2026年度上期」1・「21.9%」1・「164資格（150社）」1 |
| `/explainer` | 200・PRERENDER・0 | 新しい 1 本が一覧に 1 回 |
| `/milestones` | 200・PRERENDER・0 | 先頭（年の見出しの次）が「蓄電池の新しい技術の決まり（グリッドコード）の解説を公開」 |
| `/sitemap.xml` | 200・PRERENDER・0 | 新しい 1 本 1 回 |
| `/corrections` | 200・PRERENDER・0 | いま 712 件（訂正 586 件・表示の停止 125 件・表示の再開 1 件）＝707 → 712 |
| `/about/supervisor` | 200・PRERENDER・0 | 監修した解説記事 56 本 |

  数え方: `<script>`・`<style>`・`<!-- -->` を除き、タグを剥がした見える文字で数えた。表の見出しは `<th>` の中の文字がちょうど「2026年度上期」のもの。
  - 足した訂正 5 件は、どれも該当のページの訂正履歴の中に「直した後」の文の頭と「2026年12月26日」が 1 回ずつ出ている（取ったページで照らした）。
- IndexNow（20:14:03）: 11 URL（新しい 1 本・書き直し 5 本・`/explainer/balancing-market-indicators`・`/explainer`・`/milestones`・`/corrections`・`/about/supervisor`。`reports/explainer-balancing-imbalance-2026-12.indexnow-urls.txt`）を `--urls … --apply --log=reports/explainer-balancing-imbalance-2026-12.indexnow.json` で 1 回。本番の鍵のファイル HTTP 200・中身一致、`1〜11 件目: HTTP 200（受理）`。鍵は先頭 4 文字だけ（`605d…`）。

## (2) 訂正の一覧

| id | ページ | 直す前 | 直した後 | 根拠 |
|---|---|---|---|---|
| 20261226-12 | `explainer/balancing-market` | 三次調整力②の「取引量と価格は上昇傾向」で「蓄電池事業者にとって重要な収益源」と記載<br>海外の一次調整力の「主役は蓄電池に置き換わりつつあります」と、出典なしで記載 | 平均の値段は年度ごとに上がり下がりがあり（2025年度は1.15円、2026年4〜9月は2.72円）、募集の量は減らされてきたこと、落札された量のうち蓄電池は0.4%であることに差し替えました<br>裏づけとなる資料を確認できなかったため、外しました | 一般社団法人 電力需給調整力取引所「取引実績の取りまとめ結果（2021年度〜2025年度、2026年度上期）」 https://www.eprx.or.jp/ |
| 20261226-13 | `explainer/tertiary-reserve-2-strategy` | 三次調整力②の主な用途を「再エネ予測誤差対応・需要予測誤差対応」と記載<br>JEPXと三次調整力②で「kW価値とkWh価値の双方を確保」と記載 | FITの太陽光・風力などの予測のはずれを埋める商品、に修正しました<br>同じ時間の同じ出力は、片方にしか使えないため、分けて使う説明に改めました | 一般社団法人 電力需給調整力取引所「取引規程（需給調整市場）（2026年7月1日実施）」 https://www.eprx.or.jp/outline/docs/kitei_ver.18_260701.pdf<br>一般社団法人 電力需給調整力取引所「取引ガイド（全商品）第10版」 https://www.eprx.or.jp/outline/docs/guide_ver.10_260701.pdf |
| 20261226-14 | `explainer/response-time-vs-reserves` | 「OCCTO認定」で応答性能の認証を受ける、合格率は99%以上、と出典なしで記載<br>蓄電池は「7市場に同時参加可能」と記載<br>「2026年同時市場開始」と記載 | そのような認定は確認できなかったため外し、送配電会社の事前の審査の説明に差し替えました<br>同じ時間の同じ出力を2つの市場に売ることはできない、に修正しました<br>同時市場は検討中で、始まっていないため、外しました | 一般社団法人 電力需給調整力取引所「取引規程（需給調整市場）（2026年7月1日実施）」 https://www.eprx.or.jp/outline/docs/kitei_ver.18_260701.pdf<br>一般社団法人 電力需給調整力取引所「取引ガイド（全商品）第10版」 https://www.eprx.or.jp/outline/docs/guide_ver.10_260701.pdf<br>電力広域的運営推進機関「同時市場の検討・詳細設計」 https://www.occto.or.jp/gyomusyokai/no4.html |
| 20261226-15 | `explainer/imbalance-pricing-and-bess` | インバランス料金は「需給調整市場約定価格と連動する形で算定される」と記載<br>インバランス料金の高い時間をねらって充放電を調整する、と記載 | ずれを埋めるために動かした調整力の、電力量の値段をもとに計算する、に修正しました<br>実績を計画に合わせることが制度の前提のため、わざとずらさない、という説明に改めました | 電力・ガス取引監視等委員会「2022年度以降のインバランス料金制度について（中間とりまとめ）（2025年6月27日改定）」 https://www.egc.meti.go.jp/info/public/pdf/20250627001.pdf<br>インバランス料金情報公表ウェブサイト「インバランス料金単価（2026年10月分・11月分）」 https://www.imbalanceprices-cs.jp/imbalance-price-list |
| 20261226-16 | `explainer/imbalance-2022-reform` | 2022年の変更を「旧来の固定単価から市場連動単価へ」と記載<br>「同時市場（一体市場）2026年度開始」と記載<br>インバランス料金の高騰時に「1日で年間収益の数%を獲得する事例も」と、出典なしで記載 | 2021年度までも市場の価格をもとに計算していました。「市場の価格をもとにする方法から、調整力の値段をもとにする方法へ」に修正しました<br>同時市場は検討中で、始まっていないため、外しました<br>裏づけとなる資料を確認できなかったため、外しました | 東京電力パワーグリッド「インバランス料金単価（2021年度以前の計算式）」 https://www.tepco.co.jp/pg/consignment/workshop/procedure/fees-terms/imbalance/index-j.html<br>電力・ガス取引監視等委員会「2022年度以降のインバランス料金制度について（中間とりまとめ）（2025年6月27日改定）」 https://www.egc.meti.go.jp/info/public/pdf/20250627001.pdf<br>電力広域的運営推進機関「同時市場の検討・詳細設計」 https://www.occto.or.jp/gyomusyokai/no4.html |

## (3) 申告・気づき（CC）
- HOLD は 0（便の見込みどおり）。便に無い変更は無い（JSON の写し 7 個は便の手順 5 のとおり）。
- 新しい 1 本の URL は POST の前に開いていない（#127）。最初に開いたのは POST の後のローカル（19:51）、本番は Vercel success の後（20:12）。
- ローカルの旧い中身（#116）: 書き直し 5 本。600 秒の後の作り直しで正しくなり、本番は Vercel のビルドで新しい中身。`balancing-market-indicators` は 1 回目から新しい表だった。
- dry run の表示では「164資格(150社)」と半角の括弧に見えるが、道具が見比べ用に字形を寄せて出しているだけで、JSON と本番の本文は全角の「164資格（150社）」（本番で 1 回）。
- 一時物: scratchpad（リポジトリの外）の `bi1226/` に、合格の線・dry run・書き込み・再実行のログ・ビルドのログ・確かめの道具（`check_bi.py`）・ローカルと本番の取得物・内部リンクの結果・webhook と Vercel の待ちのログを残した（消していない）。
- 本番の確かめは 1 ページ 1 回。30 分後の確かめはユウ。

# 低圧の蓄電所の保安の説明を直す便（2026-12-24）

(0) 絶対パス・時刻・HEAD・sha256:
- 開始 2026-12-24 17:17:09 JST・`C:/Users/kenji/Documents/GitHub/bess-net`・HEAD＝origin/main `6fdd615`・ほかの node のプロセス 0（ほかのプロジェクトの build なし）。
- `_QUEUE.md` 217 行目（GO・「EDAさんの OK の日 2026-12-24（17:15・監修シート確認済み）＝監修あり・checkedOn は 2026-12-24」）。
- sha256 先頭 16 桁（全部一致）: 便 `89013fc9670d41a5`・差分 `d3cae28a4f6b76c8`・監修シート `3e1ae2d966c1a7b4`・`直し_chief-electrical-engineer.json` `a7b2e42c264e7167`・`ops_投資家ガイド4本.json` `fb461f737838ee14`・`用語集3とよくある質問2.json` `b779341aebb726bd`。
- `git apply --check` ok → 当てた（12 ファイル・357 行足し・11 行消し）。監修の checkedOn は差分のとおり `2026-12-24`（行の「OK の日」と同じ＝直していない）。

(1) 合格の線・形の検査・dry run・書き込み・再実行・verify・build・型:
- `test-patch-explainer-ops.ts` 28 件 ok・0 件 NG。`check-explainer-quality.ts`（chief-electrical-engineer・枠 A）: 本文 2521 字（この道具の数え方。書込の道具の数えでは 2514 字＝便の表と同じ）・h2 8・表 4・箇条 3・問い 4・内部リンク 3・出典の URL 8・合格の線 ok。
- `--check-only`: patch-explainer-content 1 件・patch-explainer-ops 4 件 op 10・patch-faq-glossary 5 件、どれも形の検査 ok。
- dry run（17:17〜18）: 解説の書き直し 1（title 26→28 字・lead 103→137・body 1205→2514・sources 386→829・relatedTerms 121→90）・文の直し 4（vs-high-voltage・missing-costs・can-individuals-buy・vs-solar。出典の欄 0→222 字）・用語 3・よくある質問 2。HOLD 0・合計 10 件。
- `--apply`（17:18:10〜17:18:55）: 10 件とも PATCH・読み戻し一致（revisedAt: vs-high-voltage 08:18:19.357Z・missing-costs 08:18:23.136Z・can-individuals-buy 08:18:26.933Z・vs-solar 08:18:30.767Z）。
- もう一度 dry run: 書き直し skip 1・用語とよくある質問 skip 5・文の直しは skip 2（vs-high-voltage・can-individuals-buy）と **HOLD 2（missing-costs・vs-solar）**。
  - HOLD 2 は再実行の判定の都合で、書いた中身の問題ではない。この 2 本の op は「新しい箇条・段落を、いまの文の前（後）に差し込む」形で、to が from を含む（from ⊂ to）。書いた後も from が本文に残るので、道具は「まだ直していない」と見て、下書きの日付の確かめ（今の revisedAt が下書きより新しい）で止めた＝**二重に書くのを防いだ**（#122 の追記型と同じ）。dry run なので何も書いていない。
  - 中身は microCMS の GET（17:19）で確かめた: missing-costs の新しい箇条「保安を任せる費用 — …」1 回・元の「通信費・遠隔監視費 — 月額の積み上げ」1 回、vs-solar の新しい段落「保安の手続きも違います。…」1 回・元の文 1 回。4 本とも足した出典の文は 1 回で、出典の欄の全文と一致（先頭に改行なし＝差分の 1 行の直しのとおり。道具の「222 字」は空白を数えない字数で、全文は 227 字）。
  - 道具は直していない（便に無い変更はしない）。追記型の op の「もう直っている」判定（to が 1 回在れば from が残っていても済み、とみなす等）は、ユウに預ける。
- 本番に出る日は 12/24（corrections 11 件の date は `2026-12-24` のまま）。JSON 3 つを `scripts/explainers/low-voltage-safety-2026-12-24/` に写した（sha256 は元と同じ）。
- `verify-corrections --strict`: 記録 669 件 ok（訂正 543・表示の停止 125・表示の再開 1）。`test-explainer-supervision`: 32 件 ok・監修した記事 8 本。
- `npm run build`（`.env.local` を読み込み・ダミーの GA の ID・ほかの node のプロセス 0 を確かめてから）: 17:20:35〜17:27:28・BUILD EXIT 0・prebuild の verify は全部 ok（verify:corrections 記録 669 件）。★★★ WARN は `verify:eprx-monthly` の 1 つだけで、前の便（よくある質問の直しの便）と同じ「FY2026: カタログ月次にページの年度に無い年度がある（軸3）」＝外のカタログの更新によるもので、この便と関係なし（触っていない）。
- `npm run type-check`: EXIT 0。

(2) 訂正として直した所と根拠（下書き: ユウ。`src/data/corrections.json` と同じ）

| id | ページ | 直す前 | 直した後 | 根拠 |
|---|---|---|---|---|
| 20261224-31 | `/lv/what-is` | 低圧蓄電所の保安体制を「高圧に比べ負担が軽いことが一般的」とし、「電気主任技術者の選任等が必要」を高圧だけの欄に記載 | 系統に単独でつなぐ蓄電所は、低圧（50kW未満）でも電気事業法の「事業用電気工作物」に当たり、保安規程の届出と、電気主任技術者の選任（または外部委託の承認）が必要、に修正しました | 経済産業省「電力貯蔵装置（蓄電池）・蓄電所を設置する場合の手引き」 https://www.meti.go.jp/policy/safety_security/industrial_safety/sangyo/electric/detail/denryokucyozousouchi.html<br>e-Gov法令検索「電気事業法」 https://laws.e-gov.go.jp/law/339AC0000000170 |
| 20261224-32 | `/lv/regulation-subsidy` | 「高圧（電気主任技術者の選任等が必要）に比べ低圧は負担が軽いのが一般的です」と記載 | 系統に単独でつなぐ蓄電所は、低圧（50kW未満）でも電気事業法の「事業用電気工作物」に当たり、保安規程の届出と、電気主任技術者の選任（または外部委託の承認）が必要、に修正しました | 経済産業省「電力貯蔵装置（蓄電池）・蓄電所を設置する場合の手引き」 https://www.meti.go.jp/policy/safety_security/industrial_safety/sangyo/electric/detail/denryokucyozousouchi.html<br>e-Gov法令検索「電気事業法」 https://laws.e-gov.go.jp/law/339AC0000000170 |
| 20261224-33 | `/lv/buying-guide` | 低圧の手続きについて「高圧より負担が軽いのは事実ですが、系統連系・契約・消防関連の確認は低圧でも必要です」とし、保安の手続きに触れていませんでした | 系統に単独でつなぐ蓄電所は、低圧（50kW未満）でも電気事業法の「事業用電気工作物」に当たり、保安規程の届出と、電気主任技術者の選任（または外部委託の承認）が必要、に修正しました | 経済産業省「電力貯蔵装置（蓄電池）・蓄電所を設置する場合の手引き」 https://www.meti.go.jp/policy/safety_security/industrial_safety/sangyo/electric/detail/denryokucyozousouchi.html<br>e-Gov法令検索「電気事業法」 https://laws.e-gov.go.jp/law/339AC0000000170 |
| 20261224-34 | `/lv/entry-guide` | 保安について「設備構成で適用が変わります」と記載 | 系統に単独でつなぐ蓄電所は、低圧（50kW未満）でも電気事業法の「事業用電気工作物」に当たり、保安規程の届出と、電気主任技術者の選任（または外部委託の承認）が必要、に修正しました | 経済産業省「電力貯蔵装置（蓄電池）・蓄電所を設置する場合の手引き」 https://www.meti.go.jp/policy/safety_security/industrial_safety/sangyo/electric/detail/denryokucyozousouchi.html<br>e-Gov法令検索「電気事業法」 https://laws.e-gov.go.jp/law/339AC0000000170 |
| 20261224-35 | `explainer/vs-high-voltage` | 「高圧以上では電気主任技術者の選任や保安規程など、電気事業法上の体制整備が本格的に必要になります。低圧はこの負担が大幅に軽く」と記載 | 系統に単独でつなぐ蓄電所は、低圧（50kW未満）でも電気事業法の「事業用電気工作物」に当たり、保安規程の届出と、電気主任技術者の選任（または外部委託の承認）が必要、に修正しました | 経済産業省「電力貯蔵装置（蓄電池）・蓄電所を設置する場合の手引き」 https://www.meti.go.jp/policy/safety_security/industrial_safety/sangyo/electric/detail/denryokucyozousouchi.html<br>e-Gov法令検索「電気事業法」 https://laws.e-gov.go.jp/law/339AC0000000170 |
| 20261224-36 | `explainer/can-individuals-buy` | 低圧を「大規模な保安体制なしで持てる小さな設備のための区分」と記載 | 系統に単独でつなぐ蓄電所は、低圧（50kW未満）でも電気事業法の「事業用電気工作物」に当たり、保安規程の届出と、電気主任技術者の選任（または外部委託の承認）が必要、に修正しました | 経済産業省「電力貯蔵装置（蓄電池）・蓄電所を設置する場合の手引き」 https://www.meti.go.jp/policy/safety_security/industrial_safety/sangyo/electric/detail/denryokucyozousouchi.html<br>e-Gov法令検索「電気事業法」 https://laws.e-gov.go.jp/law/339AC0000000170 |
| 20261224-37 | `explainer/chief-electrical-engineer` | 選任義務の対象を「自家用電気工作物（高圧以上の蓄電所が該当）」と記載<br>第三種電気主任技術者の範囲を「5万V未満（高圧6.6kV含む）」とだけ記載 | 系統に単独でつなぐ蓄電所は、低圧でも対象になる、に修正しました<br>電圧5万V未満で、出力5,000kW以上の発電所と蓄電所を除く、に修正しました | e-Gov法令検索「電気事業法」 https://laws.e-gov.go.jp/law/339AC0000000170<br>e-Gov法令検索「電気事業法施行規則」 https://laws.e-gov.go.jp/law/407M50000400077<br>経済産業省「電力貯蔵装置（蓄電池）・蓄電所を設置する場合の手引き」 https://www.meti.go.jp/policy/safety_security/industrial_safety/sangyo/electric/detail/denryokucyozousouchi.html |
| 20261224-38 | `glossary/chief-electrical-engineer` | 外部委託承認制度の要件を「受託者が経済産業大臣（または産業保安監督部長）の承認を得ている」と記載<br>第三種の範囲を「5万V未満（高圧6.6kV含む）」とだけ記載<br>外部委託の費用の相場を「10MW級：月額数十万円〜100万円程度」「50MW級：月額100万円〜数百万円」と記載 | 承認を受けるのは、委託する側の設置者、に修正しました<br>電圧5万V未満で、出力5,000kW以上の発電所と蓄電所を除く、に修正しました<br>外部委託が使えるのは出力5,000kW未満の蓄電所だけで、金額の裏づけも確認できなかったため、外しました | e-Gov法令検索「電気事業法」 https://laws.e-gov.go.jp/law/339AC0000000170<br>e-Gov法令検索「電気事業法施行規則」 https://laws.e-gov.go.jp/law/407M50000400077<br>経済産業省「電力貯蔵装置（蓄電池）・蓄電所を設置する場合の手引き」 https://www.meti.go.jp/policy/safety_security/industrial_safety/sangyo/electric/detail/denryokucyozousouchi.html |
| 20261224-39 | `glossary/external-entrustment-approval` | 委託先が「経済産業省・産業保安監督部の審査を経て承認・登録されます」とし、設置者は「委託契約締結後に産業保安監督部へ届出を行います」と記載<br>「特高・大規模設備は第一種、中規模特高・高圧大容量は第二種」の有資格者への委託が必要、と記載 | 設置者（蓄電所の持ち主）が、産業保安監督部の承認を受ける制度、に修正しました<br>蓄電所で使えるのは出力5,000kW未満で電圧7,000V以下のものだけで、特別高圧の蓄電所では使えない、に修正しました | e-Gov法令検索「電気事業法施行規則」 https://laws.e-gov.go.jp/law/407M50000400077<br>関東東北産業保安監督部「外部委託承認制度」 https://www.safety-kanto.meti.go.jp/electric/jikayou/e_gaibuitaku.html |
| 20261224-40 | `glossary/low-voltage-bess` | 「受電設備（キュービクル）や電気主任技術者選任の負担が相対的に軽く」と記載 | 系統に単独でつなぐ蓄電所は、低圧（50kW未満）でも電気事業法の「事業用電気工作物」に当たり、保安規程の届出と、電気主任技術者の選任（または外部委託の承認）が必要、に修正しました | 経済産業省「電力貯蔵装置（蓄電池）・蓄電所を設置する場合の手引き」 https://www.meti.go.jp/policy/safety_security/industrial_safety/sangyo/electric/detail/denryokucyozousouchi.html<br>e-Gov法令検索「電気事業法」 https://laws.e-gov.go.jp/law/339AC0000000170 |
| 20261224-41 | `faq/faq-lv-01` | 「受電設備や保安体制の負担も軽いのが一般的です」と回答 | 系統に単独でつなぐ蓄電所は、低圧（50kW未満）でも電気事業法の「事業用電気工作物」に当たり、保安規程の届出と、電気主任技術者の選任（または外部委託の承認）が必要、に修正しました | 経済産業省「電力貯蔵装置（蓄電池）・蓄電所を設置する場合の手引き」 https://www.meti.go.jp/policy/safety_security/industrial_safety/sangyo/electric/detail/denryokucyozousouchi.html<br>e-Gov法令検索「電気事業法」 https://laws.e-gov.go.jp/law/339AC0000000170 |

(3) ローカルと本番の確かめ・IndexNow:
- ローカル（`next start`・17:28〜17:39）: 1 回目（17:28:15）は 16 ページとも 200・14 ページは便の確かめどおり。`/explainer/chief-electrical-engineer` の `<h1>` が旧い題名、`/faq` の「保安の手続きは高圧と同じです」が 0 だった＝PATCH の直後のビルドが前の取得結果（`.next/cache/fetch-cache`）で描いた形（#116・12/24 の前の 2 便と同じ）。600 秒の後（17:37:13）に 1 回ずつ開いて作り直させ、2 回目（17:37:54〜17:39:15）は 16 ページとも便の確かめどおり（下の本番と同じ数）。
- ローカルの内部リンク: 確かめた 16 ページの `<main>` の中の内部リンク 620 本（1 回目）＋作り直した 2 ページで新しく出た 3 本（`/glossary/accident-report`・`/glossary/construction-plan-notification`・`/start/buy`）を開いた → 575 本が 200、**48 本が 404 で、全部 `/faq`**（(4) に書く。本番でも同じ 48 本が `/faq` に在り、試しに開いた 3 本は本番でも 404＝前からのもの）。
- Vercel: `323e4d1` の commit status は 17:40:05 pending → **17:51:44 success**。本番は短い間隔で見に行かず、success の後に素の URL で 1 回ずつ（5 秒おき・17:52:28〜17:53:59）:

| ページ | HTTP・x-vercel-cache・age | 結果 |
|---|---|---|
| `/lv/what-is` | 200・PRERENDER・0 | 「低圧と同じ手続きが必要」1・「高圧に比べ負担が軽いことが一般的」訂正履歴の外に 0・訂正履歴 1 |
| `/lv/regulation-subsidy` | 200・PRERENDER・0 | 「50kW未満の太陽光のような特例はありません」1・訂正履歴 1 |
| `/lv/buying-guide` | 200・PRERENDER・0 | 「低圧でも保安規程の届出と、電気主任技術者の選任（または外部委託の承認）が必要です」1・訂正履歴 1 |
| `/lv/entry-guide` | 200・PRERENDER・0 | 同じ文 1・訂正履歴 1 |
| `/lv/revenue-model` | 200・PRERENDER・0 | 「保安の監督（電気主任技術者の外部委託など。低圧でも必要）」1 |
| `/lv/invest/vs-high-voltage` | 200・PRERENDER・0 | 「低圧はこの負担が大幅に軽く」訂正履歴の外に 0・訂正履歴 1 |
| `/lv/invest/can-individuals-buy` | 200・PRERENDER・0 | 「大規模な保安体制なしで」訂正履歴の外に 0・訂正履歴 1 |
| `/lv/invest/missing-costs` | 200・PRERENDER・0 | 「保安を任せる費用」1 |
| `/lv/invest/vs-solar` | 200・PRERENDER・0 | 「保安の手続きも違います」1 |
| `/explainer/chief-electrical-engineer` | 200・PRERENDER・0 | `<h1>` が新しい題名・監修の行 1・訂正履歴 1 |
| `/glossary/chief-electrical-engineer` | 200・PRERENDER・0 | 新しい shortDef 1・訂正履歴 1 |
| `/glossary/external-entrustment-approval` | 200・PRERENDER・0 | 新しい shortDef 1・訂正履歴 1 |
| `/glossary/low-voltage-bess` | 200・PRERENDER・0 | 新しい shortDef 1・訂正履歴 1 |
| `/faq` | 200・HIT・83 | 「保安の手続きは高圧と同じです」1・訂正履歴 1（`20261224-41` 1） |
| `/corrections` | 200・PRERENDER・0 | いま 669 件（訂正 543 件・表示の停止 125 件・表示の再開 1 件）＝658 → 669 |
| `/about/supervisor` | 200・PRERENDER・0 | 監修した解説記事 8 本（`/explainer/chief-electrical-engineer` が在る） |

  数え方: `<script>` と `<!-- -->` を除き、タグを剥がした見える文字で数えた。「訂正履歴の外」は `id="correction-history"` より前。
- IndexNow（17:54:28）: 上の 16 URL（`reports/low-voltage-safety-2026-12-24.indexnow-urls.txt`）を `--urls … --apply --log=reports/low-voltage-safety-2026-12-24.indexnow.json` で 1 回。本番の鍵のファイル HTTP 200・中身一致、`1〜16 件目: HTTP 200（受理）`。鍵は先頭 4 文字だけ（`605d…`）。

(4) 申告・気づき:
- **再実行の HOLD 2（missing-costs・vs-solar）**: (1) に書いたとおり、差し込み型の op（to が from を含む）で書いた後も from が残るための判定の都合。dry run なので書いておらず、GET で新しい文が 1 回ずつなのを確かめた。次の便（解説の便・1 月 1 週）の (c) は置き換え型の op だけなので、同じことは起きないはず。道具の判定を直すかはユウに預ける。
- **ローカルの旧い中身（#116）**: 解説 1 本と `/faq`。作り直しの後は正しく、本番は Vercel のビルドで新しい中身（本番には出ていない）。
- **`/faq` の前からある 404 のリンク 48 本**（この便の変更ではない・直していない）: いくつかの答えの下の「▶ 関連用語」「▶ 関連解説」が、在らない用語・解説を指している。本番の `/faq` にも同じ 48 本が在り、`/glossary/bms`・`/explainer/bess-fire-safety`・`/glossary/fit` は本番でも 404。解説 7: `bess-business-entry-decision-tree`・`bess-fire-safety`・`bess-global-trends-2026`・`bess-pf-financing`・`multi-use-operation`・`output-control`・`site-acquisition-bess`。用語 41: `battery-cell`・`battery-degradation`・`battery-industry-associations`・`battery-module`・`battery-pack`・`battery-reuse`・`battery-second-life`・`bess`・`bess-business-entry`・`bess-community-benefit`・`bess-fire-safety`・`bess-global-trends`・`bess-insurance`・`bess-revenue-model`・`bess-subsidies`・`bms`・`carbon-neutrality-2050`・`energy-basic-plan-7`・`environmental-assessment`・`epc`・`fip`・`fit`・`grid-connection`・`grid-connection-process`・`jepx-balancing-market`・`ldes`・`lfp-battery`・`meti-bess-subsidy`・`n1-control`・`n1-control-bess`・`nca-battery`・`nmc-battery`・`non-firm-connection-bess`・`non-recourse-pf`・`o-and-m`・`pcs`・`project-irr`・`sii-bess-subsidy`・`site-acquisition-bess`・`soh`・`tokutei-orosi-kyokyu`。直すなら別の便（faq の関連の欄の PATCH か、表示側で在る slug だけ出す）。
- build の ★★★ WARN（`verify:eprx-monthly`・FY2026）は前の便と同じ外のカタログ由来で、この便と関係なし。
- 字数: `check-explainer-quality.ts` は書き直しの本文を 2521 字、書込の道具は 2514 字と数えた（数え方の違い。便の表は 2514）。
- 一時物: scratchpad（リポジトリの外）の `lv1224/` に、取得した HTML・GET の JSON・確かめの道具・ビルドのログを残した（消していない）。リポジトリ内には一時物を作っていない。
- 便に無い変更はしていない。本番の確かめは 1 ページ 1 回（`/faq` は書込の後に 1 回多く・17:36:33。404 の出どころの確かめ）と、404 の確かめの 3 URL。30 分後の確かめはユウ。

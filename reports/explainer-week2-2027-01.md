# 解説の便・1月2週 — 新しい記事 2 本・書き直し 13 本

(0) 絶対パス・時刻・HEAD・sha256:
- 開始 2026-12-25 21:46:30 JST・`C:/Users/kenji/Documents/GitHub/bess-net`・HEAD＝origin/main `c1dbb08`（227 行の週次政策の報告の commit。webhook の最後の build は 20:53:53 success）・ほかの node・tsc のプロセス 0。
- 便: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\解説の便_1月2週_POST2_PATCH13_Claude_Code投入_2026-12-24起草_ユウ.md`（12,420 バイト・最終更新 12/25 21:33）。
- `_QUEUE.md` 221 行目（GO・「EDAさんの OK の日: 2026-12-25（21:27「全てOK」＝監修シート その3。checkedOn は 2026-12-25）」）。依存の「解説の便・1月1週」は DONE（218 行・Vercel success 12/24 18:33:03）。
- sha256 先頭 16 桁（全部一致）: 便 `59876966607441dc`・差分 `5b3ae9419c6f95a8`・監修シート `e12ee98956369cd1`・`新規_bess-permits-checklist.json` `cdf7955cc066101e`・`新規_bess-offtake-agreement.json` `2d072b467f288e43`・`直し_lcoe-and-power-mix.json` `9e7350a8a2896bb0`・`直し_bess-daily-inspection-checklist.json` `b9d431ee0e06faf1`・`直し_jepx-intraday-spot-operations.json` `16219d25c3438f38`・`直し_balancing-market-practical.json` `82349afa74f9c87e`・`直し_bess-revenue-simulation.json` `2db94a502e0eb2df`・`直し_debt-service-reserve-account.json` `4dc37efd48c4b18c`・`直し_ppa-wholesale-contract.json` `31ebd169ea810de7`・`直し_round-trip-efficiency.json` `e0320c85a9793451`・`直し_cycle-vs-calendar-life.json` `6ee8c5b0523d2857`・`直し_battery-degradation-diagnostics.json` `73108077faf3102e`・`直し_redox-flow-vs-lfp.json` `514e622920f5f0f0`・`直し_lithium-cell-module-pack.json` `44755318b7b06d20`・`直し_bms-vs-ems.json` `65ba7dc31dc06009`。
- `git apply --check` ok → 当てた（6 ファイル・337 行足し・8 行消し）。監修の 15 本の checkedOn は差分のとおり `2026-12-25`（行の「OK の日」と同じ＝直していない）。訂正 11 件（20261225-01〜11）と N20 の date も `2026-12-25`。corrections は 685 → 696 件。
- 新しい 2 本の URL（`/explainer/bess-permits-checklist`・`/explainer/bess-offtake-agreement`）は POST の前に開いていない（#127）。

(1) 合格の線・形の検査・dry run・書き込み・再実行・verify・build・push・Vercel・本番の結果:
- `check-explainer-quality.ts`: 15 本とも合格の線 ok（この道具の本文の字数: bess-permits-checklist 2926・bess-offtake-agreement 2623・lcoe-and-power-mix 2506・bess-daily-inspection-checklist 1891・jepx-intraday-spot-operations 1822・balancing-market-practical 2511・bess-revenue-simulation 1803・debt-service-reserve-account 2511・ppa-wholesale-contract 1806・round-trip-efficiency 2548・cycle-vs-calendar-life 1906・battery-degradation-diagnostics 1818・redox-flow-vs-lfp 1851・lithium-cell-module-pack 2535・bms-vs-ems 2552＝便の表と同じ）。
- `--check-only`: post-explainer-json 2 本・patch-explainer-content 13 件、どちらも形の検査 ok。
- dry run（21:47:30〜）: POST 2 は「同じ slug は無い」・書き直し 13 は **HOLD 0**（止めた 0）。
- 書き込み（順は便どおり (a)→(b)）:
  - (a) POST 2（21:47:54〜21:48:04）: `bess-permits-checklist`（id `tcx_--8ibqj8`）・`bess-offtake-agreement`（id `s5eg3-ntg1t`）。category 法務 を読み戻しで確認。
  - (b) PATCH 13（21:48:04〜21:48:57）: 13 件とも読み戻し一致（送った欄は title・lead・body・sources・relatedTerms）。
  - 合計 15 件（POST 2・PATCH 13）。webhook は ON のまま（20 件まで）。
- もう一度 dry run: POST は skip 2（同じ slug が既にある）・書き直しは skip 13（もう目標どおり）・止めた 0。
- 本番に出る日は 12/25（訂正 11 件と N20 の date は `2026-12-25` のまま）。JSON 15 個を `scripts/explainers/week2-2027-01/` に写した（写しの sha256 は元と同じ）。
- `verify-corrections --strict`: 記録 696 件 ok（訂正 570・表示の停止 125・表示の再開 1）。`test-explainer-supervision`: 113 件 ok・監修した記事 35 本。`verify:site-history -- --strict`: 項目 77 件 ok（最新 2026-12-25）。`verify:next-step`: ok。
- `npm run build`（`.env.local` を読み込み・ダミーの GA の ID・ほかの node のプロセス 0）: 21:49:48〜21:55:06・BUILD EXIT 0・prebuild の verify は全部 ok（verify:corrections 696 件・verify:site-history 77 件）。`[microcms] WARN getAllNews: ページングで重複 14 件を除去／欠落 14 件（totalCount 1531・取得 1517）`＝同じ日の 20:16 に POST した週次ニュース便の 14 件の分で、ローカルの `.next/cache/fetch-cache` の新旧が混ざった形（#116・その 1 の便と同じ根・本番は Vercel のビルド）。★★★ の WARN は無し。
- `npm run type-check`: EXIT 0。
- ローカル（`next start`）の 1 回目（21:56:10〜）: 新しい 2 本（`<h1>` が題名・監修の行 1）・`/dashboard/market`（「割合は日本全体の電源構成とは違います」1・「36-38%」は訂正履歴の前に 0・訂正履歴 1・LCOE の解説へのリンク 1）・`/buyer/ppa-offtake`（オフテイク 1）・`/buyer/landowner`（許認可 1・「市街化調整区域では、市によって設置できないことがある」1）・`/buyer/new-entry`（許認可 1）・`/explainer`（新しい 2 本 1 回ずつ）・`/milestones`（先頭が「蓄電所の許認可の一覧と、オフテイク契約の解説を公開」）・`/sitemap.xml`（新しい 2 本）・`/corrections`（696 件）・`/about/supervisor`（35 本）は ok。PATCH した 13 本は全部旧い題名＝PATCH の直後のビルドが前の取得結果（`.next/cache/fetch-cache`）で描いた形（#116・1月1週の便と同じ）。
- ローカルの 2 回目: 600 秒の後（22:06:20）に 13 本を 1 回ずつ開いて作り直させ、22:06:43 からもう一度見た＝**13 本とも `<h1>` が新しい題名・監修の行 1**（新しい 2 本も同じ）。
- ローカルの内部リンク: 新しい 2 本・`/dashboard/market`・`/buyer` の 3 ページ・`/milestones`・`/about/supervisor` の `<main>` の中 167 本＋作り直した 13 本で新しく出た 85 本＝**252 本とも 200**。

- webhook のビルド（書き込み 15 件で `c1dbb08` に 15 本・21:48:07〜21:49:04 に開始）: 最初の 1 本が 21:55:56、最後の 1 本（21:49:04 開始＝最後の書き込み 21:48:57 の後）が 22:03:03 に success・間の 13 本は「Canceled from the Vercel Dashboard」。この間の本番は、新しい記事の中身はあるが、この便のコード（監修・訂正・N20 など）は入る前の形（便の手順どおりの順）。
- Vercel: `8a73174`（コード）の commit status は **22:15:45 success**（本番に出た日は 12/25＝訂正と N20 の date は直していない）。`/build-info.json` の builtAt 22:11:34。本番は短い間隔で見に行かず、success の後に素の URL で 1 回ずつ（5 秒おき・22:16:12〜22:18:42）:

| ページ | HTTP・x-vercel-cache・age | 結果 |
|---|---|---|
| `/explainer/bess-permits-checklist` | 200・PRERENDER・0 | `<h1>` が題名・監修の行 1 |
| `/explainer/bess-offtake-agreement` | 200・PRERENDER・0 | `<h1>` が題名・監修の行 1 |
| 書き直し 13 本（lcoe-and-power-mix・bess-daily-inspection-checklist・jepx-intraday-spot-operations・balancing-market-practical・bess-revenue-simulation・debt-service-reserve-account・ppa-wholesale-contract・round-trip-efficiency・cycle-vs-calendar-life・battery-degradation-diagnostics・redox-flow-vs-lfp・lithium-cell-module-pack・bms-vs-ems） | 13 本とも 200・PRERENDER・0 | 13 本とも `<h1>` が新しい題名・監修の行 1・訂正履歴 1 |
| `/dashboard/market` | 200・PRERENDER・0 | 「割合は日本全体の電源構成とは違います」1・「36-38%」は訂正履歴のほかに 0（訂正履歴の中の「直す前」に 1）・訂正履歴 1・LCOE の解説へのリンク 1 |
| `/buyer/ppa-offtake` | 200・PRERENDER・0 | オフテイク契約の記事へのリンク 1 |
| `/buyer/landowner` | 200・PRERENDER・0 | 許認可の記事へのリンク 1・「市街化調整区域では、市によって設置できないことがある」1 |
| `/buyer/new-entry` | 200・PRERENDER・0 | 許認可の記事へのリンク 1 |
| `/explainer` | 200・PRERENDER・0 | 新しい 2 本が一覧に 1 回ずつ |
| `/milestones` | 200・PRERENDER・0 | 先頭（年の見出しの次）が「蓄電所の許認可の一覧と、オフテイク契約の解説を公開」 |
| `/sitemap.xml` | 200・PRERENDER・0 | 新しい 2 本 1 回ずつ |
| `/corrections` | 200・PRERENDER・0 | いま 696 件（訂正 570 件・表示の停止 125 件・表示の再開 1 件）＝685 → 696 |
| `/about/supervisor` | 200・PRERENDER・0 | 監修した解説記事 35 本 |

  数え方: `<script>` と `<!-- -->` を除き、タグを剥がした見える文字で数えた。「訂正履歴のほか」は `id="correction-history"` より前。
  - 足した訂正 11 件は、どれも該当のページの訂正履歴の中に「直した後」の文の頭と「2026年12月25日」が 1 回ずつ出ている（取ったページで照らした）。
- IndexNow（22:19:10）: 23 URL（新しい 2 本・書き直し 13 本・`/explainer`・`/dashboard/market`・`/buyer/ppa-offtake`・`/buyer/landowner`・`/buyer/new-entry`・`/milestones`・`/corrections`・`/about/supervisor`。`reports/explainer-week2-2027-01.indexnow-urls.txt`）を `--urls … --apply --log=reports/explainer-week2-2027-01.indexnow.json` で 1 回。本番の鍵のファイル HTTP 200・中身一致、`1〜23 件目: HTTP 200（受理）`。鍵は先頭 4 文字だけ（`605d…`）。

## (2) 訂正の一覧

| id | ページ | 直す前 | 直した後 | 根拠 |
|---|---|---|---|---|
| 20261225-01 | `explainer/lcoe-and-power-mix` | 日本の電源構成を「火力：73.7%（最大）」「太陽光：4.1%」「陸上風力：1.3%」とし、陸上風力と太陽光の合計は「わずか数%」、火力は「7割超」と記載 | この割合は、電気事業者から報告のあった発電所だけの統計で、家の屋根の太陽光や自家発電などが入っていませんでした。火力の割合には、別の行のバイオマスも含まれていました。日本全体の割合（2025年度の速報で火力66.4%・再生可能エネルギー23.8%・原子力9.8%、2024年度の速報で太陽光9.9%・風力1.2%）に書き直しました | 経済産業省「令和7年度（2025年度）エネルギー需給実績（速報）を取りまとめました（2026年12月18日）」 https://www.meti.go.jp/press/2026/12/20261218001.html<br>資源エネルギー庁「分散型エネルギーを取り巻く状況と在り方について（2025年12月19日・2024年度の電源構成）」 https://www.meti.go.jp/shingikai/enecho/denryoku_gas/jisedai_kiban/distributed_energy_wg/pdf/001_03_00.pdf<br>資源エネルギー庁「電力調査統計」 https://www.enecho.meti.go.jp/statistics/electric_power/ep002/ |
| 20261225-02 | `/dashboard/market` | 電源別の発電量と再エネ比率を日本国内のものとして説明し、「エネルギー基本計画 2030 年再エネ比率 36-38% 目標との比較が可能」と記載 | 電気事業者から報告のあった発電所の分だけで、日本全体の割合とは数え方が違う、という説明に修正し、国の目標と比べられるという記述を外しました | 資源エネルギー庁「電力調査統計」 https://www.enecho.meti.go.jp/statistics/electric_power/ep002/<br>経済産業省「令和7年度（2025年度）エネルギー需給実績（速報）を取りまとめました（2026年12月18日）」 https://www.meti.go.jp/press/2026/12/20261218001.html |
| 20261225-03 | `explainer/jepx-intraday-spot-operations` | 「時間前市場:実需給前1時間まで」とは別に、「当日市場:実需給1時間後まで」という市場があると記載<br>AIの予測で「従来比10〜20%収益向上」と、出典なしで記載 | 当日市場は時間前市場の別の呼び方で、売り買いできるのは受け渡しの1時間前まで、に修正しました<br>裏づけとなる資料を確認できなかったため、外しました | 日本卸電力取引所（JEPX）「取引規程・取引概要」 https://www.jepx.jp/ |
| 20261225-04 | `explainer/bess-daily-inspection-checklist` | 「日常点検記録は最低5年保存（電気事業法）」と記載<br>現場の巡視を「週次〜月次」とするのが標準と、出典なしで記載<br>保守の会社の名前の一覧を、出典なしで記載 | 日常の点検の記録を残す年数は、持ち主が保安規程で決める、に修正しました<br>間隔は保安規程で決め、外部に委託する場合は国の最低の頻度（蓄電所の設備は6か月に1回以上など）がある、に修正しました<br>会社の一覧は、裏づけを確認できなかったため外しました | e-Gov法令検索「電気事業法施行規則（第50条）」 https://laws.e-gov.go.jp/law/407M50000400077<br>関東東北産業保安監督部「平成15年経済産業省告示第249号（点検の頻度）の掲載資料」 https://www.safety-kanto.meti.go.jp/electric/data/seminar/r6fy_01.pdf |
| 20261225-05 | `explainer/cycle-vs-calendar-life` | 「LFP：4,000〜8,000サイクル」「LFP：15〜25年」「20〜80%中間帯活用で劣化半減」などを、根拠を示さずに記載<br>出典に「IEEE 1188」を記載 | 米国の国立研究所と科学技術振興機構が公表した値（使う深さごとの回数、LFPのカレンダー寿命16年など）に差し替えました<br>鉛蓄電池の保守の規格で、リチウムイオン電池の寿命の出典にはならないため、外しました | 米国パシフィック・ノースウェスト国立研究所「2022 Grid Energy Storage Technology Cost and Performance Assessment（2022年8月）」 https://www.pnnl.gov/sites/default/files/media/file/ESGC%20Cost%20Performance%20Report%202022%20PNNL-33283.pdf<br>科学技術振興機構 低炭素社会戦略センター「リチウムイオン電池の劣化挙動調査（2020年3月）」 https://www.jst.go.jp/lcs/pdf/fy2019-sr-01-gaiyou.pdf<br>欧州委員会 共同研究センター「IEEE 1188（制御弁式の鉛蓄電池の保守の推奨方法）の概要」 https://ses.jrc.ec.europa.eu/eirie/en/taxonomy/term/1329 |
| 20261225-06 | `explainer/round-trip-efficiency` | 「レドックスフロー：70〜80%」など、電池ごとの効率を、根拠を示さずに記載<br>効率90%と87%の差を「年間収益差約30〜50万円/MWh」と、計算の条件を示さずに記載 | 公表された値（レドックスフロー電池は62〜72%、リチウムイオン電池は設備の全体で80%以上など）に差し替えました<br>条件を示した計算（充電の電気代の差）に差し替えました | 科学技術振興機構 低炭素社会戦略センター「蓄電池システム（Vol.7）（2020年1月）」 https://www.jst.go.jp/lcs/pdf/fy2019-pp-01.pdf<br>経済産業省（三菱総合研究所）「定置用蓄電システム普及拡大検討会の資料（2025年3月7日）」 https://www.meti.go.jp/shingikai/energy_environment/storage_system/pdf/20250307_1.pdf |
| 20261225-07 | `explainer/lithium-cell-module-pack` | セルの容量を「3〜300Ah」と記載 | 系統用のコンテナでは314Ahのセルが広く使われているため、公表された製品の仕様（314Ah・1,331.2V・約5,016kWh）にもとづく説明に差し替えました | Suntech Power「STE-5ML-DC Liquid-cooled Battery Container（製品仕様）」 https://www.suntech-power.com/download/STE-5ML-DC_EN.pdf<br>HiTHIUM（米国アンドーバー町の掲載）「∞ BLOCK 5.015 MWh（製品仕様）」 https://www.andoverma.gov/DocumentCenter/View/17673/Battery-Storage-System-Data-Sheet |
| 20261225-08 | `explainer/redox-flow-vs-lfp` | LFPの電池を供給する会社の例に「東芝(SCiBはLTO)」を記載<br>LFPの寿命を「6,000〜8,000サイクル」と、使う深さを示さずに記載 | 東芝のSCiBは負極にチタン酸リチウムを使う別の種類の電池のため、外しました<br>使う深さごとの回数（80%の深さで2,400回、60%の深さで8,000回）に差し替えました | 東芝「SCiBとは」 https://www.global.toshiba/jp/products-solutions/battery/scib/about-scib/about.html<br>米国パシフィック・ノースウェスト国立研究所「2022 Grid Energy Storage Technology Cost and Performance Assessment（2022年8月）」 https://www.pnnl.gov/sites/default/files/media/file/ESGC%20Cost%20Performance%20Report%202022%20PNNL-33283.pdf<br>住友電気工業「レドックスフロー電池」 https://sumitomoelectric.com/jp/products/redox |
| 20261225-09 | `explainer/battery-degradation-diagnostics` | SOHの測定方法は「IEC 61960、UL 1973等で規定されている」と記載<br>「SOC範囲を意図的に60〜80%に絞る」運用が一般化しつつある、損害保険会社が性能劣化保険の商品化を検討、電池メーカーがSOHの保証を10年から15年へ長期化、などと記載 | IEC 61960は携帯機器用のリチウム電池の規格のため、外しました<br>裏づけとなる資料を確認できなかったため、外しました | 国際電気標準会議（IEC）「IEC 61960-3:2017」 https://webstore.iec.ch/publication/29603<br>米国サンディア国立研究所「Energy Storage Handbook 第15章 Energy Storage Management Systems」 https://www.sandia.gov/app/uploads/sites/163/2023/01/ESHB2020_Ch15_ESMS_Nguyen.pdf |
| 20261225-10 | `explainer/debt-service-reserve-account` | 積立の水準を「高リスク案件：12か月分」「多市場参加：6〜9か月分」「単一市場依存：9〜12か月分」と、根拠を示さずに記載 | 6か月分か12か月分とすることが多く、銀行との契約で決める、に修正しました | 環境省「地域における再生可能エネルギー事業の事業性評価等に関する手引き（金融機関向け）Ver4.1」 https://www.env.go.jp/policy/%EF%BC%88%E5%A4%AA%E9%99%BD%E5%85%89%EF%BC%89ver4.1_%E7%A2%BA%E5%AE%9A%E7%89%88.pdf<br>Forvis Mazars「Debt service reserve account (DSRA)」 https://financialmodelling.forvismazars.com/resources/debt-service-reserve-account-dsra/ |
| 20261225-11 | `explainer/ppa-wholesale-contract` | 「蓄電所の電力売買は主に2類型」とし、需要家と直接結ぶコーポレートPPAと、卸供給契約を記載 | PPAは発電した電気の契約で、蓄電所では、充電する電気を買う契約と、放電した電気を売る契約が別々に要る、に書き直しました | 環境省・みずほリサーチ＆テクノロジーズ「オフサイトコーポレートPPAについて（2026年3月更新）」 https://www.env.go.jp/content/000392101.pdf<br>一般社団法人 電力需給調整力取引所「揚水発電設備または蓄電池設備を用いて需給調整市場に参入する場合の取扱いガイド（第3版）」 https://www.eprx.or.jp/outline/docs/yousuichikudenchi_guide_260314_261222corrected.pdf |

## (3) 申告・気づき（CC）
- HOLD は 0（便の見込みどおり）。便に無い変更は無い（JSON の写し 15 個は便の手順 5 のとおり）。
- ローカルの旧い中身（#116）: PATCH した 13 本。600 秒の後の作り直しで正しくなり、本番は Vercel のビルドで新しい中身。ビルドのログの `getAllNews` の重複・欠落 14 件も同じ根（同じ日の週次ニュース便の 14 件）。
- **一時物の置き場所の誤り**: JSON の写しの sha256 を比べるとき、比べる一覧 2 つ（`/tmp/a.txt`・`/tmp/b.txt`＝16 桁の値の並びだけ）を scratchpad ではなく Git Bash の `/tmp`（リポジトリの外）に書いた。消していない。
- ほかの一時物: scratchpad（リポジトリの外）の `wk0102/` に、合格の線・dry run・書き込みのログ・ビルドのログ・確かめの道具（`check_w2.py`）・ローカルと本番の取得物・内部リンクの結果を残した（消していない）。
- 新しい 2 本の URL は POST の前に開いていない（#127）。本番の確かめは 1 ページ 1 回。30 分後の確かめはユウ。

# 半期更新（海外5市場・よくある質問）の報告（2026-12・下書き）

(0) 開始の時刻・HEAD・sha256・Vercel

- 開始: 2027-01-01 10:50:32（JST）。今日（JST）は 2027-01-01＝便の日付どおり（手で替えた日付 0）。
- HEAD `bf21ca2`（origin/main と同じ）。便 `半期更新便_海外5市場とFAQ_PATCH6_POST4_作り直し_Claude_Code投入_2027-01-01_ユウ.md` の sha256 先頭 16 桁 `7fc419b616b782c3`（11,007 バイト）・差分 `…差分_作り直し_2027-01-01_ユウ.patch` は `d1dca9c2ffd6494e`（107,362 バイト）＝どちらも `_QUEUE.md` の記載と同じ。
- `git apply --check` 通過 → 当てた（12 ファイル・799 行足し・137 行削り）。差分の中の日付・id・本文は手で書き換えていない。
- commit `6ee3b4a`（12 ファイル）→ push 11:01:58 → Vercel `npAiZo`（GitHub の commit の状態: pending 11:02:00 → success 11:09:16）。
- microCMS の書込（11:10:58〜11:11:44）のあとの自動の build は**起きなかった**（(4) の 1）。最後の build は `npAiZo`。

(1) 検査・build・microCMS の出力

- 出典の URL（`global-markets.ts` の sources 28 本＋FAQ の JSON の sourceUrl 7 本＝35 本・重なり 1〔SEIA〕で 34 本）を素の curl で 1 回ずつ（3 秒おき・10:51〜10:53）:
  - 200: 30 本。**404・410: 0 本**。
  - 403（読めなかった・ほかの取り方はしていない）: `asl.org.au/tenders/cis-tender-8-nem-dispatchable`・`seia.org/news/u-s-exceeds-200-gwh-of-energy-storage-capacity/`・`aemo.com.au/energy-systems/major-publications/integrated-system-plan-isp`。
  - 500: SolarPower Europe の 2026年1月28日の発表（`…/new-report-eu-installs-27-1-g-wh-of-new-batteries-in-2025-…`・本文 100 バイトの JSON）＝便のとおり、そのまま進めた（ユウが後日もう一度見る）。
  - 便の「12/31 に 200 以外」の一覧との違い: AEMO の PDF（`qed-q3-2026.pdf`）は今回 200（3,897,853 バイト・application/pdf）で、403 だったのは AEMO の ISP のページ（HTML）のほう。
  - FlexGen の URL は 1 回の転送のあと 200（転送先は `/resource/press-release/…-powin-assets-acquisition`）。
- 容量市場の約定結果（対象実需給年度：2030年度）: OCCTO の「容量市場メインオークション約定結果」のページ（`https://www.occto.or.jp/capacity-market/yoryoshijyo/main/data/`・200・10:5x）に載っているのは対象実需給年度 2029年度まで＝まだ公表されていない → `faq-seido-17` も POST した（`--orders` は付けていない）。
- `npx tsx scripts/patch-faq-glossary.ts scripts/faq/semiannual-2026-12-patch.json --check-only` → 6 件・ok 形の検査。
- `npx tsx scripts/verify-corrections.ts --strict` → 記録 732 件（訂正 605・表示の停止 126・表示の再開 1）・ok。
- `npm run build`（`.env.local` をシェルに読み込み・`NEXT_PUBLIC_GA_ID=G-TEST000000`）: 10:54:32〜10:59:47・`BUILD EXIT=0`。警告は `verify:eic-license` のいつもの 1 行（「警告のみ・ビルドは止めない」・中身は全部 ok）だけ。`/global`・`/global/{au,cn,eu,in,us}`・`/reports/2026`・`/industry`・`/faq`・`/corrections` は ○（静的）。
- `npm run type-check`（`tsc --noEmit`）: exit 0。
- microCMS faq（Vercel success の後。`.env.local` をシェルに読み込むだけ）:
  - 書く前の確かめ: カテゴリ「制度」は、今の `faq-seido-01`〜`13` の 13 件すべてに入っている値（#106 の選択肢の実在）。
  - PATCH の dry run（11:10:22）: 6 件とも差分あり・書いた 0・skip 0・HOLD 0（`faq-hojokin-02` answer 473→495 字／`-11` answer 564→604 字／`-12` answer 335→379 字・sourceUrl 33→66 字／`faq-lv-02` answer 313→314 字／`faq-sonota-04` question 20→30 字・answer 428→471 字・sourceUrl 37→69 字／`-11` answer 409→431 字・sourceUrl 107→192 字）。
  - POST の dry run（11:10:31）: POST 4・skip 0・中止 0・失敗 0・生の文字列の不一致 0。
  - PATCH `--apply`（11:10:58〜11:11:25）: 書いた 6・skip 0・HOLD 0。6 件とも「読み戻しで確認」。
  - POST `--apply --log=reports/semiannual-global-faq-2026-12.post-log.json`（11:11:33〜11:11:44）: POST 4・skip 0・中止 0・失敗 0。GET で全 field 一致＝`faq-seido-14`（id `fyjhct0tv`・8 field）・`-15`（`t1uxhosip`・8）・`-16`（`saoc8_16mkp6`・7）・`-17`（`2x98rl5ibxa`・7）。カテゴリ（制度）も GET で一致（空で保存されていない）。
  - もう一度の dry run（11:11:54）: PATCH は skip 6（もう目標どおり）・POST は skip 4（既存あり）。
  - faq の件数 62 → 66（API の totalCount）。microCMS への書込は計 10 回（PATCH 6・POST 4）。DELETE・PUT 0。webhook は触っていない。

(2) 直した所

- `/global` と5つの市場のページ・`/reports/2026`・`/industry` の1文。根拠は `src/data/global-markets.ts` の sources と、訂正履歴 `20270101-01`〜`20270101-08`。
- よくある質問: PATCH 6・POST 4（中身は `scripts/faq/semiannual-2026-12-patch.json`・`scripts/faq/semiannual-2026-12-post.json`）。

(3) ローカルと本番の確かめ・IndexNow

- ローカル（`next start -p 3111`・素の URL・見える文字〔script・style・`<!-- -->` を外す〕で数える。「無い語」は訂正履歴の枠より前で数える）:
  - `/global`: 「77.3GWh」4・「435GWh（167GW）」1・「708GWh」1・「35GW＋5GW」1。「約20倍」「約50倍」「CAGR」0。
  - `/global/us`: 「200GWh超」3・「2026年11月の公表で」1・「FlexGen」7。`/global/eu`: 「16GWh」3・「11,382」2・「7.65GW」2。`/global/cn`: 「300GW」5。`/global/in`: 「14,500 crore」4・「10.14GWh」4。`/global/au`: 「2026年6月25日」5・「2.3%」3・「新しい揚水」3。5 ページとも「CAGR」0。
  - `/reports/2026`: 「1,730」「2030予測」「CAGR」0（「1,730」はページ全体で 1＝訂正履歴の枠の中だけ）。`/industry`: 新しい説明文 1・旧い「2025累積〜2030予測」0。
  - `/corrections`: 732 件・2027年1月1日の記録 8 件。
  - `/faq`: まだ 62 問・旧い答え（ローカルの build は microCMS の書込の前なので、想定どおり）。
  - 見た目（内蔵ブラウザ・幅 390 と 1280）:
    - `/global` の表: 幅 390 で表は 342px に収まり、ページは横にはみ出さない（表の外枠は overflow-x auto）。幅 1280 も崩れなし。
    - `/global/us`（出典 6 件）・`/global/eu`（出典 9 件）: 出典の長い題名は折り返す（はみ出す項目 0・ページ幅 390 のまま）。
    - `/reports/2026` の海外比較: 表は幅 390 で 342px に収まる・5 行。本文は「合計や倍率は出していません」の形。幅 1280 も崩れなし。
    - `/corrections`: 幅 390 ではみ出しなし。2027年1月1日の 8 件が出る。
- 本番（素の URL・1 回ずつ 5 秒おき・11:23:28〜11:24:24・最後の build `npAiZo` の success の後）:

| ページ | HTTP | x-vercel-cache | age | 結果 |
|---|---|---|---|---|
| `/global` | 200 | PRERENDER | 0 | 「77.3GWh」4・「435GWh（167GW）」1・「708GWh」1・「35GW＋5GW」1／「約20倍」「約50倍」「CAGR」0 |
| `/global/us` | 200 | PRERENDER | 0 | 「200GWh超」3・「2026年11月の公表で」1・「FlexGen」7 |
| `/global/eu` | 200 | PRERENDER | 0 | 「16GWh」3・「11,382」2・「7.65GW」2 |
| `/global/cn` | 200 | PRERENDER | 0 | 「300GW」5 |
| `/global/in` | 200 | PRERENDER | 0 | 「14,500 crore」4・「10.14GWh」4 |
| `/global/au` | 200 | PRERENDER | 0 | 「2026年6月25日」5・「2.3%」3・「新しい揚水」3 |
| `/reports/2026` | 200 | PRERENDER | 0 | 「1,730」は訂正履歴の枠より前に 0（全体で 1） |
| `/faq` | 200 | HIT | 118 | 66 問（FAQPage の mainEntity 66・62 → 66）。新しい 4 問の質問が各 1。「20万t以上」4・「2027年1月上旬の予定」2・「引き下げられました」1 |
| `/corrections` | 200 | PRERENDER | 0 | 732 件・2027年1月1日の記録 8 件 |
| `/industry` | 200 | PRERENDER | 0 | 新しい説明文 1・旧い文 0 |

  - `/faq` の全文照合（空白をすべて除いて比べる）: 送った answer 10 本（PATCH 6・POST 4）が各 1 回・送った question 5 本（`faq-sonota-04` と新しい 4 問）が各 1 回＝10/10 一致。旧い文は、訂正履歴の枠より前に「会員であることが応募要件として求められます」0（枠の中の before に 1）・「引き下げられます（」0・「2027年1月上旬以降」0。
  - `/faq` は HIT・age 118＝11:22 ごろに再生成された中身（revalidate 600）で、旧い中身は 0。
- IndexNow（11:25:08）: 9 URL（`reports/semiannual-global-faq-2026-12.indexnow-urls.txt`）を dry run → `--urls … --apply --log=reports/semiannual-global-faq-2026-12.indexnow.json` で 1 回。本番の鍵のファイル HTTP 200・中身一致・鍵 605d…・1〜9 件目 HTTP 200（受理）。
- builtAt の 40 分後の本番の確かめはユウ（CC は待っていない）。

(4) 申告・気づき・HOLD

1. **microCMS faq の書込（10 回）のあと、自動の build が起きなかった**: 書込の後、GitHub の commit の状態（`6ee3b4a`）に新しい build は 0（11:12:57〜11:26:07 に 1 分おきに 14 回見た。見張りは 11:26 に止めた）、`vercel ls`（11:21）でも直近 20 分の deploy は push の 1 本（`npAiZo`）だけ。12/24 のよくある質問の直しの便（`reports/fix-faq-2026-12-24.md` の (3)）でも「よくある質問〔faq〕の PATCH 13 で増えたビルドは見えなかった」＝faq の API には webhook が無いとみられる（管理画面は見ていない）。
   - `/faq` は revalidate 600 の ISR で、本番は 11:24 の時点で新しい中身（上の表）。
   - 用語集のページの「関連するよくある質問」はビルド時の `glossary-faq-index`（`getAllFaq`）から作るので、新しい 4 問が載るのは次の build から。この報告の push の build がそれに当たる（ほかの build は足していない）。
2. 出典の URL の 200 以外は 4 本（403 が 3・500 が 1）。404・410 は 0 で、止めていない。便の一覧と違ったのは AEMO の 1 点（(1) のとおり）。
3. FlexGen の出典の URL は、先方で新しい URL へ 1 回転送される（200）。`global-markets.ts` の URL はそのまま（差分を手で書き換えない）。直すかはユウの判断。
4. **`/reports/2026` は幅 390 で横にはみ出す（ページ幅 863px）**: はみ出すのは「2. 市場概況」の段落・「3. 政策・制度」の段落・出典の一覧で、折り返されない長い文字列による。この便の差分（海外比較の表と「8. 海外比較」の文）はどれも幅に収まる＝この便の前からのもの。直していない。
5. `/global` の表は幅 390 で、「詳細」の列（「詳細を見る →」）が 1〜2 字ずつ折り返して縦に長い。はみ出しはない。直していない。
6. 一時物はリポジトリの外の scratchpad `sa0101` に置いたまま（URL の一覧・curl の結果と取得物・build のログ・dry run と本実行の出力・ローカルと本番の HTML・照合の Python・待ちのログ）。消していない。rm・Remove-Item は使っていない。ローカルのサーバー（3111）は止めた。内蔵ブラウザの幅の指定は戻した。
7. HOLD・中止: 0。

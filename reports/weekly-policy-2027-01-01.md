# 週次政策 1/1 — policy-events POST 2・PATCH 2 の報告（CC・`_QUEUE.md` 245 行）

## (0) 読んだ原稿

- 原稿: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\週次政策_policy-calendar投入_2027-01-01.md`（最終更新 2027-01-01 16:33・53,321 バイト・sha256 の先頭 16 桁 `44de8bbd41ff87b5`＝`_QUEUE.md` と一致）
- 値の正: 同フォルダの `週次政策_policy-calendar投入_2027-01-01.data.json`（最終更新 2027-01-01 16:33・18,544 バイト・sha256 の先頭 16 桁 **`6787051336f78719`**＝原稿の値と一致）。post[] 2 件（① `optional: false`・② `optional: true`）・patch[] 2 件（どちらも `required: true`）。リポに `reports/weekly-policy-2027-01-01.data.json` として写した（値は変えていない・写しの sha256 も同じ）。リポ直下の `bess-net\03_5月13日朝_実行` ではなく OneDrive の正本を読んだ。
- GO: `_QUEUE.md` 245 行（READY: ユウ 1/1 18:57・GO: EDAさん 1/1 21:06「GOしてください」＝4 本まとめての GO・政策の PATCH 2 の事前承認を含む・**任意の ② は入れる**）。GO の行は 245〜248 の 4 本で、一番上の本便から 1 本ずつ進める（同時に走らせていない）。
- 実行開始: **2027-01-01 22:22 JST**・main の HEAD **`c55dcdf`**（= origin/main）。webhook は止めていない（書込 4 件）。
- 道具: `scripts/post-policy-events-2027-01-01.ts`（新規・`scripts/post-policy-events-2026-12-26.ts` の写し）。既定 dry run・本実行は `--apply`。12/26 からの変更は 3 つだけ:
  1. 既定のデータの場所を `reports/weekly-policy-2027-01-01.data.json` に。
  2. 重複の語の組をこの便の 2 slug に（JSON の `_dupCheck` と同じ語）: ① sourceUrl に「access_toukei_2026_261228」、または title に「系統アクセス業務」＋「2026年7月～9月」／② sourceUrl に「014297」、または title に「非効率石炭火力」＋「2027年度」。
  3. ログの見出しと説明のコメント。
  - PATCH B の `set`（status・sourceUrl）: 12/26 の道具は `set` の各キーをそのまま PATCH の本文に入れる作りで、期待値の照合も「sourceUrl が期待値か、すでに set の値」を見る＝広げる所は無かった（dry run で sourceUrl が送る欄に入ることを確かめた）。
  - `npm run type-check` PASS。
- **経産省の一次は CC では確かめていない**（PATCH B の `015.html`・開催案内・WG の一覧、② の「今後の供給力確保について」）。原稿 §3・§2 の、ユウが 1/1 16:2x〜16:3x に内蔵ブラウザで読んだ逐語を正とした。

## (1) 確かめ

1. **一次の取り直し**（素の curl・UA なし・1 本ずつ・2 秒あけ・22:23:37〜22:25:2x JST・一時物は scratchpad `wp0101\primary\`）:
   - OCCTO ① `news/access_toukei_2026_261228_access_toukei_1.html`: HTTP 200・40,101 バイト・転送 0。PDF `assets/news/261228_access_toukei.pdf`: HTTP 200・1,213,518 バイト・22 ページ（sha256 の先頭 16 桁 `86febe350b4f4de1`）。
   - OCCTO ② `news/014297.html`: HTTP 200・40,618 バイト・転送 0。
   - e-Gov A: GET `/pcm/`（404・SESSION cookie あり）→ POST `/pcm/1040?CLASSNAME=PCM1040&id=620340012&Mode=1`: HTTP 200・17,967 バイト。結果の PDF `/pcm/download?seqNo=0000326828`（Referer に結果公示のページ）: HTTP 200・879,333 バイト・37 ページ（sha256 の先頭 16 桁 `fe4bf64ded6a36fc`）。
2. **一次照合**（「」の中の文字列と数字を機械で照らした。空白を除いて比べた）:
   - ①: 「」6 つすべて在る（題名・業務規程の 1 文・PDF の題名・対象の 1 文・「東京ＰＧは大幅に増加している」・「電源種別毎の受付件数は、全体的に蓄電池の比率が高い。」〔PDF に 2 回＝2.2.2 と 2.3.2〕）。「更新日：2026年12月28日」・分類「情報提供・周知」「系統アクセス・系統利用」・PDF のリンク文字「…（2026年7月～2026年9月の受付・回答分）(1185KB)」も在る。表の値は行ごとに読んで合った: 表1 合計 14,970／11,204・表2 合計 7,259／5,730（広域機関 31／26）・表5 合計 40 → 38（▲2）・表6 合計 1,310／1,384（東京ＰＧ 344／723）・表12 蓄電池 9,544／24,880／11,199（合計の 2026年度4～9月 12,631）・表14 蓄電池 1,016／3,881／2,366（合計 2,916）。
     - 申告: **この PDF は pdftotext（Xpdf 4.00）では和文が取れず数字だけが出た**。pdfplumber と pdfium（pypdfium2）の 2 通りで和文を取り、両方で照らした。
   - ②: 「」4 つ在る（題名〔全角空白〕・本文 2 文・参考のリンク文字）。「更新日：2026年12月28日」「掲載開始日：2026年12月28日」・href の `stable_power_supply_wg/pdf/009_03_00.pdf` も在る。残る「今後の供給力確保について」は経産省のページの文字＝取りに行っていない（上の (0)）。
   - A: 置換後の文の「」14 個がすべて e-Gov のページか結果の PDF に在る（「有」「意見公募結果」・PDF の題名・「令和８年１０月６日（火）～令和８年１１月６日（金）」・「１４１件」と※の 1 文・「意見募集を実施した際の案文からの変更点」・別紙２の旧→新 3 組〔「ＩＰ」の全角を含む〕）。e-Gov のページで「結果の公示日 2026年12月28日」「提出意見数 141」「提出意見を踏まえた案の修正の有無 有」「結果・理由等 意見公募結果」「問合せ先 … 資源エネルギー庁 電力・ガス事業部 電力基盤整備課」・案の公示日 2026年10月6日・受付締切 2026年11月6日23時59分。PDF の 1 ページ目に「令和８年１２月２８日」「経済産業省 資源エネルギー庁 電力・ガス事業部」「３．提出意見数」「別紙１をご参照ください」「別紙２をご参照ください」。別紙１の考え方（「特別高圧及び高圧区分に連系される場合は、2027年4月1日から対象となります」「契約申込みの受付が完了した案件については、本要件を遡及適用しないこととしています」「広域機関のグリッドコード検討会にて議論することとしており」）も在る。PDF の課名は「電力整備基盤課」（原稿の備考のとおり。本文は e-Gov の表記）。
     - 申告: この PDF の抽出文は「用」「日」「行」などが康熙部首の字（⽤ U+2F64 ほか）で出る。別紙１の 3 文は NFKC で正規化して照らした（「」の中の 14 個は正規化なしで一致）。
3. **事前の重複確認**（#87・全件 GET）: policy-events **全 180 件（kind 未設定 131・業界 49）**＝原稿の見込み（12/26 追い便の後 179 ＋ 12/28 のセミナー案内便の POST 1）どおり。
   - POST の 2 slug は 0 件。① sourceUrl に「access_toukei_2026_261228」0 件・title に「系統アクセス業務」＋「2026年7月～9月」0 件／② sourceUrl に「014297」0 件・title に「非効率石炭火力」＋「2027年度」0 件。
   - PATCH の 2 件: slug から解決した id は原稿の id と一致（A `xr9b7urq09`・B `6116jbfly`）。updatedAt（A 2026-11-13T06:49:21.967Z・B 2026-12-25T11:45:04.400Z）・status（A 終了・B 予定）・sourceUrl・description の文字数（A 575・B 492）が原稿の expected と一致（中止 0）。置換元はどちらも description にちょうど 1 回。
4. **select の実在**（#106）: eventType「公表」・status「終了」・category「公表」「容量市場」は v4 スキーマの選択肢に実在・配列。kind・relatedTopics・eventTopics は []。endDate・registrationDeadline・venue・location は送っていない。POST で送る欄は 12（`_no`・`_importance`・`optional`・`_dupCheck` は送らない）。
5. **dry run**（22:26:04）: POST 2・PATCH 2・skip 0・中止 0・失敗 0。
   - PATCH A: 送る欄は description だけ（575 → **1,342** 字＝原稿の `_afterLen`）。
   - PATCH B: 送る欄は status（予定 → 終了）・sourceUrl（開催案内 `20261228_1k.html` → WG のページ `smart_power_grid_wg/015.html`）・description（492 → **639** 字＝原稿の `_afterLen`）。title は送っていない。
   - 置換後の全文は、A・B とも原稿の `_afterDescription` と**全文一致**。POST の 12 欄も JSON と一致。

## (2) 書込

- **本実行**（22:26:40〜22:26:52 JST）:
  - **POST 2**: 2 件とも **全 12 field が送信値と一致**（#106）。① `occto-keitou-access-gyoumu-jouhou-kouhyou-2026q2-2026-12` → id **`qres52yxs`**（publishedAt 2027-01-01T13:26:44.285Z）・② `occto-capacity-hikouritsu-sekitan-kadou-yokusei-fy2027-2026-12` → id **`5jbd_jd0e`**（13:26:46.125Z）。
  - **PATCH 2**: 2 件とも「送った field が送信値と一致・送っていない field の変化 0」（#106・#122）。A は description（575 → 1,342 字）、B は status（予定 → 終了）・sourceUrl（→ `015.html`）・description（492 → 639 字）。
  - 後の件数: **全 182 件（kind 未設定 133・業界 49）**（180 → 182＝原稿の期待どおり）。
- POST 2 件・PATCH 2 件・skip 0・中止 0・失敗 0。
- **冪等の確かめ**（dry run で再実行）: POST 0・PATCH 0・**skip 4**（POST 2 は slug 既存・PATCH 2 は全項目が適用済み）・中止 0。
- 記録: `reports/weekly-policy-2027-01-01.dry.json`・`.apply.json`（PATCH は送った欄の before と after）・`.rerun.json`。microCMS の呼び出しは本実行で GET 14・POST 2・PATCH 2。

## (3) 原稿からの変更点

**なし**（POST 2 件・PATCH 2 件とも JSON のまま送る。任意の ② は GO のとおり入れた）。

## (4) 本番の確認

- **webhook のビルド**（GitHub の commit status・`c55dcdf`）: 書込 4 件に応じて 4 本（`EDS1hW` 22:26:54・`84YQ98` 22:26:55・`7idFsg` 22:26:57・`Cthnge` 22:26:59 開始）。**最後に始まった `Cthnge`（PATCH B の 22:26:52 の後に開始）が 22:41:02 に success**、間の 2 本は同じ時刻に failure（Canceled＝いつもどおり）。最初の `EDS1hW` は 22:33:59 に success（キャンセルされずに完走した。どのビルドも同じ commit を作るので、最後のビルドが出れば中身は同じ）。待つ間は本番を見に行っていない。`/build-info.json` の builtAt は **2027-01-01T22:36:52+09:00**。
- **`/policy-calendar`**（素の URL・クエリ無し・1 回・22:41:25）: HTTP 200・x-vercel-cache **PRERENDER**・age **0**。見える文字（script・style・`<!-- -->` を除く）で:
  - ① の題名 **1 回**・説明の全文 **1 回**・出典のリンク 1 本／② の題名 **1 回**・説明の全文 **1 回**・出典のリンク 1 本。
  - A の置換後の文 **1 回**（説明の全文 1 回）。
  - B の置換後の文 **1 回**・置換元 **0**（説明の全文 1 回）。出典のリンクは `smart_power_grid_wg/015.html` が 1 本・開催案内 `20261228_1k.html` が 0 本。B の行の状態の表示は「終了」。
  - JSON-LD の numberOfItems **123**（2 か所）＝原稿の見込み（121 → 123）どおり。表示の窓の外に出た行は無い。

## IndexNow

- 22:41:45: `/policy-calendar` の **1 URL** を 1 回。dry run（鍵 605d…・本番の鍵のファイル 200・中身一致）→ `--urls=reports/weekly-policy-2027-01-01.indexnow-urls.txt --apply --log=reports/weekly-policy-2027-01-01.indexnow.json` で **HTTP 200（受理）**。ログに鍵は入っていない。
- 30 分後の確かめはユウ（CC は待たない）。

## (5) 申告・気づき

- **OCCTO の PDF（`261228_access_toukei.pdf`）は、手元の pdftotext では和文が取れない**（数字と記号だけ）。原稿の「レイアウト保持で読んだ」は別の道具とみられる。次にこの四半期の公表を照らすときは pdfplumber か pdfium で読む。
- **e-Gov の結果の PDF は、抽出文の一部の漢字が康熙部首の字**（「⽤」「⽇」「⾏」など）で出る。要約の照合は NFKC で正規化してから行った（「」の逐語は正規化なしで一致）。
- 経産省の一次（B・② の資料3 の件名）は CC では確かめていない（原稿のとおり取りに行っていない）。
- 一時物はすべて scratchpad（リポジトリの外）の `wp0101\` に置いた（一次の HTML と PDF と抽出文・照合の道具とログ・dry run と本実行のログ・本番の HTML）。消していない。
- commit: 道具 `scripts/post-policy-events-2027-01-01.ts`・データの写し `reports/weekly-policy-2027-01-01.data.json`・`.dry.json`・`.apply.json`・`.rerun.json`・IndexNow の一覧とログ・本報告。`src/data/substations/*.json` と `scripts/experimental/operators/alias-expansion-report.json`（この便の前からの作業ツリーの変更）は入れていない。

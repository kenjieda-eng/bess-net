# 週次ニュース便 12/25 — ニュース 14 件 POST 報告（2026-12-25・CC・`_QUEUE.md` 226 行）

microCMS 書込は **news の POST 14 件だけ**（PATCH・DELETE・PUT 0）。projects・policy-events・events への書込 0（projects は GET だけ）。

## ■0 申告

- 読んだ便ファイル: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\週次ニュース便_2026-12-25_ニュース14件_Claude_Code投入_ユウ.md`
  - 62,159 バイト・最終更新 2026-12-25 16:55・sha256 の先頭 16 桁 `7531d42e286f105e`（`_QUEUE.md` と一致）
- GO: `_QUEUE.md` 226 行（READY: ユウ 12/25 18:57・GO: EDAさん 12/25 20:05「全てすすめてください　任せます」）。226・227 の 2 本のうち上の 226 から着手した（227 はこの便が DONE になってから）。
- 実行開始: **2026-12-25 20:10 JST**・main の HEAD **`2fc3eff`**（225 行の報告の commit）
- 入力 JSON: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\news-import-2026-12-25_週次ニュース便_原文照合済み_ユウ.json`
  - 26,373 バイト・sha256 の先頭 16 桁 **`c88a7240580a2d2d`**（便の値と一致）。
  - `scripts/news-import-2026-12-25.json`（同じ名前のファイルは無かった）にコピーして使った（コピーの sha256 も同じ）。値は変えていない（原本も変更なし）。
- 他の GO 便とは同時に走らせていない。webhook は止めていない（14 件＝20 件以下）。
- #127: 新規 14 slug の本番 URL は POST の前に開いていない（重複確認は microCMS の GET）。

## ■1 ニュース POST（14 件）

### 手順と結果

1. **一次の取り直し**（POST の直前・20:11:09〜20:11:49）
   - 16 本（PR TIMES 15 本＝14 件のうち神栖は 3 社分・適時開示の PDF 1 本）を、**素の curl に `-L`**（`-A` なし）で 2 秒あけて 1 本ずつ取り直した。
   - PR TIMES の 15 本は `prtimes.jp` → **301 が 1 回で `https://prtimes.com/main/html/rd/p/{同じ記事番号}.html`** へ移り、移った先で HTTP 200。canonical も 15 本とも移った先と同じ。別のページ・ログイン・403 は 0＝POST を止めた件 0。sourceUrl は JSON のまま（prtimes.jp）で送った。
   - RS Technologies の PDF（`https://www2.jpx.co.jp/disc/34450/140120261218599474.pdf`）: HTTP 200・転送 0・186,201 バイト・**sha256 の先頭 16 桁 `6379b1d7bfda0cd8`**（便の値と一致）。手元の pdftotext（素・`-layout`）と pdfplumber の 3 通りで文字にして突合した（ユウの写しは使っていない）。
   - 一次の更新日時（JSON-LD の dateModified）: **デジタルグリッド（`000000080.000045726`）だけが 2026-12-25 18:40:02**＝ユウの起草（16:40〜）より後・ユウの確認（18:52〜18:57）より前。ほかの 14 本は配信日のうちに更新されたきり（最も新しいのが BlueBank の 12-24 20:10:12）。デジタルグリッドの中身も下の照合で確かめた（数字・日付・語の不一致なし）。
2. **数字・日付・「」の機械照合**（12/1 便からの道具 `tk1225\numcheck.py`・NFKC・カンマと空白と異体字セレクタを除く）
   - 14 件の title・lead・body（URL を除く）に出る日付・数字＋単位・数字と「」の引用 **321 か所**を、その件の一次（神栖は 3 社分・PDF は 3 通りの読み方）と照らした: **NG 2・どちらも想定どおり**。
     - kuradashi の「4カ所」と nc-arao の「2026年11月」: どちらも本文の最後の「当サイトの関連ページ：」のリンクの文字（「神戸・須賀川・菊池・鳥取の4カ所の運転開始（2026年9月の発表）」「蓄電池の設置開始（2026年11月の発表）」）で、一次の文ではない。リンク先の記事を microCMS の GET で読んで確かめた: `taoke-pp7-4sites-start-2026-09` の題名は「神戸・須賀川・菊池・鳥取の系統用蓄電所4カ所（各2MW／8MWh）の運転開始を発表」・リードは「2026年9月28日（2026年10月6日更新）」、`nc-arao-setti-2026-11` のリードは「2026年11月9日」、`fantasista-nagahama-chakou-2026-10` のリードは「2026年10月16日」（どれもリンクの文字の月と合う）。
   - **否定テスト 6 通り**（クラダシ 8.9％→9.8％・RS Technologies 約8,040百万円→約8,400百万円・リミックスポイント 7,740kWh→7,470kWh・神栖 7,047㎡→7,074㎡・ヘキサ 2026年7月28日→29日・NC荒尾 2026年12月21日→12日）で、**6 通りとも NG を出した**。
3. **固有名詞の照合**（新しく書いた `wn1225\nouns.py`・カタカナ 3 字以上・英字 2 字以上・「…蓄電所／株式会社／合同会社／発電所／メガソーラー／市／町／郡／県」で終わる語）
   - 本文の語 **187 語**のうち一次に無いのは 2 語で、どちらも言い換え: 神栖の題名の「特別高圧系統用蓄電所」（伊藤忠エネクスの発表は「特別高圧」の「系統用蓄電池事業」）・ヘキサのリードの「系統用蓄電所」（発表は「系統用蓄電池事業」）。
   - **tags の語**で一次に逐語で無いもの: エリアの tag（東京エリア・関西エリア・東北エリア・九州エリア）・言い換え（東京センチュリーの「運用開始」・大阪ガスの「併設蓄電池」〔発表は「併設型蓄電池」〕と「着工」〔発表は「設置工事開始」〕・BlueBank の「アセットマネジメント」〔発表は「アセットマネージャー」〕）と、次の 2 つ。
     - **ヘキサの tag「特別高圧」**: ヘキサの発表には「特別高圧」「高圧」「kV」のどれも無い（出力 49.1 MW からの区分）。本文には書いていない。値は変えずに送った（ユウへ: 外すなら PATCH）。
     - **神栖の tag「Saft」**: 発表は「サフト社製」（カタカナ）。同じ会社の英字の名前。値は変えずに送った。
   - 便の「各件の確認点」は本文で全部見た: クラダシは 4 基「系統連系はいずれも2026年9月」・和気「同2026年10月」・村上「準備中」「2026年12月の予定」で、一次の表の「系統連系」の列と同じ（状況の列は 5 基とも「受電済」）・業績への影響の節は書いていない。RS Technologies は容量「約400MWh」・変更前の SPC の名前は書いていない・「遅延はない」。fantasista は「出力・容量は今回の発表に記載がない」。東京センチュリーは 1.99MW を発電所の出力・6.0MWh を蓄電池の容量として書いている。TAOKE 村上は「連系」で、運転開始の時期は「記載がない」。デジタルグリッドは「受電を開始」「商用運転に向けた準備」で、出力・容量は原文どおり 3 けた区切りなし（題名は「1,994kW／7,710kWh」）。NC荒尾は「受電を開始」と「施設概要の『運転開始日』の欄も」を書き分けている。神栖は出資の割合・金額を書いていない。大阪ガスは工事を始めた日付を書いていない。ヘキサの所在地は「宮崎県」だけ。
4. **重複**（20:13〜20:14・microCMS の news を全件 GET＝**1,517 件**・`orders=-publishedAt,-createdAt`・id・slug の重複 0）:
   - 14 slug とも既存 0。16 本の一次の記事番号（PR TIMES の番号・PDF の URL）とも、既存の sourceUrl に 0。
   - 題名に「鳴子」「大崎」「雲仙」「九州蓄電サービス」「村上」「柏井」「都城」「大岩田」「神栖」「出水」「桑原城」「RS Technologies」を含む既存 0。「PP7」2・「大田原」1・「長浜」3・「fantasista」2・「荒尾」2・「府本」1・「御前崎」2・「BlueBank」1・「ヘキサ」7・「宮崎」3・「仙台」9・「クラダシ」8 は、題名を見てどれも別の出来事と確かめた。
   - 便が挙げた近いもの 11 本は 11 本とも在り、題名を見て別の出来事と確かめた（TAOKE の 4 カ所の運転開始・POWER POOL の PP7号の設立・fantasista の着工・NC荒尾の設置開始・BlueBank の登米市・ヘキサの福島県・RSアセットアドバイザーズの Saft との供給契約・大田原 50MW・東京センチュリーの飯塚・デジタルグリッドの盛岡・サンヴィレッジの仙台市上愛子）。
5. **当サイトへのリンク先 5 つ**（POST の前・microCMS の GET）: news `taoke-pp7-4sites-start-2026-09`・`fantasista-nagahama-chakou-2026-10`・`nc-arao-setti-2026-11`、projects `fantasista-nagahama-pss`・`nc-arao-bess` の 5 つとも在る。
6. **CATEGORY_OVERRIDE** に 14 slug を足した（`scripts/import-news.ts`・経緯コメント「週次ニュース便 12/25（2026-12-25 起草・12/18〜12/24 の発表）— 各件の _category（ユウ原稿）を正とする」）。値は各件の `_category` と全部一致することを機械で確かめた（投資 4・開発計画 4・技術 1・連系 5）。合わせ先として便が挙げた 6 slug の既存の値も同じ区分（`bluebank-ownersfund-energy-tome-2026-12` 投資・`nc-omura-kamisuwa-setti-2026-12` 開発計画・`tess-2sites-delivery-2026-12` 技術・`tokyo-century-iizuka-solar-bess-start-2026-10` 連系・`digitalgrid-morioka-shimoda-juden-2026-12` 連系・`taoke-jalco-otawara-50mw-2026-12` 投資）。`npx tsc --noEmit`（このファイルだけ）: exit 0。
7. **dry run**（20:15:30）: ok 14（新規 14・skip 0・err 0）。
8. **パイロット** `--limit 2 --apply`（20:16:0x〜20:16:12）: クラダシ（id `gyizn5xxvo8`）・RS Technologies（id `lkz-fwy3ugn`）→ GET 照合（title・lead・body・tags・sourceName・sourceUrl・category）全欄一致。
9. **残り 12 件** `--skip 2 --apply`（〜20:16:38）: ok 12・err 0。news 1,517 → **1,531**。
10. **全 14 件の GET 照合**: 14 件とも全欄一致。
11. **本文の当サイトへのリンク**（POST の後の GET）: 5 本とも `href` が相対パスのまま保存されている（各 1 回）。

| slug | id | category |
|---|---|---|
| kuradashi-pp7-6sites-tk-2026-12 | gyizn5xxvo8 | 投資 |
| rstech-otawara-spc-henkou-2026-12 | lkz-fwy3ugn | 投資 |
| fantasista-nagahama-hannyu-2026-12 | 1voa_ydwn | 開発計画 |
| remixpoint-osaki-naruko-hikiwatashi-2026-12 | o4r_yj-w7j | 技術 |
| tokyo-century-unzen-heisetsu-2026-12 | jpm0p2jfiewq | 連系 |
| taoke-murakami-renkei-2026-12 | 9c3q9mlbo | 連系 |
| taoke-sendai-juden-2026-12 | cepeim_a0jq2 | 連系 |
| digitalgrid-chiba-kashiwai-juden-2026-12 | a_a6mvb9-0i | 連系 |
| nc-miyakonojo-oiwata-setti-2026-12 | 0rom55m4hizv | 開発計画 |
| nc-arao-fumoto-juden-2026-12 | dml-39wc50h2 | 連系 |
| kamisu-48mw-rsbm-mori-trust-enex-2026-12 | 08o49wa5hr | 投資 |
| daigas-izumi-heisetsu-chakou-2026-12 | 8fi0002qpvuw | 開発計画 |
| bluebank-omaezaki-2nd-2026-12 | 3b4wzr3-u6l | 投資 |
| hexa-tokyogas-miyazaki-offtake-2026-12 | oy_u3-d8x | 開発計画 |

## ■2 projects の同定照合（読むだけ・projects への書込 0）

projects を全件 GET（**453 件**・20:14）して見た。

- **fantasista-nagahama-hannyu-2026-12**: `fantasista-nagahama-pss`（fantasista nagahama PSS（長浜蓄電所）・滋賀県 長浜市木之本町千田・1.999 MW／7.521 MWh・建設中・事業者 合同会社fantasista battery 3・運転開始「2027年4月（予定）」）が同じ設備。今回の発表は 搬入 2026年12月18日・完工 2027年3月（予定）・運用開始 2027年4月（予定）で、運用開始は一覧と同じ。出力・容量は今回の発表に無い（一覧の値は 10 月の発表のもの）。
- **nc-arao-fumoto-juden-2026-12**: `nc-arao-bess`（NC荒尾市府本字打越蓄電所・熊本県 荒尾市・建設中・出力／容量／事業者／運転開始の欄は空）が同じ設備。今回の発表は 1,999kW・8,146kWh・受電開始 2026年12月21日（施設概要の「運転開始日」も同日）。`arao-bess`（荒尾蓄電所・2 MW／8 MWh・稼働中・テレビショッピング研究所／しろくま電力）は名前・事業者とも別の行。
- **kuradashi-pp7-6sites-tk-2026-12**: `taoke-pp7-kobe-bess`・`taoke-pp7-sukagawa-bess`・`taoke-pp7-kikuchi-bess`・`taoke-pp7-tottori-bess`（4 行とも 2 MW／8 MWh・稼働中・事業者「PP7号合同会社（TAOKE ENERGY）」）がクラダシの表の神戸・須賀川・菊池・鳥取。`taoke-wake-bess`（岡山県和気郡2MW蓄電所（TAOKE ENERGY）・2 MW／8 MWh・稼働中・事業者の欄は空）は所在地と規模は岡山和気蓄電所と合うが、同じ設備かはクラダシの発表からは決めていない（事業者の欄が空で PP7号の名前が無い）。**新潟村上の行は無い**（「村上」を含む行 0）。
- **taoke-murakami-renkei-2026-12・taoke-sendai-juden-2026-12**: 村上市の行は無い。仙台市の既存の 3 行は別の設備: `nc-sendai-kamiayashi`（日本蓄電池・青葉区上愛子・1.988 MW／8.146 MWh）・`cosmo-sendai-ss-bess`（コスモエネルギーHD・SS 跡地・計画中）・`mitsuuroko-sendai`（ミツウロコ・1.534 MW／6.14 MWh）。TAOKE で新潟県・宮城県の行は 0。
- **remixpoint-osaki-naruko-hikiwatashi-2026-12**: `bluesky-osaki-bess`（宮城県大崎市蓄電所（ブルースカイエナジー）・2 MW／8 MWh・稼働中・2026年7月）は事業者・規模とも別の設備（今回は 1,977kW／7,740kWh・販売先 美吉建設・開発 シールエンジニアリング）。「鳴子」を含む行 0。
- **rstech-otawara-spc-henkou-2026-12**: `mikimori-otawara-bess`（栃木県大田原市蓄電所（三木森HD）・0 MW／0 MWh・計画中）は事業者が別（今回は 99.82MW・SPC「合同会社LE POWER NO１－Otawara」）。「RS Technologies」を含む行は `namie-redox-flow`（福島県浪江町・レドックスフロー・2 MW／12 MWh）だけで別の設備。「LE POWER」を含む行 0。
- **digitalgrid・nc-miyakonojo・kamisu・daigas・tokyo-century・bluebank・hexa**: 該当の行は無い（「柏井」「都城」「大岩田」「神栖」「出水」「桑原城」「雲仙」「九州蓄電サービス」「チョープロ」「D&Dソーラー」「BlueBank」「Owners Ampere」を含む行 0・千葉県のデジタルグリッドの行 0・宮崎県の日本蓄電池の行 0）。千葉市の 2 行（プロロジス・JAPEX 美浜）と御前崎市の 2 行（NC御前崎市池新田・TPS静岡御前崎01）は事業者が別。hexa は宮崎県の既存 6 行（auリニューアブルエナジー・バンプージャパン・エー・ディー・ワークス・Eku Energy・イーレックス・三木森HD）のどれもヘキサではなく、ヘキサの 14 行に宮崎県は無い。

（projects への追加・更新はユウの別の projects 便。）

## ■3 本番照合と IndexNow

- **webhook の build**（GitHub の commit status・`2fc3eff`）: POST 14 件で build が 14 本（11:16:19〜11:16:46 UTC に開始）。最初の 1 本（`3GVmJq…`・20:16:19 開始）が 20:29:56 に success、最後の 1 本（`E4Xf8q…`・20:16:46 開始＝最後の POST の後）が **20:37:13 に success**。間の 12 本は「Canceled from the Vercel Dashboard」（状態は failure・想定どおり）。待つ間は本番を見に行っていない。
- **本番照合**（素の URL・curl・1 本 1 回・3 秒あけ・20:37:51〜20:38:47）: `<script>`・`<style>` を外し `<!-- -->` を剥がした後の HTML で数えた（12/25 取りこぼし便の道具 `tk1225\chknews.py` の写し）。
  - `/news`: 200・x-vercel-cache **HIT**・age 14（＝20:37:37 生成・最後の build の success の後）。「**1278件中 12件を表示**」（前 1,264＋14）。1 ページ目の 12 件は全部この便の新規（ヘキサ → BlueBank → 大阪ガス → 神栖 → NC荒尾 → NC都城 → デジタルグリッド → TAOKE 仙台 → TAOKE 村上 → 東京センチュリー → リミックスポイント → fantasista）。いちばん古い 2 件（クラダシ・RS Technologies）は 1 ページ 12 件の外＝2 ページ目（個別ページは下のとおり 200）。
  - 新規 14 件の `/news/{slug}`: **14 本とも 200**。x-vercel-cache は 12 本 PRERENDER（age 0）・2 本 HIT（大阪ガス age 2・ヘキサ age 7。どちらも最後の build の success の後に生成）。14 本とも `<title>`・題名・リードが文字どおり、**本文の段落 41/41**、題名・リード・本文の数字 **141 個**が script の外の本文にある（無い 0）。
  - 当サイトへのリンク 5 本（■1）: **5/5** が本文（`article-body`）にある（クラダシ → `/news/taoke-pp7-4sites-start-2026-09`、fantasista → `/news/fantasista-nagahama-chakou-2026-10`・`/projects/fantasista-nagahama-pss`、NC荒尾 → `/news/nc-arao-setti-2026-11`・`/projects/nc-arao-bess`）。
  - 403（X-Vercel-Mitigated: challenge）は 0。
- **IndexNow**（20:39 ごろ）: 新規 14 件の `/news/{slug}` と `/news` の **15 URL** を 1 回。dry run（鍵 605d…・本番の鍵のファイル 200・中身一致）→ `--urls=reports/news-weekly-2026-12-25.indexnow-urls.txt --apply --log=reports/news-weekly-2026-12-25.indexnow.json` で **HTTP 200（受理）**。
- 30 分後の確かめはユウ（CC は待っていない）。

## ■4 申告（CC）

- 一時物はリポジトリの外（scratchpad の `wn1225`）に作り、消していない: 一次 16 本と PDF の文字 3 通り・突合の道具（`nouns.py`・`chknews.py`・`get_leads.ts`・`href_check.ts` ほか写し）とログ・news／projects の全件 GET の JSON・本番の取得物 15 本。
- ユウへ（判断が要るかもしれない点）:
  1. ヘキサの tag「特別高圧」は一次に無い（出力 49.1 MW からの区分）。本文には書いていない。外すなら tags の PATCH。
  2. 神栖の tag「Saft」は一次ではカタカナの「サフト社製」。
  3. デジタルグリッドの一次は 12/25 18:40 に更新されていた（dateModified）。今日の取り直しの文字で全部の数字・日付・語が合った。
  4. projects の `taoke-wake-bess`（岡山県和気郡・2 MW／8 MWh・事業者の欄が空）がクラダシの表の岡山和気蓄電所かどうかは決めていない（■2）。

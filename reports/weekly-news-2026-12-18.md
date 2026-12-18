# 週次ニュース便 12/18 — ニュース 9 件 POST 報告（2026-12-18・CC・`_QUEUE.md` 204 行）

microCMS 書込は **news の POST 9 件だけ**（PATCH・DELETE・PUT 0）。projects・policy-events・events への書込 0（projects は GET だけ）。

## ■0 申告

- 読んだ便ファイル: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\週次ニュース便_2026-12-18_ニュース9件_Claude_Code投入_ユウ.md`
  - 37,102 バイト・最終更新 2026-12-18 12:07・sha256 の先頭 16 桁 `f2da9759d6a0b5ca`（`_QUEUE.md` と一致）
- GO: `_QUEUE.md` 204 行（GO: ユウ 12/18 12:5x・EDAさん 12:52「Goして」）。203・204 の 2 本の 2 本目＝203 行（週次政策）が DONE になってから着手した。
- 実行開始: **2026-12-18 13:17 JST**・main の HEAD **`72d938d`**（203 行の commit）
- 入力 JSON: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\news-import-2026-12-18_週次ニュース便_原文照合済み_ユウ.json`
  - 16,709 バイト・sha256 の先頭 16 桁 **`55e081fd0072cd09`**（便の値と一致）。
  - `scripts/news-import-2026-12-18.json` にコピーして使った（コピーの sha256 も同じ）。値は変えていない（原本も変更なし）。
- 他の GO 便とは同時に走らせていない。webhook は止めていない（9 件＝20 件以下）。
- #127: 新規 9 slug の本番 URL は POST の前に開いていない（重複確認は microCMS の GET）。

## ■1 ニュース POST（9 件）

### 手順と結果

1. **一次の取り直し**（POST の直前・13:17:55〜13:18:23）
   - 12 本（9 件のうち 3 件は 2 本ずつ）の PR TIMES の個別ページを、**素の curl に `-L`**（`-A` なし）で約 2 秒あけて取り直した。12 本とも `prtimes.jp` → **301 が 1 回で `https://prtimes.com/main/html/rd/p/{同じ記事番号}.html`** へ移り、移った先で HTTP 200。canonical も 12 本とも移った先と同じ。別のページ・ログイン・403 は 0＝POST を止めた件 0。sourceUrl は JSON のまま（prtimes.jp）で送った。
   - 一次の更新日時（JSON-LD の dateModified）: 最も新しいのが日鉄エンジニアリング（`000000166.000091727`）の **2026-12-18 04:40:02** と TAOKE 四日市（`000000051.000103834`）の **2026-12-18 10:20:04**（どちらもユウの起草〔12/18 11:57〜〕より前）。その中身も下の照合で確かめた。
   - 9 件の title・lead・body（URL を除く）に出る日付・数字＋単位・数字と「」の引用 **214 か所**を、対応する一次の本文（script・style を除き NFKC・カンマと空白を除く・異体字セレクタを除く）と機械照合（12/1・12/11 便と同じ道具 `nw1201\numcheck.py`）: **NG 0**。
     - 否定テスト 5 通り（Q.ENEST の 8,146.8 → 8,164.8・操電の 2026年12月15日 → 14日・大田原の 211.66 → 212.66・盛岡の 8,231kWh → 8,321kWh・四日市の 2026年12月7日 → 8日）で、5 通りとも NG を出した。※盛岡の 1 回目は「1990kW」を書き換えようとしたが JSON の表記は「1,990kW」で書き換え 0 回（NG 0 は当然）だったので、JSON にある「8,231kWh」で取り直した。
   - 便の各件の注意点を本文で見た: 大村は「定格出力・容量や運転開始の予定時期は、発表に記載がない」と書いてある（運転開始の日付は書いていない）。盛岡は「受電を開始」「今後、商用運転に向けた準備を進める」で「運転開始」0 回。四日市は「系統連系日は2026年12月7日」で運転開始・市場参入の日付なし・「2027年春をめどに」。操電は所在地「海南市九品寺」まで・需給調整市場と容量市場は「参入も予定」。大田原は「受電開始予定は2028年10月、商用運転開始予定は2028年12月（いずれも現時点の計画）」・最大出資割合 70% は「予定」「未確定」。Q.ENEST は Shizen Connect の発表の「2026年中に利用を開始」まで。キナンは「2027年4月に着工し、2028年1月に運用開始の予定」。真庭の締結日は和暦「令和8年11月24日」のまま。
2. **重複**（13:19 ごろ・microCMS の news を全件 GET＝**1,499 件**・`orders=-publishedAt,-createdAt`・id・slug の重複 0）:
   - 9 slug・12 本の一次の記事番号（PR TIMES の URL）とも既存 0。「大村」「上諏訪」「盛岡」「下田」「石羽根」「大田原」「JALCO」「キナン」「宇佐」「四日市」「生桑」を題名に含む既存 0。
   - 題名に「真庭」1（`nc-maniwa-tabane-juden-2026-10`＝田羽根の受電）・「寄居」1（`jesdi-hachigata-bess-juden-2026-07`＝日本蓄電開発機構の鉢形）・「海南」2（`nc-kainan-kizu-juden-2026-11`・`nc-kainan-kizu-setti-2026-10`＝NC海南市木津）・「益城」1（`adw-kumamoto-mashiki-jukyu-2026-11`＝ADW）・「操電」3（太陽光・資金調達・株式取得）・「TESS」11 は、どれも別の出来事。
   - 便が挙げた近いもの 15 本は 15 本とも存在し、題名を見て別の出来事と確かめた（姶良の設置開始・真庭の田羽根の受電・嘉麻と白河の協定・TESS のコクエイと安来・可児の受注・Q.ENEST 佐野の需給調整市場とアグリゲーションサービス・NC海南市木津の受電・デジタルグリッドの 300MW と出雲古志・TAOKE の西村山・比企の連系と PP6・PP7・小豆島の併設の受注）。
3. **CATEGORY_OVERRIDE** に 9 slug を足した（`scripts/import-news.ts`・経緯コメント「週次ニュース便 12/18（2026-12-18 起草・対象 12/12 00:00〜12/18 12:00 配信）」）。値は各件の `_category` と全部一致することを機械で確かめた（開発計画 1・地域自治体 1・技術 2・連系 4・投資 1）。合わせ先として便が挙げた 7 slug の既存の値も同じ区分（`nc-aira-kajiki-setti-2026-12` 開発計画・`powerx-banpu-aizuwakamatsu-delivery-2026-12` 技術・`qenest-sano-primary-reserve-entry-2026-10` 連系・`nuvve-tainai-hirakida-jepx-2026-12` 連系・`nc-chino-miyagawa-juden-2026-12` 連系・`powerx-ces-shodoshima-heisetsu-order-2026-12` 技術・`taoke-nishimurayama-hiki-renkei-2026-11` 連系）。
4. **dry run**（13:20:03）: ok 9（新規 9・skip 0・err 0）。
5. **パイロット** `--limit 2 --apply`（13:20:20〜28）: 大村（id `cj6a1joa9c`）・真庭（id `slkgvobgth7`）→ GET 照合（title・lead・body・tags・sourceName・sourceUrl・category）全欄一致。
6. **残り 7 件** `--skip 2 --apply`（13:20:38〜50）: ok 7・err 0。news 1,499 → **1,508**。
7. **全 9 件の GET 照合**: 9 件とも全欄一致。

| slug | id | category |
|---|---|---|
| nc-omura-kamisuwa-setti-2026-12 | cj6a1joa9c | 開発計画 |
| nc-maniwa-bousai-kyotei-2026-12 | slkgvobgth7 | 地域自治体 |
| tess-2sites-delivery-2026-12 | 01_x-msew0ll | 技術 |
| qenest-yorii-unyou-2026-12 | 6mgiiytopzbg | 連系 |
| soden-kainan-unten-2026-12 | ktqkg4_e289 | 連系 |
| digitalgrid-morioka-shimoda-juden-2026-12 | z35ny8p24w | 連系 |
| taoke-jalco-otawara-50mw-2026-12 | th4w4c61_16 | 投資 |
| powerx-kinan-usa-mashiki-heisetsu-2026-12 | nv-0dibqu | 技術 |
| taoke-yokkaichi-ikuwa-renkei-2026-12 | ftkbxydtrm | 連系 |

- 原稿からの変更: なし（JSON のまま送った）。

## ■2 projects の同定照合（読むだけ・書込 0）

projects を全件 GET（**453 件**・id の重複 0）。name・city・operator・slug などに地名を含む行を探した。

- `taoke-yokkaichi-ikuwa-renkei-2026-12`: 「四日市」「生桑」を含む行 **0 件**＝該当なし。`pr-taokeenergy-mie-2mw`（三重県志摩市阿児町2MW高圧蓄電所・志摩市阿児町・稼働中）は市町村が違う別の設備。
- `qenest-yorii-unyou-2026-12`: 「寄居」を含む行は `sunvillage-yorii-bess`（埼玉県寄居町の系統用蓄電所〔サンヴィレッジ〕・operator 株式会社サンヴィレッジ・稼働中・2／8）の 1 件だけ＝Q.ENEST の寄居の行は無い。`qenest-sano-bess`（Q.ENEST 佐野高圧蓄電所・稼働中）はある。
- `soden-kainan-unten-2026-12`: 「海南」を含む行は `nc-kainan`（NC海南市木津蓄電所・合同会社NCパイオニア・稼働中・cod 2026-11-09）の 1 件だけ＝和歌山海南発電所の行は無い。
- `taoke-jalco-otawara-50mw-2026-12`: 「大田原」「蛭田」を含む行は `mikimori-otawara-bess`（栃木県大田原市蓄電所〔三木森HD〕・計画中・0／0・cod「2027年2月（予定）」）の 1 件だけ＝TAOKE の大田原市蛭田の行は無い。
  - PP6 号・PP7 号: 発表（TAOKE 12/17）は「PP6号およびPP7号は、それぞれ6カ所の高圧系統用蓄電所を対象とする事業」「2026年12月16日現在、対象となる12カ所全ての蓄電所において受電を開始しており、このうちPP6号の5カ所では需給調整市場での取引を開始」。12 カ所の名前は発表に無い。projects で operator に PP6／PP7 とある行と状態:

| 欄 | projects（operator に PP6／PP7） | 発表 |
|---|---|---|
| PP6 号 | `pr-taokeenergy-mie-2mw`（志摩市阿児町・稼働中）・`taoke-kakamigahara-no2`（各務原市那加大門町・稼働中）の 2 行 | 6 カ所・全て受電を開始・うち 5 カ所で需給調整市場の取引を開始 |
| PP7 号 | `taoke-pp7-tottori-bess`・`taoke-pp7-kikuchi-bess`・`taoke-pp7-sukagawa-bess`・`taoke-pp7-kobe-bess` の 4 行（4 行とも稼働中） | 6 カ所・全て受電を開始 |

  - ほかに TAOKE の行は 10 行（`taoke-hiki-bess`・`taoke-nishimurayama-bess`・`taoke-minamichita-bess` の 3 行は建設中、ほか 7 行は稼働中。operator が空の行が 6）。どれが PP6／PP7 の 12 カ所かは発表からは決められないので、並べるだけにした（書いていない）。
- `digitalgrid-morioka-shimoda-juden-2026-12`: 「盛岡」「下田」「石羽根」を含む行 **0 件**＝該当なし。
- `nc-omura-kamisuwa-setti-2026-12`: 「大村」「上諏訪」を含む行 **0 件**＝該当なし。
- `tess-2sites-delivery-2026-12`・`nc-maniwa-bousai-kyotei-2026-12`・`powerx-kinan-usa-mashiki-heisetsu-2026-12`: 所在地の記載なし／協定／再エネ併設のため同定していない（便のとおり）。

## ■3 本番照合（素の URL・script を除いた初期 DOM）

- webhook のビルド: POST 9 件で `72d938d` に 9 本（13:20:38〜13:21:01 に開始）。**13:39:37 に 1 本（7MM…・13:21:01 開始＝最後の POST〔13:20:50 ごろ〕の後）が公開**・ほか 8 本は取り消し（Canceled from the Vercel Dashboard＝失敗ではない）。同じ commit の push のビルド（203 行の commit・13:17:26 開始）は 13:30:33 に success。`/build-info.json` の builtAt **13:35:29**。待つ間は本番を見に行かず、GitHub の commit の状態だけを 1 分ごとに見た。
- 照合（13:39:55〜13:40:58・1 本ずつ 5 秒あけ・1 回だけ・403 の challenge は出なかった）:

| ページ | HTTP・x-vercel-cache・age | 確かめたこと |
|---|---|---|
| `/build-info.json` | 200・PRERENDER・0 | builtAt 2026-12-18T13:35:29+09:00 |
| `/news` | 200・HIT・age 15（Date 13:39:44＝公開〔13:39:37〕の後の生成） | 「**1255件中**」（12/11 の 1,246 件＋9）・新規 9 件の題名 9/9 が本文に |
| 新規 9 本 `/news/{slug}` | 9 本とも 200。6 本は PRERENDER・age 0、3 本（大田原・キナン・四日市）は HIT・age 42〜52（Date 13:40:02＝公開の後の生成） | 9 本とも `<title>` と本文に題名・リードが本文に・数字 **95 個**（9 件の title・lead・body の数字）が script の外の本文に全部ある |

## IndexNow

`reports/weekly-news-2026-12-18.indexnow-urls.txt` の 10 URL（新規 9＋`/news`）。dry run（10 件・本番の鍵のファイル 200 一致・鍵 `605d…`）→ `--apply`（13:41:21）→ **1〜10 件目 HTTP 200（受理）**。記録 `reports/weekly-news-2026-12-18.indexnow.json`（鍵は記録に無い）。

## 申告

- 停止条件の操作 0（rm 系・push --force・.env の表示 0。`.env.local` は読み込みだけ）。microCMS は news の POST 9 と GET（news・projects）だけ。
- 一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\wn1218\`: `pr\`〔一次 12 本〕・`prod\`・`map.json`・`mut_0〜4.json`〔否定テストの写し〕・`news_all.json`・`news_after.json`・`projects_all.json`・`dry.log`・`pilot.log`・`rest.log`・`get_all.ts`・`get_check.ts`・`chknews.py`・`tsc.txt`・`in-dry.log`・`in-apply.log`）にだけ作った。消していない。
- `npx tsc --noEmit` は CATEGORY_OVERRIDE を足した木で exit 0・誤り 0 件。
- `_QUEUE.md` の 204 行を DONE にした。30 分後の本番の確かめはユウ。CC は 1 回見て終えた。

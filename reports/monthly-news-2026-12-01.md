# 月次バッチ 12/1 — ニュース 11 件 POST ＋ projects 同定照合（読取）報告（2026-12-01・CC・`_QUEUE.md` 152 行）

microCMS 書込は **news の POST 11 件だけ**（PATCH・DELETE・PUT 0）。projects・policy-events・events・subsidies への書込 0。

## ■0 申告

- 読んだ便ファイル: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\月次バッチ12-01_ニュース11件（11月20日午後〜30日配信）＋projects照合_Claude_Code投入_2026-12-01起草_ユウ.md`
  - 44,915 バイト・sha256 の先頭 16 桁 `b1a07b3d3e34f1bb`（`_QUEUE.md` と一致）
- GO: `_QUEUE.md` 152 行（ユウが一次 14 本を取り直して 11 件の数字 108 個と「」の語を照合・GO: ユウ 12/01 21:0x・EDAさん 20:25「任せます　進めて」）
- 実行開始: **2026-12-01 21:05 JST**（150・151 行の後。一次の取り直しは 21:05:39〜）・main の HEAD **`0e6d51d`**（POST の時点は `91a75a1`＝151 行の報告の commit）
- 入力 JSON: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\news-import-2026-12-01_月次バッチ12-01_原文照合済み_ユウ.json`
  - 21,279 バイト・sha256 の先頭 16 桁 **`aa541ea048149b4a`**（便の値と一致）。
  - `scripts/news-import-2026-12-01.json` にコピーして使った（コピーの sha256 も同じ）。値は変えていない（原本も変更なし）。
- 他の GO 便（150・151 行の補助金）とは同時に走らせていない（151 行の本番照合の後に POST）。webhook は止めていない（11 件＝20 件以下）。
- #127: 新規 11 slug の本番 URL は POST の前に開いていない（重複確認は microCMS の GET）。

## ■1 ニュース POST（11 件）

### 手順と結果

1. **一次の再照合**（POST の直前・21:05:39〜21:06:10）
   - 11 件が使う PR TIMES の個別ページ 14 本（出雲＋愛荘・田原＋太田・クラダシ＋Sustech は 2 本ずつ）を、**素の curl**（`-A` なし）で 1.5 秒あけて取り直した。14 本とも HTTP 200。
   - 一次の更新日時（JSON-LD の dateModified）: 最も新しいのが Sustech（`000000098.000092942`）の 2026-11-30 23:40:03。14 本とも 12/1 より前（ユウの確認はどれも 12/1）＝その後の改訂なし。
   - 11 件の title・lead・body（URL を除く）に出る日付・数字＋単位・数字の **227 個**と「」の引用を、対応する一次（統合した 3 件は 2 本とも）の本文（script・style を除き NFKC・カンマと空白を除く・異体字セレクタを除く）と機械照合: **NG 0**。
     - kW／MW は kWh／MWh の中だけで当たる一致を数えない別の照合も 24 個で NG 0。
     - 否定テスト: 富士市の設置開始日（11/16→11/17）・東郷町の容量（8,146.8→8,164.8kWh）・TESS の単位（kWh→MWh）をわざと変えた写しで、3 か所とも NG を出した。
   - 便の注意点: ビリオン電機の本文に「発表は、本試験が事前審査の実働試験を想定して社内で行った自主試験で、事前審査そのものではないと注記している。」がある（題名にも「自主試験」）。富士市の本文の動詞は「設置した」2 回・「建設」0 回。東郷町の「810世帯」0 回。TESS の「8.3」0 回・「8,266kWh」2 回。相知町長部田の記事に「NC唐津市相知町蓄電所」0 回。田原の「自社投資」0 回。クラダシの件に異体字セレクタ 0（通常の「辻」）。コスモの件に「パワーエックス」0 回（12/1 配信の受注は窓の外）。
2. **重複**（21:10 頃・microCMS の news を全件 GET＝**1,472 件**・`orders=-publishedAt,-createdAt`・id・slug の重複 0）:
   - 11 slug・14 本の一次の URL とも既存 0（統合した件の 2 本目〔`000000126.000161802`・`000000048.000103834`・`000000098.000092942`〕も 0）。
   - 便が挙げた近いもの（`nc-izumo-minamiaizu-setti-2026-11`＝出雲市国富町の設置開始・`pr-2025-12-24-co161802-23`＝愛荘町の設置開始・`pr-2025-12-24-co161802-28`＝池新田の設置開始・`pr-2026-04-01-co161802-53`＝相知町長部田の設置開始・`taoke-ota-imari-unten-2026-08`＝太田市西長岡町の運転開始・`kuradashi-shimane-yasugi-groundbreaking-2026-09`・`gec-kuradashi-jv-2sites-2026-08`・`tess-yasugi-kani-bess-orders-2026-10`・`pr-2026-02-25-cosmo-291`・`green-energy-fukuchiyama-haji-bess-start-2026-09`）を目で見た。どれも別の出来事か別の設備。「NC唐津市相知町蓄電所」の 3/31 の需給調整市場の記事（`000000052.000161802`）は news に無い。
3. **CATEGORY_OVERRIDE** に 11 slug を足した（`scripts/import-news.ts`・経緯コメント「月次バッチ 12/1（2026-12-01 起草・対象 11/20 12:00〜11/30 配信）」）。値は各件の `_category` と全部一致することを機械で確かめた（連系 6・開発計画 2・技術 2・投資 1）。
4. **dry run**（21:10 台）: ok 11（新規 11・skip 0・err 0）。
5. **パイロット** `--limit 2 --apply`（21:14:34〜39）: nc-fuji-obuchi（id `nr6crrzx8xqn`）・green-energy-togo（id `hgmuwu5hq`）→ GET 照合（title・lead・body・tags・sourceName・sourceUrl・category）全欄一致。news 1,472 → 1,474。
6. **残り 9 件** `--skip 2 --apply`（21:15:02〜16）: ok 9・err 0。news 1,474 → **1,483**。
7. **全 11 件の GET 照合**: 11 件とも全欄一致（`&` の正規化の差も 0）。

| slug | id | category |
|---|---|---|
| nc-fuji-obuchi-setti-2026-11 | nr6crrzx8xqn | 開発計画 |
| green-energy-togo-baibai-2026-11 | hgmuwu5hq | 投資 |
| cosmo-shodoshima-heisetsu-2026-11 | gmqo23wqfn | 開発計画 |
| billion-afterai-fcr-offline-vpp-test-2026-11 | jz01qr7u1b | 技術 |
| tess-kokuei-okayama-bess-order-2026-11 | 6qgrthd0tdd9 | 技術 |
| nc-izumo-aisho-juden-2026-11 | 5zmr_ejek | 連系 |
| nc-omaezaki-ikeshinden-jukyu-2026-11 | 5wv5tpe29g | 連系 |
| nc-karatsu-ochi-juden-2026-11 | 0ubujn2nn | 連系 |
| taoke-nishimurayama-hiki-renkei-2026-11 | h9bt9f34t | 連系 |
| taoke-tahara-ota-jukyu-2026-11 | stkmx-hqjdb | 連系 |
| kuradashi-gero-namegawa-start-2026-11 | pwx2itpuirbl | 連系 |

- 原稿からの変更: なし（JSON のまま送った）。

## ■2 projects の同定照合（読取のみ・書込ゼロ）

projects を全件 GET（20:56・**425 件**・id の重複 0）して照らした。「無し」は 名称・slug・所在地（市区町村）・出典の URL の 4 つで探した結果。

| 便の項 | 結果 | 該当と現在値 |
|---|---|---|
| a. NC富士市大渕 | **既存あり** | `nc-fuji-obuchi-bess`（id `l41jvp2wg`）・status 建設中・cod null・市場 []・operator 空・epc 株式会社クラフティア・sourceUrl `…/000000124.000161802.html`（今回の一次と同じ）。本文は 11/24 のリリースの「設置した」「設置開始日 2026年11月16日」で、今回の記事と合う＝変更の見込みなし |
| b. NC出雲市国富町 | **既存あり** | `nc-izumo-kunitomi-bess`（id `yzyzugoj5jif`）・稼働中・cod 2026-11-20・**市場 []**・operator 空・epc 株式会社カンドー・sourceUrl `…/000000125.000161802.html`（今回の一次）。本文に 1,988kW・8,146kWh・TMEIC（CATL）・運転開始日 11/20 が既に入っている（11/28 更新）。一次は受電の開始で、市場の記載は無い＝市場の欄は空のままが一次どおり |
| c. NC愛知郡愛荘町 | **既存あり** | `nc-aisho-bess`（id `astx4hf3q`）・稼働中・cod 2026-11-20・**市場 []**・operator 空・epc 株式会社カンドー・sourceUrl `…/000000126.000161802.html`（今回の一次）。本文に 1,998kW・8,146kWh が入っている。同じ町の `pr-co173175-shiga-4mwh`（日本蓄電開発機構・市場 需給調整市場）は別の設備（本文にもその旨） |
| d. NC御前崎市池新田 | **既存あり** | `nc-omaezaki-ikeshinden-bess`（id `hm3t0o28--2`）・稼働中・**cod 2026-07-31**・**市場 [需給調整市場]**・operator 空・epc 株式会社カンドー・sourceUrl `…/000000127.000161802.html`（今回の一次）。cod の 7/31 は、2026-08-04 のリリース（受電開始）の施設概要「運転開始日 2026年7月31日」（本文に出典つきで「当サイトの運転開始の欄は、この「運転開始日」による」）。今回の 11/25 は「需給調整運用開始日」として本文に入っている（11/28 更新）＝変更の見込みなし |
| e. NC相知町長部田 | **無し＝新規候補** | 名称「長部田」0・slug（ochi・obeta 等）に該当 0・所在地 唐津市の 3 件（`nc-karatsu-hamatama-bess`・`pr-co161802-saga-2`「NC唐津市相知町蓄電所」・`pr-co161802-saga`）はどれも別の設備・出典の URL（`000000128`・設置開始の `000000053`）0・本文の「長部田」0。今回の一次の諸元: 所在地「佐賀県唐津市」・1,983kW・8,146kWh・ダイヘン製（CATL）・運転開始日 2026年11月27日・設計・施工 株式会社クラフティア |
| f. TAOKE 山形県西村山郡（PP4号）・埼玉県比企郡（PP3号） | **無し＝新規候補（2 件）** | 西村山郡 0（山形県のレコードは `mufg-trust-yonezawa-bess`＝米沢市の 1 件だけ）。比企郡は Looop の `pr-looop-saitama`（比企郡小川町・7,683.8kWh・2025-02-21 運転開始）だけで別の設備。出典の URL（`000000049.000103834`）0。一次の諸元: 各 2MW・8.14MWh・受電日 2026年11月13日・アグリゲーター POWER POOL・「今後はファンドの投資対象として運用する予定」・所在地は郡までで町の記載なし。**注**: クラダシの「埼玉滑川蓄電所」も比企郡（滑川町）だが、受電日（11/10 ⇔ 11/13）・事業主体・アグリゲーター（Sustech ⇔ POWER POOL）が違う＝別の設備 |
| g. TAOKE 愛知県田原市六連町 | **既存あり** | `taoke-tahara-mutsure`（id `wn6fbuu-99z`）・**建設中**・cod null・市場 []・operator「TAOKE ENERGY（SPC: PP合同会社）」・epc 空・sourceUrl `…/000000037.000103834.html`（8/3 の連系完了の発表）。本文は 2MW／8.14MWh・7/31 系統連系・「2026年10月を目途に…参入を予定」。今回の一次: 「2026年11月12日より需給調整市場での運用を開始」・表「電力市場参入日 2026年11月12日」・「第一号ファンド（PP6）である合同会社ジャパンパワーストレージⅠを通じて」・表「事業形態 自社投資」・容量の記載なし＝status・市場・operator（SPC の名）が今回の一次と食い違う＝PATCH の候補 |
| h. TAOKE 群馬県太田市西長岡町 | **既存あり** | `taoke-ota-nishinagaoka-bess`（id `nh88yge0kosg`）・稼働中・cod 2026-08-10・**市場 []**・operator「TAOKE ENERGY株式会社」・sourceUrl `…/000000041.000103834.html`。本文「定格出力2MW／定格容量8MWh」「単独販売案件」「需給調整市場への参入は2026年12月1日から予定する」（8/30 更新）。今回の一次（`000000048`）: 名称「群馬県太田市西長岡町2MW蓄電所」・容量 **8.14MWh**・「2026年11月1日より需給調整市場の「一次調整力（オフライン）」で運用を開始」・「TAOKEが外部事業者様向けの販売案件として開発・システム構築を手掛けた」＝容量・市場・参入日・持ち主（TAOKE でない見込み）が食い違う＝PATCH の候補 |
| i. クラダシ 岐阜下呂・埼玉滑川 | **無し＝新規候補（2 件）**（下呂は下の注） | 名称・出典の URL（`000000755`・`000000098`）0。滑川町 0。クラダシの名のあるレコードは 4 件（`gec-kuradashi-shimane-bess`・`gec-kuradashi-shizuoka-bess`＝クラダシ・インベストメント**2号**・`pr-co14485-bess`・`pr-co14485-bess-2`＝辻・本郷スマートアセットとの合弁の発表〔計画中・所在地なし〕）。一次の諸元: 各 2MW・8MWh・受電開始日 10/2・11/10・JEPX 取引開始日 11/20・11/24・事業主体 合同会社クラダシ・インベストメント・AM 株式会社クラダシ・アグリゲーター 東芝・Sustech。Sustech の表は滑川を 1,996kW／8,146kWh。**注（下呂）**: `au-jpn-gero-bess`（岐阜県下呂市・au・JPN・PowerX 製・1.9MW／8.2MWh・建設中・運転開始 2026年上期）と同じ市。クラダシの一次は所在地を「岐阜県下呂市」までしか書かず、au・JPN・PowerX の語も 0、事業主体の書き方も違う。諸元は近いが一致しない＝**同定は判別不能**（別の設備の見込みだが、町名などの一次が無いと断定できない） |
| j. TESS 受注・コクエイ（岡山県岡山市） | **無し＝新規候補** | 岡山市のレコード 0・「コクエイ」0・出典の URL 0。一次: 所在地「岡山県岡山市」・PCS 1,998kW・8,266kWh（PowerX 製 2,742kWh×3 台）・納入時期（予定）2027年７月・運用事業者 コクエイ |
| k. グリーンエナジー・プラス 東郷町 | **無し＝新規候補** | 東郷 0（`yatogo-bess` は埼玉県熊谷市の弥藤吾＝slug の文字が当たっただけ）・出典の URL 0。一次: 設置場所「愛知県愛知郡東郷町」・1,999kW・8,146.8kWh・買い手は「中部地方に本店を置く企業」（社名なし） |
| l. コスモ 小豆島太陽光発電所の併設蓄電池 | **無し＝新規候補** | 小豆島・香川県のレコード 0・出典の URL 0。一次: 香川県小豆島町・「2028年1月の運転開始をめざします」・kW／kWh の数値なし・再エネ併設型（系統用ではない＝載せるかは裁定事項） |

- ビリオン電機×AfterAI の 1 件は特定の設備を含まないので対象外（便のとおり）。
- 新規 POST／PATCH はこの便ではしていない（ユウの裁定の後、projects 便で）。

## ■3 本番照合（素の URL・script を除いた初期 DOM）

### 経緯（21:28〜22:00 は素の curl が 403）

- 最後の POST（21:15:16）の後のビルドが本番に出たかを、`/build-info.json` の builtAt で 20 秒ごとに見ていた（21:15:20〜・1 本ずつ）。21:15 台の取得までは JSON が返っていた。
- **21:28:22 の取得から、bess-net.jp が素の curl に `HTTP 403`・`X-Vercel-Mitigated: challenge`・「Vercel Security Checkpoint」を返した**（`/`・`/build-info.json` とも）。見張りのループを止め（21:28）、5 分あけて 1 回だけ取り直した（21:34:24）が同じ 403。
- `vercel firewall overview`（読むだけ・21:29）: 「Firewall: Not configured」「System Bypass: 0 IPs」「Attack Mode: Off」「System Mitigations: Active」＝プロジェクトのルールではなく Vercel 側の自動の緩和とみられる。始まった時刻は 21:15〜21:28 の間（その間この PC から 20 秒ごとに `/build-info.json` を取っていた・約 38 回）。原因は分からない。
- 抜け道は使っていない（ブラウザのふりをする UA・System Bypass などの設定の変更・内蔵ブラウザで確かめのページを通すこと、のどれもしていない）。
- EDAさんの「今は本番が開けるようなので」（22:00 頃）を受けて 1 回取り直し: **22:00:48 `/build-info.json` HTTP 200**（PRERENDER・age 0・builtAt **2026-12-01T21:38:30+09:00**＝最後の POST より後に始まったビルド。`vercel ls` で `bess-20fttr2cm`〔`4f2d0d8` の push・Ready・6 分〕が本番）。

### 照合（22:01:11〜22:01:42・1 本ずつ 2 秒あけ・1 回だけ）

ふだんは同じ URL をもう一度取って HIT を確かめるが、403 の後なので往復は 1 回にした。

| ページ | HTTP・x-vercel-cache・age | 確かめたこと |
|---|---|---|
| `/news` | 200・STALE・383 | 新規 11 件の題名が script の外に 11/11。件数の表示 **1,230 件**（ユウの下調べ時の 1,219 件＋11） |
| `/news/nc-fuji-obuchi-setti-2026-11` | 200・HIT・363 | 下の共通の確かめ |
| `/news/green-energy-togo-baibai-2026-11` | 200・PRERENDER・0 | 同上 |
| `/news/cosmo-shodoshima-heisetsu-2026-11` | 200・PRERENDER・0 | 同上 |
| `/news/billion-afterai-fcr-offline-vpp-test-2026-11` | 200・PRERENDER・0 | 同上 |
| `/news/tess-kokuei-okayama-bess-order-2026-11` | 200・PRERENDER・0 | 同上 |
| `/news/nc-izumo-aisho-juden-2026-11` | 200・PRERENDER・0 | 同上 |
| `/news/nc-omaezaki-ikeshinden-jukyu-2026-11` | 200・HIT・380 | 同上 |
| `/news/nc-karatsu-ochi-juden-2026-11` | 200・PRERENDER・0 | 同上 |
| `/news/taoke-nishimurayama-hiki-renkei-2026-11` | 200・STALE・654 | 同上 |
| `/news/taoke-tahara-ota-jukyu-2026-11` | 200・PRERENDER・0 | 同上 |
| `/news/kuradashi-gero-namegawa-start-2026-11` | 200・PRERENDER・0 | 同上 |

- 共通の確かめ（11 本とも）: `<title>` に記事の題名を含む・題名と lead が script の外の本文にある・title／lead／body に出る数字と数字＋単位・日付（計 83 個）がすべて script の外の本文にある（欠け 0）。
- HIT・STALE の age（363〜654 秒）は、21:38 のビルドの公開（21:42 頃）より後にほかの人（ユウの確かめか）が開いたときのキャッシュ＝このデプロイの内容。STALE は TTL を過ぎた印で、中身は新規 11 件を含んでいた。

## IndexNow

`reports/monthly-news-2026-12-01.indexnow-urls.txt` の 12 URL（新規 11 件＋`/news`）。dry run（12 件・鍵 `605d`…・本番の鍵のファイル 200 一致）→ `--apply`（22:02:15）→ **1〜12 件目 HTTP 200（受理）**。記録 `reports/monthly-news-2026-12-01.indexnow.json`。

## 申告

- 停止条件の操作 0（rm 系・push --force・.env の表示 0。`.env.local` は読み込みだけ）。microCMS の書込は news の POST 11 だけ。
- 一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\nw1201\`）にだけ作った（一次 14 本・projects／news の全件 GET・照合のスクリプト）。消していない。
- `_QUEUE.md` の 152 行を DONE にした（21:35 に一度「本番照合と IndexNow は未了」と書き、22:02 に完了へ書き換えた）。30 分後の確かめはユウ。CC は 1 回見て終えた。
- この PC の curl が 21:15〜21:28 の間に Vercel の確かめの対象になった。その間に、この PC から `/build-info.json` を 20 秒ごとに取っていた（約 38 回）。それが引き金かは分からない。

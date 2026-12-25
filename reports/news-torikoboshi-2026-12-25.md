# 取りこぼしニュース便 12/25 — ニュース 9 件 POST 報告（2026-12-25・CC・`_QUEUE.md` 222 行）

microCMS 書込は **news の POST 9 件だけ**（PATCH・DELETE・PUT 0）。projects・policy-events・events への書込 0（projects は GET だけ）。

## ■0 申告

- 読んだ便ファイル: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\取りこぼしニュース便_2026-12-25_ニュース9件_Claude_Code投入_ユウ.md`
  - 27,921 バイト・sha256 の先頭 16 桁 `8c3444df7dc9a1c9`（`_QUEUE.md` と一致）
- GO: `_QUEUE.md` 222 行（READY: ユウ 12/25 11:5x・GO: EDAさん 12/25 11:55「Goしてください」→ ユウが 11:56 に GO）。GO はこの 1 行だけ（221 行は READY のまま＝触っていない）。
- 実行開始: **2026-12-25 12:02 JST**・main の HEAD **`b4c5658`**（origin/main と同じ）
- 入力 JSON: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\news-import-2026-12-25_取りこぼしニュース便_原文照合済み_ユウ.json`
  - 19,465 バイト・最終更新 2026-12-25 11:50:20・sha256 の先頭 16 桁 **`abb5f59dad4d4e55`**（便の値と一致）。
  - `scripts/news-import-2026-12-25-torikoboshi.json` にコピーして使った（コピーの sha256 も同じ）。値は変えていない（原本も変更なし）。
- 他の GO 便とは同時に走らせていない。webhook は止めていない（9 件＝20 件以下）。金曜の週次ニュース便（12/25）より先に実行。
- #127: 新規 9 slug の本番 URL は POST の前に開いていない（重複確認は microCMS の GET）。

## ■1 ニュース POST（9 件）

### 手順と結果

1. **一次の取り直し**（POST の直前・12:03:26〜12:03:53）
   - 便の 11 本（9 件のうち新出光と JR西日本・中国電力は 2 本ずつ）を、**素の curl に `-L`**（`-A` なし・UA は curl のまま）で約 2 秒あけて 1 本ずつ取った。11 本とも **HTTP 200・転送 0 回**（403・404・タイムアウト 0＝POST を止めた件 0）。
   - PDF 8 本の sha256 の先頭 16 桁は **8 本とも便の表の値と同じ**（idex `44e07538c6f309fd`・energia `bff134df8a0ad710`・JALCO `e3b97a4ff6a66e86`・海帆 `1e1c8edcb82ad368`・SCE `b7dbf879df0cb42d`・グローム `713169fe71adf020`・ジェリービーンズ `24c36b152d7c4d00`・Birdman `d119d5a277b6b0d0`）＝ユウが 12/25 に読んだものと同じ資料。
   - PDF の文字化: 手元の道具で 3 通り（pdftotext〔Git 同梱の poppler〕の素の出力・`-layout`・Python の pdfplumber）。**グロームの PDF だけは pdftotext で文字にできなかった**（日本語の CMap `UniJIS-UTF16-H` が無いと出て 0 字）ので、pdfplumber（既に入っている）で文字にした（546 字・1 ページ）。ユウの写し（`02_計画・運営\取りこぼしニュース_元の資料_2026-12-25\` の .txt）は使っていない。新しい道具は入れていない。
   - HTML 3 本（住友電気工業・JR西日本〔Shift_JIS〕・オリックス）は script・style を除いた本文で照合。
   - 9 件の title・lead・body（URL を除く）に出る日付・数字・数字＋単位・「」の引用 **236 か所**を、その件の一次の文字（NFKC・カンマと空白を除く・異体字セレクタを除く）と機械照合（12/18 便の道具を PDF 用に直したもの）: **NG 5・どれも想定どおり**。
     - オリックス「25,000平方メートル」← 原文「約25,000m2」（m の後ろの 2 は上付き）。便の確認点どおり原稿が「平方メートル」と書いた。
     - Birdman「3カ月」「2カ月」← 原文「約３ヶ月間」「約２ヶ月の後ろ倒し」。便の確認点どおり原稿が「カ月」と書いた。
     - グローム「2026年7月」「2号」← 本文の当サイトの関連記事のリンクの文字（「第1号施設の試運転開始（2026年7月の発表）」「第2号施設の運用開始」）で、一次の内容ではない。
     - 否定テスト 6 通り（新出光の 1,990kW → 1,909kW・JALCO の 2027年5月頃 → 6月頃・海帆の 404,600,000円 → 404,500,000円・SCE のパワーコンディショナ 24台 → 42台・グロームの 2026年12月10日 → 9日・Birdman の 2026年8月24日 → 25日）で、6 通りとも変えた値の NG が新しく出た。
   - 便の確認点の言い回し **130 句**を一次の文字で照合（pdfplumber の文字・HTML の本文）: 126 句あり。無い 4 句は次のとおりで、どれも原稿の誤りではない。
     - 新出光「レドックスフロー電池を採用した当社初の系統用蓄電池事業」← 原文は「「レドックスフロー電池」を採用した当社初の系統用蓄電池事業」（かぎ括弧の有無だけ）。原稿は「同社初の…としている」。
     - 中国電力「具体的な案件の形成」← 原文は「具体的な案件形成や事業スキームなど」。原稿のリードは「具体的な案件の形成や事業スキームなどを、共同で検討する」（言い換え）。
     - JR西日本の HTML に「基本合意」と中国電力の PDF の URL が無い ← JR西日本のページは題名「中国地域を中心とした蓄電池事業に関する共同検討の開始について ～JR西日本と中国電力、地域のエネルギー課題の解決を目指し共創～：JR西日本」と、共同発表の PDF へのリンク（JR西日本の側の写し `items/261029_00_press_chugokudenryoku.pdf`）だけのページ。便の「題名と、中に共同発表の PDF へのリンクがあることだけを確かめる」は満たす（JR西日本の側の PDF は取っていない。本文の突合は便のとおり中国電力の PDF で行った）。
   - 「何の数字か」も一次で見た:
     - 新出光: 定格出力 1,990kW・電池容量 8,000kWh・商業運転開始日 2026年11月1日は新出光の設備概要、「容量8,000kWh（出力2,000kW×4時間…）」は住友電気工業の発表。原稿は 2 社を段落で分けて書いている。施工・保守は新出光ファシリティーズ（原文「施工会社・保守」）。
     - JALCO: 表の「蓄電所一式の引渡し・運転開始 2026年９月23日 → 2027年１月末」「需給調整市場での取引開始 2027年１月 → 2027年５月頃」は pdfplumber と素の出力で同じ並び（-layout の行ずれの心配なし）。「１～２か月程度遅れる可能性」・費用は「TAOKE ENERGY 株式会社が全額負担する予定」「当社グループに当該費用の負担は生じない見込み」。
     - 海帆: 表の蓄電所仕様は変更の前後とも「DC 8,128kW／AC 1,959.9kW」（DC の単位は原文が kW）。合計（税込）612,600,000円は前後とも同じ。日程の表「設備納品予定日 2026年６月 → 2027年５月」「運用開始予定日 2027年６月 → 2028年６月」は pdfplumber と素の出力で同じ並び。
     - SCE: 「2026年11月6日 系統連系受電」「11月30日 工事完了・引渡し」「12月9日 JEPX での運用開始」の区別は原稿のとおり。「今後、順次、需給調整市場及び容量市…」も原文にある。
     - グローム: 「2026年12月10日に…一次調整力市場への入札を行い、本日より運用を開始」。出力・容量は原文に無い（原稿にも書いていない）。
     - ジェリービーンズ: 「令和9年10月頃」は原文が和暦（原稿も和暦）。316百万円・333百万円・「受注案件の中止」・二次資源ホールディングス。
     - Birdman: 日程の表（2026年７月１日 工事完了・系統連系日／７月４日 運用開始日／９月４日 JEPX取引開始日／12月17日 一次調整力市場参入日）・AC 容量 1,999.9kW・DC 容量 8,128kWh（DC は kWh）・「本設備の仕様・容量等に変更はありません」。
2. **重複**（12:06:26〜54・microCMS の news を全件 GET＝**1,508 件**・`orders=-publishedAt,-createdAt`・id・slug の重複 0）:
   - 9 slug とも既存 0。一次 11 本の URL を sourceUrl か本文に持つ既存 0。題名に「長洲」「新出光」「下松」「JR西日本」「西日本旅客」「成田」「SOIT」「KTD」「SCE」「ジェリービーンズ」「JBサステナブル」「藤枝」「京丹後」「二次資源」を含む既存 0。
   - 題名に「JALCO」1（大田原＝別の設備）・「米原」「湖東」1（`pr-2025-02-04-co43349-17`＝2025 年のテスラの別の発表）・「海帆」1（`pr-2025-07-15-co13775-18`＝エコ革との業務提携）・「周南」3（NC周南市湯野＝別の設備）・「長州」1（長州産業製蓄電池）・「エスクリプト」1（RE100電力のアグリゲーション）・「豊岡」2（グロームの 7 月の試運転・日本蓄電池の NC豊岡市但東町）・「グローム」3・「長浜」3（fantasista・NC長浜市三川町＝別の設備）・「Birdman」2・「境港」2 は、どれも別の出来事。
   - 便が挙げた近いもの 11 本は 11 本とも存在し、題名を見て別の出来事と確かめた（グロームの 7 月の試運転・西方町の運用開始と引渡し・Birdman の 7 月の運用開始・RE100電力の 2 本・大田原・由布と米沢・2025 年の米原湖東・NC周南市湯野・エンブルーの境港市新屋町）。
3. **当サイトへのリンク先 4 つ**（POST の前）: microCMS の GET で news `glome-hd-toyooka-1-bess-shiunten-2026-07`（id `32e318f634`）・`glome-nishikata-no2-unyou-2026-11`（id `121mq4jtsw`）・`birdman-sakaiminato-bess-unten-2026-07`（id `ayvqsuf_15v`）、projects `orix-maibara`（id `4femtpowh`・米原湖東蓄電所〔オリックス・東芝プラント〕）が実在。4 つとも除外の一覧に無く、本番で 200（12:07:18〜35・既存のページ＝書込の対象ではない）。ニュースの詳細ページの本文は `linkifyHTML` を通るが、既存の `<a>` の中は触らない作り（`src/lib/linkify.ts`）＝リンクはそのまま出る。
4. **CATEGORY_OVERRIDE** に 9 slug を足した（`scripts/import-news.ts`・経緯コメント「取りこぼしニュース便 12/25（2026-12-25 起草・10/28〜12/17 の発表・PR TIMES に出ていない発表）— 各件の _category（ユウ原稿）を正とする」）。値は各件の `_category` と全部一致することを機械で確かめた（連系 5・開発計画 3・技術 1）。合わせ先として便が挙げた 3 slug の既存の値も同じ区分（`soden-kainan-unten-2026-12` 連系・`qenest-sano-primary-reserve-entry-2026-10` 連系・`tess-2sites-delivery-2026-12` 技術）。`npx tsc --noEmit` は exit 0・誤り 0 件。
5. **dry run**（12:08:06）: ok 9（新規 9・skip 0・err 0）。
6. **パイロット** `--limit 2 --apply`（12:08:33〜38）: 新出光（id `a-xz81oxzm2c`）・JR西日本と中国電力（id `gbx5s6zxr`）→ GET 照合（title・lead・body・tags・sourceName・sourceUrl・category）全欄一致。
7. **残り 7 件** `--skip 2 --apply`（12:08:52〜12:09:03）: ok 7・err 0。news 1,508 → **1,517**。
8. **全 9 件の GET 照合**: 9 件とも全欄一致（オリックスの本文の `O&amp;M` は原稿の JSON がもともと `&amp;`＝そのまま一致）。
9. **本文の当サイトへのリンク**（POST の後の GET）: 4 本とも `href` が原稿のまま相対パスで保存されている（`/projects/orix-maibara`・`/news/glome-hd-toyooka-1-bess-shiunten-2026-07`・`/news/glome-nishikata-no2-unyou-2026-11`・`/news/birdman-sakaiminato-bess-unten-2026-07`、各 1 回）。落ち・書き換わり 0。

| slug | id | category | publishedAt（JST） |
|---|---|---|---|
| idex-nagasu-rf-unyou-2026-10 | a-xz81oxzm2c | 連系 | 12:08 |
| jrwest-chugoku-epco-bess-kyodo-kento-2026-10 | gbx5s6zxr | 開発計画 | 12:08 |
| jalco-narita-shinsui-enki-2026-11 | ue3zepcu0pm | 開発計画 | 12:08 |
| orix-maibara-koto-134mw-unten-2026-11 | 6k-5ipc7wu | 連系 | 12:08 |
| kaihan-soit31-sashikae-2026-11 | 0yrbp26p20q | 開発計画 | 12:08〜09 |
| sce-choshu-shunan-unyou-2026-12 | 6q_snk5h80 | 連系 | 12:09 |
| glome-toyooka-tanto-primary-2026-12 | 9__-xzntx-ls | 連系 | 12:09 |
| jellybeans-jbs-3sites-chushi-2026-12 | a9hqgrf85b | 技術 | 12:09 |
| birdman-sakaiminato-primary-entry-2026-12 | apoc158gk294 | 連系 | 12:09 |

- 原稿からの変更: なし（JSON のまま送った）。画面の日付は POST の時刻（2026-12-25）。発表日は各件のリードにある（便のとおり）。

## ■2 projects の同定照合（読むだけ・書込 0）

projects を全件 GET（12:06・**453 件**・id の重複 0）。name・city・operator・本文などに地名・社名を含む行を探した。

- `orix-maibara-koto-134mw-unten-2026-11`: `orix-maibara`（米原湖東蓄電所〔オリックス・東芝プラント〕）が同じ設備。

| 欄 | projects `orix-maibara` | 発表（オリックス 2026-11-24） |
|---|---|---|
| 事業者 | operator「オリックス」・epc「東芝プラントシステム」 | 「オリックスが事業主体として事業全体の管理」 |
| 規模 | outputMw 134・capacityMwh 548 | 定格出力134MW・定格容量548MWh |
| 時期 | cod「2026-12-01」 | 「12月1日より…商業運転を開始」・商業運転開始日 2026年12月1日 |
| 状態 | status「稼働中」 | 商業運転の開始 |
| 市場 | marketParticipation「長期脱炭素」 | 「2027年4月から同制度を活用した運営を開始」 |
| O&M | 本文に「蓄電所の運営・維持管理業務（O&amp;M）をオリックス・リニューアブルエナジー・マネジメント株式会社が担います」の引用あり | 同じ |
| 出典 | sourceUrl が今回の一次と同じ URL（revisedAt 2026-12-03） | — |

  - 食い違い 0（すでに 12/1 の値を持っている＝起草メモのとおり）。
- `idex-nagasu-rf-unyou-2026-10`: 「長洲」「新出光」「名石浜」を含む行は `js-tamana-nagasu-bess`（熊本県玉名郡長洲町の系統用蓄電所〔J＆S蓄電〕・operator J＆S蓄電合同会社・outputMw 1.999・capacityMwh 8.4・cod「2024年10月」・稼働中・出典 JFE エンジニアリング）の 1 行だけ＝同じ町の別の設備（事業者も値も違う）。**新出光の長洲蓄電所の行は無い**。
- `kaihan-soit31-sashikae-2026-11`: 「霧島」を含む行は `kirishima-bess`（霧島蓄電所・鹿児島県霧島市・operator 合同会社霧島蓄電所・outputMw 1.99・capacityMwh 8.128・cod 空・稼働中・sourceUrl `https://www.jpn-energy.jp/news/release/entry-472.html`〔日本エネルギー総合システム〕・本文の所在地は「鹿児島県霧島市」まで〔溝辺町の記載なし〕）。海帆が取得をやめた KTD-19 蓄電所（霧島市溝辺町）と同じ設備かどうかは、発表からは分からない（同じと決めていない）。ほかに「霧島」を本文に含む行 2（`gec-miyoshi-bess`＝広島県三次市・`pr-co113700-bess-5`＝日本エネルギー総合システムの計画中の行）。「薩摩川内」「田海」「SOIT」「KTD」「海帆」を含む行 **0 件**＝SOIT-31 の行は無い。
- `glome-toyooka-tanto-primary-2026-12`: 「グローム」「福山医療器」を含む行は `glome-nishikata-kanai-2465-bess`（第2号施設・栃木市西方町金井・稼働中・cod 2026-11-04・需給調整市場）の 1 行だけ。「豊岡」「但東」を含む行 **0 件**＝第1号施設の行は無い（news の `pr-2026-03-11-co161802-45` の日本蓄電池「NC豊岡市但東町蓄電所」とは、同じ設備かどうか発表からは分からない＝同じと決めていない）。
- `birdman-sakaiminato-primary-entry-2026-12`: 「境港」を含む行は `namiju-sakaiminato-bess`（境港市新屋町1158蓄電所・株式会社NAMIJU・建設中）の 1 行だけ＝別の設備。「Birdman」「高松町」を含む行 **0 件**＝Birdman の境港市高松町の設備の行は無い。
- `jalco-narita-shinsui-enki-2026-11`: 「成田」「JALCO」を含む行 **0 件**。
- `sce-choshu-shunan-unyou-2026-12`: 「周南」を含む行は `nc-shunan-yuno`（NC周南市湯野蓄電所・日本蓄電池）と `pr-co161802-yamaguchi-2`（日本蓄電池・city に「【日本蓄電池株式会社】山口県周南市」）の 2 行＝どちらも日本蓄電池の別の設備。「長穂」「エスクリプト」「SCE」を含む行 0 件（「長州」は `js-tamana-nagasu-bess` の本文の「長州町」＝表記の注記で無関係）。
- `jrwest-chugoku-epco-bess-kyodo-kento-2026-10`・`jellybeans-jbs-3sites-chushi-2026-12`: 個別の設備が無い／中止のため同定していない（便のとおり）。
- projects への追加・更新はしていない（ユウの別の projects 便）。

## ■3 本番照合（素の URL・script を除いた初期 DOM）

- webhook のビルド: POST 9 件で `b4c5658` に 9 本（12:08:46〜12:09:14 に開始）。
  - 12:08:46 開始の 1 本（`CT8MaU…`・パイロット 2 件〔12:08:33〜38〕の後・残り 7 件〔12:08:52〜12:09:03〕の前に開始）が **12:22:09 に success**。
  - **最後の POST（12:09:03）の後の 12:09:14 開始の 1 本（`6Qp6Kh…`）が 12:29:44 に success＝公開**。ほか 7 本は 12:29:44〜45 に取り消し（Canceled from the Vercel Dashboard＝失敗ではない）。
  - `/build-info.json` の builtAt **12:25:21**。待つ間は本番を見に行かず、GitHub の commit の状態だけを 1 分ごとに見た。
- 照合（12:30:55〜12:31:58・1 本ずつ 5 秒あけ・1 回だけ・403 の challenge〔X-Vercel-Mitigated〕は出なかった）:

| ページ | HTTP・x-vercel-cache・age | 確かめたこと |
|---|---|---|
| `/build-info.json` | 200・PRERENDER・0 | builtAt 2026-12-25T12:25:21+09:00 |
| `/news` | 200・HIT・age 53（Date 12:30:06＝公開〔12:29:44〕の後の生成） | 「**1264件中**」（12/18 の 1,255 件＋9）・新規 9 件の題名 9/9 が本文に。一覧の時系列の部分の先頭（7〜15 番目のリンク。1〜6 番目は上の固定の深掘りの枠）が新規 9 件＝新しい出来事が一覧の上に並んだ |
| 新規 9 本 `/news/{slug}` | 9 本とも 200・PRERENDER・age 0（12:31:07〜58） | 9 本とも `<title>` と本文に題名・リード・本文の段落 **29/29**・数字 **103 個**（9 件の title・lead・body の数字）が script の外の本文に全部ある |
| 当サイトへのリンク 4 本 | — | 本文（`article-body` の枠の中）に `href="/projects/orix-maibara"`・`href="/news/glome-hd-toyooka-1-bess-shiunten-2026-07"`・`href="/news/glome-nishikata-no2-unyou-2026-11"`・`href="/news/birdman-sakaiminato-bess-unten-2026-07"` の **4/4**。リンク先 4 つは POST の前に本番で 200（■1 の 3） |

- STALE は無かった（解消見込み時刻の併記は不要）。

## IndexNow

`reports/news-torikoboshi-2026-12-25.indexnow-urls.txt` の 10 URL（新規 9＋`/news`）。dry run（10 件・本番の鍵のファイル 200 一致・鍵 `605d…`）→ `--apply`（12:32:36）→ **1〜10 件目 HTTP 200（受理）**。1 回だけ。記録 `reports/news-torikoboshi-2026-12-25.indexnow.json`（鍵は記録に無い）。

## 申告

- 停止条件の操作 0（rm 系・push --force・.env の表示 0。`.env.local` は読み込みだけ）。microCMS は news の POST 9 と GET（news・projects）だけ。一次の取得は素の curl だけ（UA の偽装・ブラウザ・ミラー 0）。
- 一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\tk1225\`: `src\`〔一次 11 本と文字にしたもの・ヘッダ〕・`prod\`・`urls.txt`・`prod_urls.txt`・`map.json`・`mut.json`〔否定テスト〕・`numcheck.py`・`phrases.py`・`plumb.py`・`chknews.py`・`href_check.ts`・`get_all.ts`・`get_check.ts`・`news_all.json`・`news_after.json`・`projects_all.json`・`dry.log`・`pilot.log`・`rest.log`・`tsc.txt`・`deploy_wait.log`・`_QUEUE.before222.md`・`done_222.txt`）にだけ作った。消していない。
- 便の起草メモの「見つけたこと（宿題）」（既存の `birdman-sakaiminato-bess-unten-2026-07` の出典が TDnet で 404）は、この便に入っていないので触っていない（次の小さな直し便でユウが出す）。
- `_QUEUE.md` の 222 行を DONE にした（221 行は READY のまま）。30 分後の本番の確かめはユウ。CC は 1 回見て終えた。

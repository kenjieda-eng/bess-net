# 週次政策 12/25 — policy-events POST 6・PATCH 11 の報告（CC・`_QUEUE.md` 227 行）

## (0) 読んだ原稿

- 原稿: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\週次政策_policy-calendar投入_2026-12-25.md`（最終更新 2026-12-25 16:45・87,197 バイト・sha256 の先頭 16 桁 `835f67e48470a81b`＝`_QUEUE.md` と一致）
- 値の正: 同フォルダの `週次政策_policy-calendar投入_2026-12-25.data.json`（最終更新 2026-12-25 16:45・66,365 バイト・sha256 の先頭 16 桁 **`2d5328c0ace7be29`**＝原稿の値と一致）。post[] 6 件（うち `optional: true` が ④⑤⑥）・patch[] 11 件。リポに `reports/weekly-policy-2026-12-25.data.json` として写した（値は変えていない・写しの sha256 も同じ）。
- OneDrive の正本を読んだ（リポ直下の同名フォルダではない）。
- GO: `_QUEUE.md` 227 行（READY: ユウ 12/25 18:57・GO: EDAさん 12/25 20:05「全てすすめてください　任せます」＝追加 6 件と既存 11 件の PATCH の事前承認・任意の ④⑤⑥ も入れる）。226 行（週次ニュース便）が DONE になってから着手した（同時に走らせていない）。READY の解説の便（221 行）は触っていない。
- 実行開始: **2026-12-25 20:40 JST**・main の HEAD **`1a0c1da`**（226 行の commit）。webhook は止めていない（書込 17 件＝20 件未満）。
- 道具: `scripts/post-policy-events-2026-12-25.ts`（新規・`scripts/post-policy-events-2026-12-18b.ts` の写し）。既定 dry run・本実行は `--apply`。12/18b からの変更は:
  1. 事前の重複確認の語の組を原稿 §4 手順 1(b) の 6 行に（回の番号だけを語にしない）。
  2. **PATCH B の条件**: `--cond-b-html=<OCCTO の 23.html を素の curl で取ったファイル>` の本文に「第23回グリッドコード検討会は、開催済」があるときだけ B を流す（無い・ファイルが無いときは B を書かずに中止）。
  3. **PATCH C/D/E の日付の確かめ**: 実行日（JST）が 2026-12-25 でなければ、その 3 行は書かずに中止（「2026年12月25日時点」を直してから流すため）。今回は実行日 2026-12-25＝そのまま送った。
  4. 時刻の判定の表示: `_startJst` の無い行（開催済みの ②③⑤⑥）は「時刻の判定: なし（開催済みの行）」と出す（12/18b の写しは「開始 undefined」と出ていた・判定そのものは同じ）。
  - PATCH の set は、12/18b の写しが既に「set の各キーをそのまま PATCH の本文に入れる」形だった（status と sourceUrl の両方を送れる）ので変えていない。
- 任意の行（④⑤⑥）: GO の言葉どおり入れた（`--exclude` なし）。
- **経産省・監視等委の一次は CC では確かめていない**（原稿 §4 のとおり。POST ①〜⑥・PATCH I/J/K の出典の www.meti.go.jp・www.egc.meti.go.jp には一度も取りに行っておらず、sourceUrl の生死確認もしていない。原稿の、ユウが 2026-12-25 16:2x〜16:4x JST に PC の内蔵ブラウザで読んだ逐語を正とした）。

## (1) 確かめ

1. **一次の取り直し**（PATCH A〜H・素の curl・UA なし・2 秒あけ・20:40:54〜20:41:15）: 8 本とも 200。原稿 §3 の「一次照合」と同じ状態かを、機械で見た（`wp1225\chksrc.py`）。
   - A `iinkai/chousei_jukyu/125.html`: 更新日：2026年12月24日・「第125回調整力及び需給バランス評価等に関する委員会は、開催済です。」・会議室・配布資料 3 点の件名（「_関西電力送配電株式会社提出資料」つき）・録画の 2 文・「Webex」＝原稿どおり。
   - **B `iinkai/gridcode/23.html`: 本文に「第23回グリッドコード検討会は、開催済みです。」・更新日：2026年12月25日**（原稿の 16:3x の観測は更新日 12/23・「開催済」なし＝開催の後に更新された）。原稿の条件の形「…は、開催済です。」とは「済み」の送り仮名だけが違い、「開催済」の文言はある＝**条件を満たすと判断して B を流した**。B の置換後の文はこの 1 文を引用していないので、送り仮名の差は送る文に入らない。配布資料 5 点の件名は原稿どおり。ページには検討会当日の録画（Webex）も載っていたが、原稿 §4 のとおり本便の replace 以外は書き足していない。
   - C `iken/2026_261211_youryou_gyoumumanual_ikenboshu_1.html`: `<title>` の頭に「＜募集終了＞」・更新日：2026年12月24日・「本意見募集は終了しました」・「頂いたご意見につきましては、内容を確認し、後日結果を公表します。」＝原稿どおり（結果はまだ）。
   - D・E e-Gov 案件詳細 620340106・620340105（GET `/pcm/`〔404・SESSION cookie だけ〕→ POST `/pcm/detail?CLASSNAME=PCMMSTDETAIL&id=…&Mode=0`・空の本文）: 2 本とも「受付締切」・受付締切日時 2026年12月23日23時59分／2026年12月24日23時59分・620340106 に「※この案件については、すでに意見募集は終了していますので…」＝原稿どおり。
   - F e-Gov 結果公示 195260077（POST `/pcm/1040?CLASSNAME=PCM1040&id=195260077&Mode=1`）: 2026年12月23日・79・「無」が在る。G 860202606: 2026年12月25日・11・「有」・総務省令第135号・告示第442号・第443号（「第443」と「号」の間に改行＝空白を除いて一致）・備考の 2 文・「提出された意見及び総務省の考え方」「報道発表資料」＝原稿どおり。
   - F・H 環境省 `press/press_05967.html`: 「公布：令和８年12月23日（水）」「施行：令和９年４月１日（木）」「※一部表現の適正化に係る改正事項については、公布日施行」・３の 1 文（「本省令は、令和８年12月18日（金）に閣議決定し、本日公布された「…政令」と同日の令和９年４月１日（木）に施行される予定です。」）・「これらの廃棄物の保管基準や委託契約書・産業廃棄物管理票の記載事項等を定める」＝原稿どおり。
   - **「」の逐語の照合**（`wp1225\quotes.py`）: PATCH A〜H の置換後の文の「」（入れ子も外側も）**44 か所**を、その行の一次（上の HTML・OCCTO の新着 JSON・PDF 4 本〔第125回 資料2・第23回 資料4・資料5・環境省 別添3〕を素の curl で取り pdftotext 素・`-layout`・pdfplumber の 3 通りで文字にしたもの）と、空白を除いて照らした。無いと出たのは 3 か所で、どれも中身は一致:
     - B「1機種あたり最大数千万円程度（事業者が負担する蓄電所の導入費用として1-2%程度）のコスト増となる見込み。」: 資料4 p.27 の表の隣の列の「－」が 3 通りとも文の途中に割り込んでいた（「…1機種あたり最 － 大数千万円…」）。pdfplumber の表の取り出し（セル単位）では、そのセルは「開発費用および認証試験費用の増加により、1機種あたり最大数千万円程度（事業者が負担する蓄電所の導入費用として1-2%程度）のコスト増となる見込み。」で、引用と一致。
     - H の 2 か所（「令和８年12月23日（水）に公布、令和９年４月１日（木）に施行される予定」「この政令は、令和九年四月一日から施行する。」）: 置換元（今の description）にもある文で、置換後に残るだけ（12/18 便で書いたもの・今回の一次の press_05967 ではなく 12/18 の press_05963 と政令の附則が出典）。
   - POST ①〜⑥・PATCH I/J/K は取りに行っていない（上の (0)）。
2. **事前の重複確認**（#87・全件 GET）: policy-events **全 171 件（kind 未設定 123・業界 48）**＝原稿の値と同じ。
   - (a) POST の 6 slug は 0 件。
   - (b) 欄ごとの語の組: ① sourceUrl に「20261228_1k」・title に「第15回」＋「次世代電力系統」0 件／② sourceUrl に「emissions_trading/012」・title に「第12回」＋「排出量取引」0 件／③ sourceUrl に「027_haifu」・title に「第27回」＋「制度設計・監視」0 件／④ sourceUrl に「20270107_1k」・title に「第122回」＋「調達価格」0 件／⑤ sourceUrl に「026_haifu」・title に「第26回」＋「制度設計・監視」0 件／⑥ sourceUrl に「smart_power_grid_wg/014」・title に「第14回」＋「次世代電力系統」0 件。
   - (c) PATCH の 11 件: slug から解決した id は 11 件とも原稿の id と一致。updatedAt・status・sourceUrl・description の文字数も 11 件とも原稿の expected と一致（中止 0）。
3. **select の実在**（#106）: eventType「重要会議」・status「予定」「終了」・category「重要会議」「公表」「需給調整市場」は v4 スキーマの選択肢に実在・配列。kind・relatedTopics・eventTopics は []。endDate・registrationDeadline・venue・location は送っていない。
4. **時刻の判定**: 実行時刻（JST 2026-12-25 20:45）は ①（2026-12-28 12:30 JST まで）・④（2027-01-07 14:30 JST まで）とも前＝書いてよい。②③⑤⑥ は開催済みの行で判定なし。
5. **条件・判定が効くことの確かめ**（dry run・書込 0）: B を `--cond-b-html` なしで流す → 「B の条件: 満たさない（--cond-b-html が無い）」で中止／「開催済」の無い偽のページを渡す → 中止／① の開始を 2026-12-25 20:00 に変えた写しで流す → 「実行時刻が開始の 30 分前（2026-12-25 19:30 JST）を過ぎている」で中止。
6. **dry run**（20:44:13）: POST 6・PATCH 11・中止 0・失敗 0。PATCH は 11 件とも置換元がちょうど 1 回、置換後の description の文字数が原稿の `_afterLen` と一致（A 472→699・B 513→1,383・C 754→894・D 1,308→1,378・E 486→556・F 786→1,186・G 708→1,063・H 1,048→1,377・I 235→315・J 221→433・K 196→290）。

## (2) 書込

- **本実行**（20:45:02〜20:45:36 JST）:
  - **POST 6**（① → ⑥）: 6 件とも **全 12 field が送信値と一致**（#106）。① `6116jbfly`・② `d9h9kxj0bix5`・③ `s6--dd_tm1`・④ `e9wyeakjxlb`・⑤ `5j5ac4r6n`・⑥ `pt4hoxgux`。
  - **PATCH 11**（A → K）: 11 件とも「送った field が送信値と一致・送っていない field の変化 0」（#106・#122）。送った field は A〜E: status・description／F〜H: description／I〜K: status・sourceUrl・description。
  - 後の件数: **全 177 件（kind 未設定 129・業界 48）**＝原稿の期待（171 → 177〔129〕）と同じ。
- POST 6 件・skip 0 件（時刻の判定で止めた行 0・重複で止めた行 0）。PATCH 11 件・skip 0 件（B は条件を満たして流した）。
- **冪等の確かめ**（dry run で再実行）: POST 0・PATCH 0・**skip 17**（POST 6 は slug 既存・PATCH 11 は全項目が適用済み）・中止 0。
- 記録: `reports/weekly-policy-2026-12-25.dry.json`・`.apply.json`・`.rerun.json`。microCMS の呼び出しは本実行で GET 49・POST 6・PATCH 11。

## (3) 原稿からの変更点

**なし**（POST 6 件・PATCH 11 件とも JSON のまま送った）。
- PATCH C・D・E の「2026年12月25日時点」は、実行日が 2026-12-25 なので置き換えていない（C の結果はまだ「後日結果を公表」・D・E は「受付締切」のまま＝上の (1)）。
- status の置換（A〜E・I〜K：→「終了」）と sourceUrl の置換（I・J・K：開催案内 → 会議のページ）は JSON の set のとおり:
  - I `https://www.meti.go.jp/shingikai/information/2026/20261221_1k.html` → `https://www.meti.go.jp/shingikai/enecho/denryoku_gas/jisedai_kiban/stable_power_supply_wg/009.html`
  - J `https://www.meti.go.jp/shingikai/information/2026/20261225_3k.html` → `https://www.meti.go.jp/shingikai/energy_environment/doji_shijo_kento/027.html`
  - K `https://www.meti.go.jp/shingikai/information/2026/20261224_2k.html` → `https://www.meti.go.jp/shingikai/santeii/121.html`

## (4) 本番の確認

- webhook のビルド（GitHub の commit status・`1a0c1da`）: 書込 17 件で 17 本（20:45:14〜20:45:43 に開始）。**最後の 1 本（`5RQY77…`・20:45:43 開始＝最後の書込〔20:45:36〕の後）が 20:53:53 に success**。間の 16 本は「Canceled from the Vercel Dashboard」（状態は failure・失敗ではない）。ほかに 226 行の commit の push のビルド（`4wmDJz…`・20:39:59 開始・20:46:44 success＝書込の前のデータ）。`/build-info.json` の builtAt **20:49:35**。待つ間は本番を見に行かず、GitHub の commit の状態を 1 分ごとに見た。
- 素の URL（キャッシュよけの引数なし・#112）を curl で 1 回（20:54:36 `/policy-calendar`）:

| ページ | HTTP・x-vercel-cache・age | 確かめたこと |
|---|---|---|
| `/policy-calendar` | 200・**PRERENDER・age 0**（Date 20:54:36 JST）・734,188 バイト | JSON-LD の **numberOfItems 119**（原稿の期待 113 → 119）。**①〜⑥の題名と description が 6/6** script の外の本文に（各 1 回）。**PATCH A〜K の置換後の description の全文が 11/11**（各 1 回）。I・J・K の新しい sourceUrl（`stable_power_supply_wg/009.html`・`doji_shijo_kento/027.html`・`santeii/121.html`）のリンクが各 1 本、古い開催案内（`20261221_1k`・`20261225_3k`・`20261224_2k`）は 0 |

- 30 分後の確かめ（鉄則 #5）は原稿 §4 手順 8 のとおりユウに任せる（CC は待っていない）。
- この報告の commit は道具・データの写し・記録だけ（ページは変わらない）。

## IndexNow

`reports/weekly-policy-2026-12-25.indexnow-urls.txt` の 1 URL（`/policy-calendar`）。dry run（1 件・本番の鍵のファイル 200 一致・鍵 `605d…`）→ `--apply`（20:55）→ **HTTP 200（受理）**。記録 `reports/weekly-policy-2026-12-25.indexnow.json`（鍵は記録に無い）。

## (5) 申告・気づき

- 停止条件の操作 0（rm 系・push --force・.env の表示 0。`.env.local` は読み込みだけ）。microCMS は policy-events の POST 6・PATCH 11 と GET だけ。経産省・監視等委のページには一度も取りに行っていない。PDF は curl でだけ取った（ブラウザでは開いていない）。
- 一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\wp1225\`: `src\`〔一次 HTML 8 本・e-Gov の cookie・OCCTO の新着 JSON〕・`pdf\`〔PDF 4 本と文字 3 通り〕・`chksrc.py`・`quotes.py`・`dry.log`・`apply.log`・`rerun.log`・`late-test.data.json`・`gc23-fake.html`〔条件の試験の写し〕・`tsc.txt`・`prod\`）にだけ作った。消していない。
- `npx tsc --noEmit`（道具のファイル）は exit 0。
- ユウへ: B の一次（OCCTO の第23回のページ）は 12/25 に更新され「開催済みです。」（送り仮名つき）と録画（Webex）が載った。B は置換どおりに流し、録画のことは書き足していない（次の便で）。A の第125回のページにも録画の文が載っている（A の置換に入っている）。

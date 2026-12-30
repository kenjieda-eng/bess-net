# projects 便（2026-12-30）— 12/28 の週次ニュース便で一次を読んだ 2 か所を蓄電所一覧に足す（POST 2）

microCMS `projects` の **POST 2**。PATCH・DELETE・PUT・301・除外・訂正履歴・更新履歴 0（便のとおり）。リポは POST の計画の道具（12/27 の写し）・計画の写し・書込の記録・資料名の台帳 2 件。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\projects便_薩摩伊佐と高取町清水谷の追加_POST2_Claude_Code投入_2026-12-30起草_ユウ.md`（11,328 バイト・sha256 の先頭 16 桁 `f2e26f3e611f77b0`＝`_QUEUE.md` と一致） |
| 計画 | 同フォルダの `projects-plan-2026-12-30_Y_薩摩伊佐と高取町清水谷の追加_一次照合済み_ユウ.json`（7,362 バイト・sha256 の先頭 16 桁 `a8d4c410a3b1432e`＝便と一致）。リポに `reports/projects-plan-2026-12-30-Y_ユウ.json` として写した（写しの sha256 も同じ・否定テストの後も同じ） |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 240 行（GO: 12/30 11:30・EDAさん 12/30 11:30「Goしてください」） |
| 開始 | 2026-12-30 11:38:27 JST・HEAD `7f57f2f`（239 行の報告の commit）・ほかの node・tsc のプロセス 0 |
| 道具 | `scripts/build-projects-posts-2026-12-30.ts --part=Y`（GET だけ・`build-projects-posts-2026-12-27.ts` の写しで表だけ変えた）→ `scripts/apply-projects-2026-12-03.ts --plan=reports/projects-satsumaisa-takatori-posts-2026-12-30.json`（`runApplier`・既定 dry run）。記録は `reports/projects-satsumaisa-takatori-posts-{dry,apply,rerun}-2026-12-30.json` |
| 停止条件 | rm 系 0・push --force 0・.env 表示 0（読み込みのみ）・microCMS は POST 2 と GET だけ（PATCH・DELETE・PUT 0）・webhook は止めていない・ほかの GO 便と同時に走らせていない |

## (1) 照合と書く前の確かめ

- **一次 2 本**を素の curl で取り直した（11:38:27〜11:38:30 JST・2 秒あけ・`-L`・ブラウザのふりをする UA なし）。

| 鍵 | 一次 | HTTP・バイト | sha256 の先頭 16 桁 | 便の表との比較 |
|---|---|---|---|---|
| SCE25 | エスクリプトエナジー 2026-12-25 の開示（同社のサイトの PDF） | 200・518,614 | `d096c6569f6a7056` | 同じ（控えの PDF とも同じ） |
| NC25 | 日本蓄電池 2026-12-25 のリリース（PR TIMES・web） | 200・249,303（`prtimes.jp` → 301 → `prtimes.com` の同じパス） | `72026549406269f4` | 便は `a86a6752452ae75f`（バイト数は同じ・PR TIMES のページの動く部分の差）。`dateModified` 2026-12-25 11:20:36＝改訂なし。`<title>` は計画の題＋「 \| 日本蓄電池株式会社のプレスリリース」 |

- **照合**（scratchpad の `pj1230\` で、12/27 と同じ `check_pj.py`。NFKC にして空白を除き、**各行の `own_primary` の一次だけ**に照らした。本文の「」は入れ子を外側で 1 つに数え、出典リンクの `<a>` の中は数えない）。照らした文字は 3 通り:
  - **A（便の決まりの形）**: SCE25 は控えの `.txt`（バイト数と sha256 が同じ）、NC25 は手元の HTML から取り出した文字 → **`ev` 17/17・「」 20/20・合わない 0**。
  - **B**: SCE25 は手元の pdfplumber、NC25 はユウの控えの `.txt` → 同じ（17/17・20/20・0）。
  - **D（手元だけ）**: SCE25 は pdfplumber、NC25 は手元の HTML → 同じ（17/17・20/20・0）。

| 行 | 照らした一次 | `ev` | 本文の「」 | 出典リンク |
|---|---|---|---|---|
| B1 `sce-satsuma-isa-bess` | SCE25 | 10/10 | 12/12 | 1 |
| B2 `nc-takatori-shimizudani-bess` | NC25 | 7/7 | 8/8 | 1 |

  - 否定テスト 4 通り（B1 の ev「２MW／８MWh」→９MWh・B1 の本文「2027 年２月（予定）」→３月・B2 の ev「2026年12月21日」→12日・B2 の本文「株式会社 カンドー」→カンドウ）で 4 通りとも NG を出した（写しは scratchpad にだけ作った）。
- **書く前の確かめ**（GET だけ・11:39:26）:
  - slug 2 つは 0 件。
  - projects を全件 GET した（**459 件**・id の重複 0）。`PROJECTS_301` の 301 元 63 件を除くと 396 件。
  - 鹿児島県の行は 6 つで、伊佐・大口・薩摩伊佐を名前か市区町村に持つ行は無い。奈良県の行は 0。
  - 全件（301 元も含む）で、「高取」「清水谷」「高市郡」「伊佐」「大口牛尾」と、一次 2 本の URL を持つ行は 0。
  - 名前・事業者・EPC の語（エスクリプト・SCE・エネフォワード・日本蓄電池・カンドー・NC）で出た行は、便が挙げた `sce-choshu-shunan-bess`、エネフォワードの別の 3 行（`pr-co176494-bess`・`pr-co176494-okayama`〔岡山県備前市〕・`pr-000kwh-bess`〔佐賀県伊万里市〕）、日本蓄電池の NC の各行。どれも所在地が違い、同じ設備だと示すものは無い。
- **dry run**（11:40:09）: POST 2（B1 は 12 field、出力・容量・事業者・運転開始を入れない B2 は 9 field）・中止 0・失敗 0・生の文字列の不一致 0。
- **#127**: 書込の前に、新しい 2 ページ・`/projects`・事業者ページ・ニュース 2 ページは本番で開いていない。奈良県のページだけは、前の記録のために 11:42:56 に 1 回取った（このページは、ビルド時に作る県別の案件数と変電所の静的な一覧だけを読み、実行時に microCMS の projects を読まない）。

## (2) 書込と GET 照合

- **POST 2**（11:40:24・11:40:26 JST）: 2 件とも **全 field が送信値と一致**（#106・applier の照合）。別に GET して、状態の select（建設中）が落ちていないことと、空にした欄が欄ごと無いことも確かめた。→ dry run の再実行（11:40:36）: **skip 2**。

| | slug（id） | GET で読み戻した値 |
|---|---|---|
| B1 | `sce-satsuma-isa-bess`（`tm-8umvfd`） | SCE薩摩伊佐蓄電所・**建設中**・2／8・鹿児島県 伊佐市大口牛尾・事業者 エスクリプトエナジー株式会社・EPC 株式会社エネフォワード・運転開始 欄なし・市場 空・本文 903 字 |
| B2 | `nc-takatori-shimizudani-bess`（`caq2511dgss1`） | NC高取町清水谷蓄電所・**建設中**・出力 欄なし／容量 欄なし・奈良県 高市郡高取町・事業者 欄なし・EPC 株式会社カンドー・運転開始 欄なし・市場 空・本文 589 字 |

- **webhook**: POST 2 件で `7f57f2f` に 2 本のビルドが走った（CyyiCw 11:40:33 開始 → **11:49:01 success**・EXEzqz 11:40:36 開始 → **11:55:56 success**）。今回は前の 1 本が Canceled にならず、2 本とも最後まで走った（12/28 の 238 行と同じ）。

## (3) 台帳・build・事業者の判定の前後

- **資料名の台帳** `src/data/source-documents.json` に **2 件**（637 → 639・一次 2 本はどちらも未登録だった）。SCE25 の `title_verbatim` は「（PDF・本文の見出し）」＋見出しの逐語、NC25 は 11:38 に取った `<title>` の逐語。配列の末尾に足しただけ（既存 637 件は 1 字も変えていない）。
- `npm run verify:source-names`: src は「台帳に無い資料名 0 種」。microCMS も見るので「台帳に無い 283 種」と WARN が出るが、この道具が見るのは explainer・glossary・faq・policy-events だけで、projects は見ない（＝本便とは関係しない既存の分）。
- `npm run type-check` ok（EXIT 0）。`npm run build`（11:42:10〜11:47:38・**BUILD EXIT 0**）の prebuild の verify は全部 ok。★ の行は「抽出断片を除外: 579 → 576」の 1 行で、ほかの便のビルドにも同じ行がある。
- `--html .next/server/app` で 2 つの検査を流した。
  - `verify:projects-labels`: HTML 367 件・状態のバッジ無し 0。
  - `verify:projects-list`: 軸 3 で行 324・`data-list-total` 324・見出し **稼働中 172／建設中 56／計画中 89／その他 7**。
- ビルドの `/projects` は **324 掲載件数・3,526.8 合計出力 MW（300 件分）・11,901.9 合計容量 MWh（284 件分）**＝見込みと同じ。
- **生成物の前後**（書込の前＝239 行のビルド〔12/29 17:38〕と、今回のビルドを比べた）:
  - `projects-pref-count.json`: 変わったのは **鹿児島 6 → 7・奈良 なし → 1** だけ。
  - `projects-listed-count.json` 322 → 324、`projects-maintenance.json` 全件 459 → 461・掲載 322 → 324。
  - `related-news-map.json`: 新しい 2 行に、それぞれのニュース 1 本（12/28 の 2 本）が付いた。
  - `market-monthly-site.json`: 変わったのは `counts.projects` 322 → 324 と `run_date` だけ。`counts` を読むページは無い＝月報はどの月号も変わらない（便の見込みどおり）。
- **事業者の判定の前後**（`operators-detail-index.json`・576 社）: 変わったのは **1 社だけ**。
  - エネフォワード（`agg-03010421`）: 関与 1 → 2「EPC・施工」（`sce-satsuma-isa-bess`）＝見込みどおり。
  - **エスクリプトエナジー: 事業者のレコードが無い**（operators の 576 社に無い。名前が出るのは RE100電力・東京ガスのページの関連ニュースだけ）。なので「保有」は増えない。便の見込み「保有が 1 行増える」とは違う → (5) の 1。
  - 日本蓄電池（`nipponchikuden`）: 保有 10・関与 1 のまま。新しい行は出ない。`nc-fuji-obuchi-bess` もどの事業者ページにも出ないので、「同じ出方」は便のとおり。
  - カンドー: 事業者のレコードが無い（`nc-fuji-obuchi-bess` と同じ）。
  - 九州電力送配電（`kyuden-pg`）: 役割は付かない（案件のリンク 0 のまま）＝見込みどおり。
- **便に書いていない変化**: 用語集の詳細の「関連する蓄電所」（キーワードを名前か本文に持つ行の新しい順 5 件・既存の作り）が **21 語**で入れ替わった。例: `balancing-market`・`capacity-market`・`japan-electric-power-exchange`（B2 の本文の主用途の引用）、`kyushu-electric`・`general-transmission-distribution`・`tso-japan-detail`（B1 の本文の「九州電力送配電」・「一般送配電事業者」）、`lithium-ion-battery`・`megawatt-hour`・`rated-output` など。後ろの 1〜2 件が押し出されただけで、コードは触っていない。
- **ローカル（`next start`・11:48:44〜）**: 次のとおり確かめた。
  - `/projects` 324・3,526.8 MW（300 件分）・11,901.9 MWh（284 件分）・見出し 172／56／89／7。
  - 新しい 2 ページは 200・`<h1>` が名前・title が名前で始まる・本文の段落が全部ある（空白を除いて比べた）。
  - 鹿児島 7・奈良 1。
  - 新しい 2 ページの `<main>` の中の内部リンク 16 本は全部 200。
  - エスクリプトのニュースだけ、初回は新しい行が出ず、長州周南の 1 行と「エスクリプトエナジー」で検索 1 件（書込前の数）だった。ビルドの中でこのページを描いたときに、手元の fetch のキャッシュの古い一覧を使った形（#116）。11:57:36 に開き直すと作り直しが走り、11:57:45 に **薩摩伊佐・長州周南の 2 行・「エスクリプトエナジー」2 件・「エネフォワード」4 件** になった。

## (4) 本番の確認

- push 11:50:03（`070e549`）→ Vercel **AnBuhi success 12:02:54**（GitHub の commit の状態を 1 分ごとに見た・待つ間は本番を見に行っていない）。`/build-info.json` の builtAt **11:58:45**。
- 照合（12:04:06〜12:05:01・1 本ずつ 5 秒あけ・素の URL・1 回だけ）。数え方: `<script>`・`<style>`・`<!-- -->` を除き、タグを剥がした見える文字で数えた。本文の段落は空白を除いて比べた。

| ページ | HTTP・x-vercel-cache・age | 確かめたこと |
|---|---|---|
| `/projects` | 200・PRERENDER・0 | **324 掲載件数・3,526.8 MW（300 件分）・11,901.9 MWh（284 件分）**・`data-list-total` 324・見出し **稼働中 172／建設中 56／計画中 89／その他 7**・新しい 2 行へのリンク 各 1＝見込みどおり |
| `/projects/sce-satsuma-isa-bess` | 200・PRERENDER・0 | `<h1>`・title が名前・本文の段落 4/4・建設中・所在地「鹿児島県 伊佐市大口牛尾」・事業者「エスクリプトエナジー株式会社」・EPC「株式会社エネフォワード」・出典のリンク 2（本文と出典の欄）・robots index, follow・description「…出力2MW・容量8MWh。」 |
| `/projects/nc-takatori-shimizudani-bess` | 200・PRERENDER・0 | `<h1>`・title が名前・本文の段落 3/3・建設中・所在地「奈良県 高市郡高取町」・事業者の行なし・EPC「株式会社カンドー」・出典のリンク 2・robots index, follow・description は出力・容量なし（「…の概要。」で終わる） |
| `/grid/prefecture/鹿児島県` | 200・PRERENDER・0 | 「この県の蓄電所案件」**7 件**（2 か所）。title・description・h1 は変電所の件数だけで、変わらない |
| `/grid/prefecture/奈良県` | 200・PRERENDER・0 | 「この県の蓄電所案件」**0 → 1 件**（前は欄そのものが無い・後は 2 か所＝要約の欄と「このデータの読み方・関連」）。**title・description・h1・robots は前後で同じ**（前は 11:42:56 に 1 回取った〔STALE・age 6,405〕）: title「奈良県の変電所 系統空き容量 — 関西電力送配電管内93件｜蓄電所ネット」・h1「奈良県の変電所一覧（93件）」・robots「index, follow」 |
| `/operators/agg-03010421` | 200・PRERENDER・0 | 薩摩伊佐へのリンク 1・「EPC・施工」・案件のリンク 4 |
| `/operators/nipponchikuden` | 200・PRERENDER・0 | 高取町清水谷へのリンク 0（富士市大渕と同じ出方） |
| `/operators/kyuden-pg` | 200・PRERENDER・0 | 案件のリンク 0（役割なし） |
| `/news/sce-satsuma-isa-hikiwatashi-henkou-2026-12` | 200・PRERENDER・0 | 「蓄電所一覧で見る」に **薩摩伊佐・長州周南の 2 行**（この順）・「エスクリプトエナジー」で検索 2 件・「エネフォワード」で検索 4 件 |
| `/news/nc-takatori-shimizudani-setti-2026-12` | 200・PRERENDER・0 | 「蓄電所一覧で見る」に **高取町清水谷の 1 行** |

- 本番では、ローカルの初回のようなニュースの古い一覧は出なかった。
- **IndexNow**（12:05:33）: `reports/projects-satsumaisa-takatori-2026-12-30.indexnow-urls.txt` の 6 URL（便のとおり。新しい 2 ページ・`/projects`・エネフォワードの事業者ページ・ニュース 2 ページ）を、`--urls … --apply --log=reports/projects-satsumaisa-takatori-2026-12-30.indexnow.json` で 1 回送った。
  - 本番の鍵のファイルは HTTP 200・中身一致。**1〜6 件目は HTTP 200（受理）**。
  - 鍵は先頭 4 文字だけ（`605d…`）。ログに 32 桁の鍵は無い。
  - 県のページ 2 つと用語集 21 語は、便の一覧に無いので送っていない。

## (5) 申告・気づき

1. **エスクリプトエナジーの事業者ページは無い**: operators（576 社）にレコードが無く、「保有」の行は増えない（便の見込みと違う。直していない）。長州周南（12/27）のときも同じで、事業者ページの変化は東京ガスとエネフォワードだけだった。カンドーもレコードが無い。
2. **見出しの「SCE」と「薩摩伊佐蓄電所」の間の空白**: PDF の文字（pdfplumber）では空白の文字は無く、字間が約 2.6pt あいているだけ。控えの `.txt`（pdftotext）とサイトの本文・出典リンクの文字は「SCE 薩摩伊佐蓄電所」と空白を入れた形（計画のとおり）。照合は空白を除いて比べるので、合う・合わないには関わらない。12/27 の長州周南の行も同じ形。台帳の note に書いた。
3. **ローカルのビルドで、エスクリプトのニュースが初回だけ古い一覧で描かれた**（(3) の最後）: 手元の fetch のキャッシュによる（#116）。600 秒の後に開き直して新しい 2 行を確かめた。本番では初めから 2 行だった。
4. **用語集の 21 語の「関連する蓄電所」が入れ替わった**（(3)）: 既存の作り（キーワードを含む新しい順 5 件）による。便の一覧に無いので、IndexNow には入れていない。
5. **webhook の 2 本は、どちらも Canceled にならず success**（CyyiCw 11:49:01・EXEzqz 11:55:56）。
6. 一時物は scratchpad の `C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\pj1230\` にだけ作った。消していない。中身:
   - 一次と照らした文字: `pr\`〔一次 2 本〕・`txtA\`・`txtB\`・`txtD\`。
   - 否定テスト: `neg\`〔写し 4 つ〕・`neg.py`。
   - 道具: `overlap.py`・`ledger_add.py`・`check_site.py`。
   - 書込の前後: `projects_before.json`・`get_after.json`・`gen_before\`・`gen_after\`〔生成物 17 本ずつ〕。
   - 取得物: `prod_before\`・`local\`・`local2\`・`prod\`、ほかに各ログ。
7. `_QUEUE.md` の 240 行を DONE にした。30 分後の確かめはユウ。CC は 1 回見て終えた。

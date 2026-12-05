# projects 便（2026-12-05）— 一覧に無い蓄電所の追加 5 件（岐阜下呂・ヘキサの 4 件）とヘキサ小矢部の容量

microCMS `projects` の **POST 5**・**PATCH 1（2 op）**。DELETE・PUT・301・除外・訂正履歴 0。リポは書込の計画を作る道具（新規）・計画の写し・資料名の台帳 1 件。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\projects便_一覧に無い蓄電所の追加_岐阜下呂とヘキサ4件・小矢部の容量_POST5・PATCH1_Claude_Code投入_2026-12-05起草_ユウ.md`（6,024 バイト・sha256 の先頭 16 桁 `0b9cf49ebd6879ab`＝`_QUEUE.md` と一致） |
| 計画 | 同フォルダの `projects-plan-2026-12-05_V_岐阜下呂とヘキサ4件の追加・小矢部の容量_一次照合済み_ユウ.json`（16,587 バイト・sha256 の先頭 16 桁 `6d527457f31b132c`＝便と一致）。リポに `reports/projects-plan-2026-12-05-V_ユウ.json` として写した |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 163 行（GO: ユウ 12/05 10:39・EDAさん 10:38「任せます」） |
| 開始 | 2026-12-05 10:59 JST・HEAD `b1e6c61` |
| 道具 | `scripts/build-projects-2026-12-05.ts`（新規・GET だけ: POST の slug の空きと select・PATCH の old と keep・本文の 1 文〔`old_text`〕がちょうど 1 回出るか）→ `scripts/apply-projects-2026-12-03.ts --plan=…`（`runApplier`・既定 dry run）。小矢部の本文は全文ではなく 1 文だけの置き換えなので、12/3・12/4 の道具（本文は全文の置換）を写さずに新しく書いた。計画 `reports/projects-add-{posts,patch}-2026-12-05.json`、記録は各 `-dry-`／`-apply-`／`-rerun-` |
| 停止条件 | rm 系 0・push --force 0・.env 表示 0（読み込みのみ）・microCMS は POST 5・PATCH 1 と GET だけ（DELETE・PUT 0）・webhook は止めていない・他の GO 便は無し |

## (1) 照合と書く前の確かめ

- **一次 3 本**（クラダシ PR TIMES 000000755.000014485・日本エネルギー総合システム PR TIMES 000000033.000113700・ヘキサのプロジェクトの一覧 https://www.hexa-es.com/ja/projects ）を素の curl で取り直した（10:59:40〜10:59:45 JST・1.5 秒あけ・ブラウザのふりをする UA なし）。3 本とも HTTP 200 で、**バイト数は 3 本とも計画と同じ**（sha256 はページの動く部分で違う）。PR TIMES の `dateModified` は 2026-11-30 19:10:55・2025-11-26 11:40:05＝ユウの照合より前。ヘキサの一覧は素の HTML で、由利本荘市「50.8 MWac / 203.2 MWh」・伊賀市「30 MWac / 120 MWh」・松坂市「38 MWac / 152 MWh」・福知山市「50 MWac / 200 MWh」・小矢部市「50 MWac / 200 MWh」が読めた。
- **照合**（scratchpad の `kg1203\check_T.py`。本文の「」は入れ子を外側で 1 つに数え、**その行の `own_primary` の一次だけ**に照らした）:

| 行 | 照らした一次 | `ev` | 本文の「」 | 出典リンク |
|---|---|---|---|---|
| V1 岐阜下呂 | クラダシ 755・日本エネルギー総合システム 033 | 9/9 | 15/15 | 2/2 |
| V2 由利本荘市 | ヘキサの一覧 | 1/1 | 3/3 | 1/1 |
| V3 伊賀市 | 同上 | 1/1 | 3/3 | 1/1 |
| V4 松阪市 | 同上 | 1/1 | 4/4 | 1/1 |
| V5 福知山市 | 同上 | 1/1 | 3/3 | 1/1 |
| W1 小矢部（PATCH） | 同上 | 1/1 | 2/2 | 1/1 |

  - 合わないもの 0（ヘキサの一覧へのリンクの文字は「プロジェクト（ヘキサ・エネルギーサービス合同会社、2026年12月5日に取得）」の形で、照合の道具の日付の型に入らなかったが、題名「プロジェクト」は計画と同じ＝合っている）。
- **書く前の確かめ**（GET だけ・11:00）: POST の slug 5 つは 0 件。PATCH `hexa-oyabe-bess`（id `7scgyvosx0`）の capacityMwh は空＝計画の old と同じ・本文の「蓄電容量（MWh）は一次に記載がない。」はちょうど 1 回・keep **8/8 一致**。select の値（稼働中・計画中・JEPX）は選択肢にある。
- **重なりの確認**（全 439 件・`PROJECTS_301` の 301 元 63 件は除いて見た）: 「下呂」「由利本荘」「伊賀」「松阪／松坂」「福知山」・ヘキサの一覧の URL・クラダシの発表の URL で当たったのは 5 件で、どれも別の設備＝`kuradashi-namegawa-bess`（同じ発表の埼玉滑川）・`au-jpn-gero-bess`（下呂市の au／JPN・事業主体が違う＝便のとおり別の行）・`gec-fukuchiyama-haji-bess`（福知山市土師・1.999 MW）・`pr-co160356-bess`（ADW 三重松阪市・1.995 MW）・`hexa-eniwa-nishishimamatsu`（恵庭市・出典が同じ一覧）。秋田県の既存は 0 件。
- dry run: POST 5・PATCH 1・中止 0・失敗 0・生の文字列の不一致 0。
- **#127**: 書込の前に、書込対象の 6 ページと `/projects` は本番で開いていない。前の状態は GET と判定の道具の写し（`pc1122e\dump_g_sim.ts`・11:01）。4 県の県のページ（書込対象ではない）は 10:59 に本番から取った（builtAt 07:29:47・件数は書く前のまま）。

## (2) 書込と GET 照合

- **POST 5**（11:01:59〜 JST）: 5 件とも **全 13 field が送信値と一致**（#106）→ dry run の再実行: **skip 5**。
- **PATCH 1**（〜11:02:18）: **送った 2 欄が送信値と一致・他の欄の変化 0**（#106／#122）→ 再実行: **skip 1**。

| | slug（id） | 値／旧 → 新 |
|---|---|---|
| V1 | `kuradashi-gero-bess`（`8u52f40_yd1b`） | 岐阜下呂蓄電所・**稼働中**・2 MW／8 MWh・岐阜県 下呂市・事業者 合同会社クラダシ・インベストメント・運転開始 2026年10月・市場 JEPX・出典 クラダシ 755 |
| V2 | `hexa-yurihonjo-bess`（`2xw0bvrrrp`） | 秋田県由利本荘市の系統用蓄電所（ヘキサ・エネルギーサービス）・**計画中**・50.8 MW／203.2 MWh・事業者 ヘキサ・エネルギーサービス合同会社・出典 ヘキサの一覧 |
| V3 | `hexa-iga-bess`（`tb_pb0ifd-u`） | 三重県伊賀市の…・計画中・30／120 |
| V4 | `hexa-matsusaka-bess`（`ij8n18jku`） | 三重県松阪市の…・計画中・38／152（本文に一覧の表記「松坂市」） |
| V5 | `hexa-fukuchiyama-bess`（`27ug6gofw4`） | 京都府福知山市の…・計画中・50／200 |
| W1 | `hexa-oyabe-bess`（`7scgyvosx0`） | capacityMwh 空 → **200**／本文の「蓄電容量（MWh）は一次に記載がない。」→「蓄電容量（MWh）は 2026年10月8日のリリースに記載がなく、当サイトの容量は、同社のプロジェクトの一覧の「富山県 小矢部市」の蓄電容量「50 MWac / 200 MWh」による（出典: …）」（本文 550 → 761 字・ほかの文とリンクは変えていない） |

## (3) 台帳・build

- **資料名の台帳** `src/data/source-documents.json` に **1 件**（612 → 613）: 日本エネルギー総合システム 033（クラダシ 755 は 12/2・ヘキサの一覧は 12/4 に登録済み）。配列の末尾に足しただけ。
- `npm run type-check` ok。`npm run build`（`BUILD EXIT 0`・〜11:08）の prebuild の verify は全部 ok（`verify:generated` 14/14・`verify:corrections` 622 件・`verify:no-301-links:static` ok・`verify:source-names` 台帳 613 件・台帳に無い資料名 0・`verify:projects-list` 軸 1・2）。`--html .next/server/app` で `verify:projects-labels`（HTML 367 件・状態のバッジ無し 0）・`verify:projects-list`（軸 3: 行 307・`data-list-total` 307・見出し **稼働中 167／建設中 51／計画中 82／その他 7**）とも ok。`verify:operators` PASS・`verify:linkify` 15 ページとも clean。
- ビルドの `/projects`: **307 掲載件数・3,397.9 合計出力 MW（284 件分）・11,399.6 合計容量 MWh（270 件分）**＝見込みと同じ。`projects-pref-count.json` 秋田県 1・岐阜県 12・三重県 10・京都府 4・富山県 2（見込みと同じ）。
- **push の前の確かめ（便 §0）**: ローカルのビルドの `/grid/prefecture/秋田県`・`岐阜県`・`三重県`・`京都府` の title・meta description・h1 は、本番（10:59 に取得）と **4 本とも 3 つとも同じ**。違うのは「この県の蓄電所案件」（秋田は節が新しく出て 1 件・岐阜 11 → 12・三重 8 → 10・京都 3 → 4）だけ → push した。
- **変電所のページ**: ビルドした `/grid` の HTML 1,142 本を 161 行のビルドと比べて、title・meta description・h1 の変化 **0**。本文の変化は 4 県の県のページと、岐阜県・三重県の変電所の詳細 308 本（「この県の蓄電所案件」の件数）だけ。
- **事業者の判定の前後**（判定の道具の写し・書込の前 11:01 と後 11:0x）: 576 社とも **変化 0**（見込みどおり＝合同会社クラダシ・インベストメント〔1 号〕とヘキサには事業者ページが無い）。

## (4) 本番の確認

Vercel: `d8f738f` success 2026-12-05 11:22:47 JST（push 11:12:42）。書込の webhook のビルドは `b1e6c61` に 6 本・公開 1 本（11:15:12）・ほか 5 本は取り消し（Canceled from the Vercel Dashboard＝失敗ではない）。`/build-info.json` の builtAt **11:17:55**（`d8f738f` のビルド）。デプロイを待つ間は本番を見に行かず、GitHub の commit の状態だけを 30 秒ごとに見た。本番は success の後に素の URL を curl で 1 本ずつ・約 4 秒あけて 1 回（11:23:12〜11:23:59）。

| ページ | HTTP・x-vercel-cache・age | 確かめたこと |
|---|---|---|
| `/build-info.json` | 200・PRERENDER・0 | builtAt 2026-12-05T11:17:55+09:00 |
| `/projects` | 200・PRERENDER・0 | **307 掲載件数・3,397.9 合計出力 MW（284 件分）・11,399.6 合計容量 MWh（270 件分）**・見出し **稼働中（167件）・建設中（51件）・計画中（82件）・その他（7件）**・`data-list-total` 307＝見込みと同じ |
| `/projects/kuradashi-gero-bess` | 200・PRERENDER・0 | title「岐阜下呂蓄電所 \| 蓄電所ネット」・稼働中・2 MW・8 MWh・岐阜県 下呂市・事業者 合同会社クラダシ・インベストメント・運転開始 2026年10月・市場参加 JEPX・出典 755・本文 3 段落（script の外）・`index, follow` |
| `/projects/hexa-yurihonjo-bess`・`hexa-iga-bess`・`hexa-matsusaka-bess`・`hexa-fukuchiyama-bess` | 4 本とも 200・PRERENDER・0 | 計画中・50.8／203.2（秋田県 由利本荘市）・30／120（三重県 伊賀市）・38／152（三重県 松阪市）・50／200（京都府 福知山市）・事業者 ヘキサ・エネルギーサービス合同会社・出典 ヘキサの一覧・本文 3 段落・`index, follow` |
| `/projects/hexa-oyabe-bess` | 200・PRERENDER・0 | 「更新日 2026年12月5日」・**容量 200 MWh**・置き換えた文が本文に・旧の文「蓄電容量（MWh）は一次に記載がない。」は 0 回・ほかの表の値（出力 50 MW・EPC しろくま電力・運転開始予定 2028年5月（予定）・参加予定の市場 長期脱炭素・出典 000000009.000173123）は前のまま |
| `/grid/prefecture/秋田県`・`岐阜県`・`三重県`・`京都府` | 4 本とも 200・PRERENDER・0 | 「この県の蓄電所案件」**秋田 1（前は節が無い）・岐阜 12・三重 10・京都 4**。title・meta description・h1 は **10:59 の本番と 4 本とも同じ** |

## (5) IndexNow

`reports/projects-add-2026-12-05.indexnow-urls.txt` の 7 URL（6 ページ＋`/projects`）。dry run（7 件・本番の鍵のファイル 200 一致）→ `--apply`（11:24:3x）→ **1〜7 件目 HTTP 200（受理）**。記録 `reports/projects-add-2026-12-05.indexnow.json`。

## (6) 申告・気づき

- 停止条件の操作 0。microCMS は POST 5・PATCH 1 と GET だけ。一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\pv1205\`: `pri\`・`prod_before\`・`prod\`・`projects_all.json`・`add_ledger.py`・`dump_before.json`／`dump_after.json`・`grid_meta_now.json`・`build.log`）にだけ作った。消していない。
- **資料名の台帳**（便に書かれていない・受け入れ基準による）に 1 件を足した。
- 便の「変えないもの」（ヘキサの一覧の白老町の 2 件・`au-jpn-gero-bess`・`tagawa-130mwh`）は触っていない。
- 書込の webhook のビルド（11:15:12 公開）から `d8f738f` の公開（11:22:47）までの約 8 分は、データは新しく、資料名の台帳だけが入る前の形だった（台帳はページの表示に出ない）。
- 12/5 は近藤さんの調査の日。変電所・県・エリアのページの title・meta description・h1 はビルドでも本番でも変わっていない（本文の件数だけ）。


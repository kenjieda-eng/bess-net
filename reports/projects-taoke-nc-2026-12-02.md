# projects 便（2026-12-02）— TAOKE の 2 件の直し（田原の稼働・太田の事業者と容量）と新規 3 件（NC相知町長部田・TAOKE 西村山郡・比企郡）

microCMS `projects` の **POST 3・PATCH 2（9 op）**＋ `src/data/corrections.json` に 1 件。DELETE・PUT・301・除外 0。リポは書込の道具（11/28 の道具の写し）・計画の写し・資料名の台帳 5 件・訂正履歴 1 件。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\projects便_TAOKEの2件の直しと新規3件_NC相知町長部田・西村山郡・比企郡_POST3・PATCH2・訂正履歴1件_Claude_Code投入_2026-12-02起草_ユウ.md`（6,689 バイト・sha256 の先頭 16 桁 `b2c724320ceb3540`＝`_QUEUE.md` と一致） |
| 計画 | 同フォルダの `projects-plan-2026-12-02_N_TAOKEの2件の直しと新規3件_一次照合済み_ユウ.json`（23,544 バイト・sha256 の先頭 16 桁 `fb7dab813ce65212`＝便と一致）。リポに `reports/projects-plan-2026-12-02-N_ユウ.json` として写した |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 154 行（GO: ユウ 12/02 18:46・EDAさん 18:45「両方OK」） |
| 開始 | 2026-12-02 18:48 JST（153 行と同じ読み込み）。照合と書込の前の確かめは 153 行の push（19:03:45）の後・書込は 153 行の Vercel の success の後。HEAD `de25fd2` |
| 道具 | `scripts/build-projects-posts-2026-12-02.ts --part=N`・`scripts/build-projects-2026-12-02.ts --part=N`（どちらも GET だけ）→ `scripts/apply-projects-2026-12-02.ts [--plan=…]`（`runApplier`・既定 dry run）。11/28 の道具の写し（表だけ替えた）。計画 `reports/projects-taoke-nc-posts-2026-12-02.json`・`reports/projects-taoke-nc-patch-2026-12-02.json`、記録は各 `-dry-`／`-apply-`／`-rerun-` |
| 停止条件 | rm 系 0・push --force 0・.env 表示 0（読み込みのみ）・microCMS は POST 3・PATCH 2 と GET だけ（DELETE・PUT 0）・webhook は止めていない |

## (1) 照合と書く前の確かめ

- **一次 6 本**（PR TIMES・日本蓄電池 000000128・TAOKE 000000037／041／048／049／050）を素の curl で取り直した（19:02:00〜19:02:14 JST・1.5 秒あけ・ブラウザのふりをする UA なし）。6 本とも HTTP 200。バイト数は 000000037 が 249,264（計画 249,250・+14）のほかは計画と同じ。sha256 は 6 本とも計画と違う（ページの動く部分）。`dateModified` は 6 本とも 12/2 より前（最新は 000000050 の 2026-11-30 22:10:02）＝ユウの照合の後の改訂なし。`<title>` の主見出しは 6 本とも計画の題名と同じ。
- **照合**（scratchpad の `pj1202\check_primary.py`。本文の「」は入れ子を外側で 1 つに数え、**その行の `own_primary` の一次だけ**に照らした＝11/28 の決まり）:

| 行 | 照らした一次 | `ev` | 本文の「」 | 出典リンク（題名・URL） |
|---|---|---|---|---|
| P1 相知町長部田 | 000000128 | 7/7 | 9/9 | 1/1 |
| P2 西村山郡 | 000000049 | 9/9 | 8/8 | 1/1 |
| P3 比企郡 | 000000049 | 9/9 | 8/8 | 1/1 |
| Q1 田原 | 000000050・000000037 | 8/8 | 11/11 | 2/2 |
| Q2 太田 | 000000048・000000041 | 9/9 | 9/9 | 2/2 |

  - 合わないもの 0。どれも空白をそのまま 1 つにした本文で合った（空白を全部除いてやっと合ったもの 0）。
  - 訂正履歴の「」1/1（「外部事業者様向けの販売案件として開発・システム構築を手掛けたもの」＝000000048）・basis の題名 2/2。
- **書く前の確かめ**（GET だけ・19:05 に 1 回と、書込の直前の 19:11:09 にもう 1 回。2 回とも同じ結果）: POST の slug 3 つ（`nc-karatsu-ochi-2nd-bess`・`taoke-nishimurayama-bess`・`taoke-hiki-bess`）は microCMS に 0 件。PATCH の 2 件は計画の old と **9/9 一致**（本文は GET の値を old に使う）・keep **15/15 一致**。select の値（稼働中・建設中・需給調整市場）は選択肢にある。dry run: POST 3・PATCH 2・中止 0・失敗 0・生の文字列の不一致 0。
- **#127**: 書込の前に、書込対象の 5 ページ（新規 3・直す 2）と `/projects` は本番で開いていない。事業者のページの前の状態は、判定の道具の写し（scratchpad の `pc1122e\dump_g_sim.ts`・microCMS は GET だけ）と手元のビルドの `operators-detail-index.json` で取った。

## (2) 書込と GET 照合

- **POST 3**（19:11:14〜19:11:22 JST）: 本実行で 3 件とも **全 13 field が送信値と一致**（#106）→ dry run の再実行: **skip 3**（既存あり）。id は自動採番（slug と違う。projects では今までどおり）。
- **PATCH 2**（〜19:11:29）: 2 件とも **送った欄が送信値と一致・他の欄の変化 0**（#106／#122）→ dry run の再実行: **skip 2**（最終状態と一致）。
- 書込の前後で webhook は止めていない（書込 5 件＝ビルドが起きる。中間は取り消し）。

| | slug（id） | 旧 → 新 |
|---|---|---|
| P1 | `nc-karatsu-ochi-2nd-bess`（`ijh11-o0s`） | 新規: NC相知町長部田蓄電所・稼働中・1.983MW／8.146MWh・佐賀県 唐津市・EPC 株式会社クラフティア・運転開始 2026-11-27・事業者の欄は空・市場は空・出典 000000128・本文 3 段落 |
| P2 | `taoke-nishimurayama-bess`（`jb4izrvwiphz`） | 新規: 山形県西村山郡2MW蓄電所（TAOKE ENERGY）・建設中・2MW／8.14MWh・山形県 西村山郡・事業者・EPC・運転開始・市場は空・出典 000000049・本文 3 段落 |
| P3 | `taoke-hiki-bess`（`4mtcy8id_c`） | 新規: 埼玉県比企郡2MW蓄電所（TAOKE ENERGY）・建設中・2MW／8.14MWh・埼玉県 比企郡・事業者・EPC・運転開始・市場は空・出典 000000049・本文 3 段落 |
| Q1 | `taoke-tahara-mutsure`（`wn6fbuu-99z`） | 状態 建設中 → **稼働中**／市場 空 → **需給調整市場**／出典 000000037 → **000000050**／本文 504 → 1,089 字（11 月の運用開始の段落を先に・8 月の連系の段落を後に・事業者の欄を変えない理由）。事業者・運転開始（空）・出力・容量は変えていない |
| Q2 | `taoke-ota-nishinagaoka-bess`（`nh88yge0kosg`） | 容量 8 → **8.14** MWh／事業者「TAOKE ENERGY株式会社」→ **空**（GET で欄なし）／市場 空 → **需給調整市場**／出典 000000041 → **000000048**／本文 205 → 1,000 字。状態（稼働中）・運転開始（2026-08-10）・出力は変えていない |

## (3) 訂正履歴・台帳・build

- **訂正履歴** `src/data/corrections.json` に 1 件（615 → 616）: `20261202-01`・kind「訂正」・`/projects/taoke-ota-nishinagaoka-bess`。before・after・basis は計画のとおり（basis は 000000048・000000041 の 2 本）。internalRef はこの報告。
- **資料名の台帳** `src/data/source-documents.json` に **5 件**（585 → 590）: 000000128・000000041・000000048・000000049・000000050（000000037 は 8 月に登録済み）。`title_verbatim` は 19:02 に取った `<title>` の逐語。既存の行は変えず、配列の末尾に足しただけ。
- 書込の道具: `scripts/build-projects-posts-2026-12-02.ts`・`scripts/build-projects-2026-12-02.ts`・`scripts/apply-projects-2026-12-02.ts`（11/28 の道具の写し。表と計画のパスだけ替えた。欄を空にする op は 11/24 の H4 と同じ扱い）。
- `npm run type-check` ok。`npm run build`（`BUILD EXIT 0`・〜19:16）の prebuild の verify は全部 ok（`verify:corrections` 616 件〔訂正 491・表示の停止 124・表示の再開 1〕・`verify:source-names` 台帳 590 件・台帳に無い資料名 0・`verify:projects-list` 軸 1・2）。`--html .next/server/app` で `verify:projects-labels`（HTML 367 件・状態のバッジ無し 0）・`verify:corrections`・`verify:projects-list`（軸 3: 行 292・`data-list-total` 292・見出し 稼働中 159／建設中 53／計画中 74／その他 6）とも ok。`verify:operators` PASS・`verify:grid-fields` PASS・`verify:linkify` 15 ページとも clean。
- ビルドの生成物: `projects-listed-count.json` 292・`projects-pref-count.json` 佐賀県 12・山形県 2・埼玉県 13。
- **変電所のページ（12/5 の近藤さんの調査まで変えないもの）**: ビルドした `/grid` の HTML 1,142 本（県 47・エリアほか）の title・meta description・h1 を、12/1 の 151 行のビルド（scratchpad の `exc1201\after_grid_meta.json`）と比べて **変化 0**（同じ道具 `grid_meta.py`）。本文の差は 752 本にあるが、12/1 21:00 以降のほかの変更（152 行のニュース 11 件など）を含むので、この便だけの差としては数えていない。県のページの「この県の蓄電所案件」は 佐賀県 12・山形県 2・埼玉県 13。
- **事業者の判定の前後**（判定の道具の写し `pc1122e\dump_g_sim.ts`・microCMS は GET だけ。書込の前 19:04 と後 19:12）: 577 社のうち変わったのは **TAOKE ENERGY（`agg-taoke-energy-6288`）だけ**。保有・開発 11 → 10（`taoke-ota-nishinagaoka-bess` が外れた）・関与 2 → 3（`taoke-ota-nishinagaoka-bess`〔EPC・施工〕が入った）。日本蓄電池・九電工ほかの変化 0。新規 3 件はどの事業者にも入らない（見込みどおり）。

## (4) 本番の確認

Vercel: `e959e58` success 2026-12-02 19:34:02 JST（push 19:22:03）。書込の webhook のビルドは `de25fd2` に 5 本（19:11:27〜19:11:38 に開始）・success 19:19:58 と 19:26:38・ほか 3 本は取り消し（Canceled from the Vercel Dashboard＝失敗ではない）。`/build-info.json` の builtAt **19:29:44**（`e959e58` のビルド）。デプロイを待つ間は本番を見に行かず、GitHub の commit の状態だけを 30 秒ごとに見た。本番は success の後に素の URL を curl で 1 本ずつ・約 4 秒あけて 1 回（19:34:54〜19:35:54）。

| ページ | HTTP・x-vercel-cache・age | 確かめたこと |
|---|---|---|
| `/build-info.json` | 200・PRERENDER・0 | builtAt 2026-12-02T19:29:44+09:00 |
| `/projects` | 200・HIT・0 | **292 掲載件数・3,116.2 合計出力 MW（270 件分）・10,074.0 合計容量 MWh（255 件分）**・見出し **稼働中（159件）・建設中（53件）・計画中（74件）・その他（6件）**・`data-list-total` 292・「全 292 件」・新規 3 件の行あり＝見込みと同じ |
| `/projects/nc-karatsu-ochi-2nd-bess` | 200・PRERENDER・0 | title「NC相知町長部田蓄電所 \| 蓄電所ネット」・稼働中・出力 1.983 MW・容量 8.146 MWh・所在地 佐賀県 唐津市・EPC 株式会社クラフティア・運転開始 2026-11-27・事業者の行なし・出典 000000128・本文 3 段落（script の外）・`index, follow` |
| `/projects/taoke-nishimurayama-bess` | 200・PRERENDER・0 | 建設中・出力 2 MW・容量 8.14 MWh・山形県 西村山郡・出典 000000049・本文 3 段落・`index, follow` |
| `/projects/taoke-hiki-bess` | 200・PRERENDER・0 | 建設中・出力 2 MW・容量 8.14 MWh・埼玉県 比企郡・出典 000000049・本文 3 段落・`index, follow` |
| `/projects/taoke-tahara-mutsure` | 200・PRERENDER・0 | **稼働中**・出力 2 MW・容量 8.14 MWh・事業者 TAOKE ENERGY（SPC: PP合同会社）（不変）・**市場参加 需給調整市場**・出典 000000050・本文 3 段落・「訂正履歴を見る」あり（11/24 の 1 件） |
| `/projects/taoke-ota-nishinagaoka-bess` | 200・PRERENDER・0 | 稼働中・出力 2 MW・**容量 8.14 MWh**・**事業者の行なし**・運転開始 2026-08-10・**市場参加 需給調整市場**・出典 000000048・本文 3 段落・「訂正履歴を見る」あり＝今回の 1 件（「事業者の欄を空にしました…」） |
| `/corrections` | 200・PRERENDER・0 | **616 件**（訂正 491・表示の停止 124・表示の再開 1）。太田の項目 1・after の「」の文 1 |
| `/operators/agg-taoke-energy-6288` | 200・PRERENDER・0 | 「TAOKE ENERGY株式会社が関与する案件（保有以外）」に **太田（EPC・施工・「持ち主は未記載」・2MW / 8.14MWh）**。保有・開発案件の節の太田は無し。田原は保有・開発の節（8.14MWh）。title「…案件10件・関連ニュース10本…」は前と同じ（案件の数の表示は 10 件で頭打ち＝前も 10） |
| `/operators/nipponchikuden`・`/operators/kyudenko` | 200・PRERENDER・0 | 相知町長部田（新規）はどちらにも出ない（見込みどおり）。title は「案件10件・関連ニュース10本」「案件3件・関連ニュース1本」 |
| `/grid/prefecture/佐賀県`・`山形県`・`埼玉県` | 200・PRERENDER・0 | 「この県の蓄電所案件」**12 件・2 件・13 件**。title・description・h1 はビルドの HTML と同じ（＝12/1 のビルドと同じ） |
| `/grid/kyu-836` | 200・MISS・0 | title「亀山変電所（福岡県・九州電力送配電）の系統空き容量・蓄電池連系条件 \| 蓄電所ネット」・h1「亀山変電所」・description「亀山変電所（九州電力送配電・66kV系）の系統空き容量・…空容量28MW。…」。変電所の詳細はビルド時の JSON から作る（変電所のデータはこの便で触っていない）。前の取得は無い（下の (5)） |

## (5) IndexNow

`reports/projects-taoke-nc-2026-12-02.indexnow-urls.txt` の 7 URL（5 ページ＋`/projects`＋`/corrections`）。dry run（7 件・本番の鍵のファイル 200 一致）→ `--apply`（19:37:4x）→ **1〜7 件目 HTTP 200（受理）**。記録 `reports/projects-taoke-nc-2026-12-02.indexnow.json`。

## (6) 申告・気づき

- 停止条件の操作 0。microCMS は POST 3・PATCH 2 と GET だけ。一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\pj1202\`: `pri\`・`prod\`・`check_primary.py`・`add_corrections.py`・`ledger_new5.json`・`dump_before.json`／`dump_after.json`・`opdetail_before.json`・`ranking_before.json`・`grid_meta_now.json`・`build.log`）にだけ作った。消していない。
- 順番: 一次の取り直し・道具の写し・GET だけの確かめ・dry run は、153 行の push（19:03:45）の後、153 行の Vercel の success（19:10:21）を待つ間にした。microCMS への書込は success の後（19:11:14〜）。
- **資料名の台帳**（便に書かれていない・受け入れ基準の「資料名は書く前に一次の title を取り台帳に登録」による）: 最初に Python で JSON を書き直したら、字下げ（1 → 2）と手で 1 行に書かれた配列の形が変わり、全行の差になった。リポの版（`git show HEAD:src/data/source-documents.json`）で戻してから、配列の末尾に 5 件を文字列で足し直した（最後の差は 45 行の追加だけ）。
- `/grid/kyu-836` は福岡県の変電所（便の「例」）。書込の前に開いていない（#127 の対象ではないが、前の取得も無い）ので「前と同じ」は title・description・h1 の中身から言えることだけ（どれも案件数を含まない）。県のページ 47 本と変電所の一覧のページは 12/1 のビルドと比べて変化 0。
- 書込の webhook のビルド（19:19:58 公開）から `e959e58` の公開（19:34:02）までの約 14 分は、データは新しく、訂正履歴 616 件目（太田）と資料名の台帳は入る前の形だった（11/22 の記録と同じ「途中の形」）。
- Vercel のビルドでは、この報告の commit までの間、訂正履歴の internalRef の報告が無いという WARN が出るはず（ビルドは止めない・151 行と同じ。ログは見ていない）。
- 新規 3 件の id は自動採番（slug と違う）。projects ではこれまでと同じで、詳細は slug で引く。

# projects 便（2026-12-08）— パシフィコ・エナジー大分・下厚崎と大分日出の追加（POST 3）

microCMS `projects` の **POST 3**。PATCH・DELETE・PUT・301・除外・訂正履歴 0（便のとおり）。リポは POST の計画の道具（12/4 の写し）・計画の写し・書込の記録・資料名の台帳 4 件。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\projects便_パシフィコ大分と下厚崎と大分日出の追加_POST3_Claude_Code投入_2026-12-08起草_ユウ.md`（9,256 バイト・sha256 の先頭 16 桁 `af731361c49de4fe`＝`_QUEUE.md` と一致） |
| 計画 | 同フォルダの `projects-plan-2026-12-08_X_パシフィコ大分と下厚崎と大分日出の追加_一次照合済み_ユウ.json`（16,460 バイト・sha256 の先頭 16 桁 `df893584881320d5`＝便と一致）。リポに `reports/projects-plan-2026-12-08-X_ユウ.json` として写した |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 174 行（GO: ユウ 12/08 22:54・EDAさん 12/8 22:52「任せます　進めて」） |
| 開始 | 2026-12-08 23:21 JST（173 行を DONE にした後）・HEAD `01be9e4` |
| 道具 | `scripts/build-projects-posts-2026-12-08.ts --part=X`（GET だけ・`build-projects-posts-2026-12-04.ts` の写しで表だけ変えた）→ `scripts/apply-projects-2026-12-03.ts --plan=reports/projects-pacifico-posts-2026-12-08.json`（`runApplier`・既定 dry run）。記録は `reports/projects-pacifico-posts-{dry,apply,rerun}-2026-12-08.json` |
| 停止条件 | rm 系 0・push --force 0・.env 表示 0（読み込みのみ）・microCMS は POST 3 と GET だけ（DELETE・PUT 0）・webhook は止めていない・173 行と同時に走らせていない |

## (1) 照合と書く前の確かめ

- **一次 4 本**を素の curl で取り直した（23:22:13〜23:22:21 JST・約 1.5 秒あけ・ブラウザのふりをする UA なし）。4 本とも HTTP 200。

| 鍵 | 一次 | HTTP・バイト | sha256 の先頭 16 桁 | 計画との比較 |
|---|---|---|---|---|
| PO | パシフィコ・エナジー 2026-12-04（大分の着工） | 200・46,194 | `0274ef9794d29262` | 同じ |
| PS | パシフィコ・エナジー 2026-12-01（下厚崎の稼働） | 200・45,471 | `e4575d5a3b82489a` | 同じ |
| RS | RSBM（PR TIMES・RSアセットアドバイザーズのページ）2026-05-29 | 200・296,466 | `8c6c187a6a91377b` | 計画は `1fd0cc254d6d9145`（同じバイト数）。PR TIMES のページの動く部分の差。`dateModified` 2026-06-01 04:40:02＝ユウの照合より前 |
| IE | 伊藤忠エネクス（PR TIMES）2026-05-29 | 200・245,243 | `3f86b743da8313e8` | 計画は `32ab81627cd0e6e2`（245,241 バイト）。同上。`dateModified` 2026-05-29 18:10:14 |

- **照合**（scratchpad の `pz1208\check_X.py`。NFKC にして空白を除き、**各行の `own_primary` の一次だけ**に照らした。本文の「」は入れ子を外側で 1 つに数えた）:

| 行 | 照らした一次 | `ev` | 本文の「」 | 出典リンク |
|---|---|---|---|---|
| Z1 `pacifico-oita-bess` | PO | 10/10 | 7/7 | 1 |
| Z2 `pacifico-nasushiobara-bess` | PS | 9/9 | 8/8 | 1 |
| Z3 `oita-hiji-bess` | RS・IE | 14/14 | 14/14 | 2 |

  - 合わないもの 0（`ev` 33/33・「」29/29＝便の「29 か所」と同じ）。
  - 否定テスト 4 通り（「定格出力 51MW」→52MW・「2028年9月頃」→3月頃・「1,988kW」→1,898kW・「約200MWh」→約100MWh）で 4 通りとも NG を出した（計画の写しは元に戻した・sha256 `df893584881320d5`）。
  - Z3 の RSBM の出典リンクの文字は「RSBM株式会社のプレスリリース（PR TIMES・2026年5月29日）」のまま（便のとおり）。
- **書く前の確かめ**（GET だけ・23:23）: slug 3 つは 0 件。projects を全件 GET（**450 件**・id の重複 0）し、`PROJECTS_301` の 301 元 63 件を除いた 387 件を名前・所在地・出典で見た: 「パシフィコ」「下厚崎」「日出」「アルタイル」「RSBM」「伊藤忠エネクス」・一次 4 本の URL を含む既存は **`pacifico-tokyo`（小金井・東京都）だけ**＝別の設備。同じ市町村の既存は `kamigumi-hiyoshibaru-bess`（上組・大分市・20MW）と `tc-nasushiobara`（東京センチュリー・那須塩原市・30MW）で、どちらも別の案件（便のとおり）。日出町の既存 0。select の値（建設中・稼働中・計画中・容量市場・需給調整市場・JEPX）は選択肢にある。
- **dry run**: POST 3（各 13 field）・中止 0・失敗 0・生の文字列の不一致 0。
- **#127**: 書込の前に、新しい 3 ページ・`/projects`・県のページ・事業者ページは本番で開いていない。

## (2) 書込と GET 照合

- **POST 3**（23:24:10〜23:24:19 JST）: 3 件とも **全 13 field が送信値と一致**（#106・applier の照合）。別に GET して、select の値（状態・市場参加）が落ちていないことも確かめた。→ dry run の再実行: **skip 3**。

| | slug（id） | GET で読み戻した値 |
|---|---|---|
| Z1 | `pacifico-oita-bess`（`tmj3nb6aa`） | パシフィコ・エナジー大分蓄電池プロジェクト・**建設中**・50／200・大分県 大分市・事業者 パシフィコ・エナジー株式会社・EPC 空・運転開始「2027年後半」・市場 空 |
| Z2 | `pacifico-nasushiobara-bess`（`dve646mqr_ef`） | パシフィコ・エナジー下厚崎蓄電池プロジェクト・**稼働中**・2／10・栃木県 那須塩原市・事業者 パシフィコ・エナジー株式会社・EPC 空・運転開始「2026年11月21日」・市場 容量市場・需給調整市場・JEPX |
| Z3 | `oita-hiji-bess`（`xnbcqxcosa`） | 大分日出蓄電所・**計画中**・51／204・大分県 速見郡日出町・事業者 合同会社アルタイル・EPC 空・運転開始「2028年9月頃」・市場 空 |

## (3) 台帳・build

- **資料名の台帳** `src/data/source-documents.json` に **4 件**（615 → 619・一次 4 本は全部未登録だった）。`title_verbatim` は 23:22 に取った `<title>` の逐語。配列の末尾に足しただけ。台帳はページからは読まれない（verify だけが読む）ので、build の後に足して `verify:source-names` を流し直した: src は台帳に無い資料名 0 種・microCMS を含めると 34 種（どれも前からある policy-events の資料名。本便の行は 0）。
- `npm run type-check` ok（`TYPECHECK EXIT 0`）。`npm run build`（**`BUILD EXIT 0`**・〜23:29）の prebuild の verify は全部 ok。`--html .next/server/app` で `verify:projects-labels`（HTML 367 件・状態のバッジ無し 0）・`verify:projects-list`（軸 3: 行 316・`data-list-total` 316・見出し **稼働中 168／建設中 52／計画中 89／その他 7**）とも ok。`verify:operators` PASS・`verify:linkify` 15 ページとも clean。
- ビルドの `/projects`: **316 掲載件数・3,512.9 合計出力 MW（293 件分）・11,861.6 合計容量 MWh（279 件分）**＝見込みと同じ。新しい 3 行が表にある（運転開始の欄は「2026年11月21日」「2027年後半（予定）」「2028年9月頃（予定）」）。
- `projects-pref-count.json`: 変わったのは **大分県 7 → 9・栃木県 11 → 12** だけ。ビルドの `/grid/prefecture/大分県`・`/grid/prefecture/栃木県`: 「この県の蓄電所案件 9件」「12件」。title・description・h1 は変電所の件数だけで、案件の数を含まない（＝変わらない）。
- **事業者の判定の前後**（ビルドの生成物 `operators-detail-index.json` を、書込の前〔172 行のビルド・12/8 13:51〕と後で比べた・576 社）: `relatedProjects`（保有）が変わったのは **パシフィコ・エナジー（`pacifico-energy`）だけ**＝1 → 3（下厚崎・大分）。`involvedProjects`（関与）が変わったのは **伊藤忠エネクス（`agg-01078551`）だけ**＝0 → 1（大分日出蓄電所・**出資**）。Sungrow Japan・RSアセットアドバイザーズ・三井住友信託銀行・Aurora Energy Research・ベーカー&マッケンジー・野村の名の会社に変化なし。`relatedNews` はパシフィコ・エナジーだけ 1 → 3（173 行のニュース 2 本）。
- **ほかの生成物**: `grid-area-lists`・`grid-detail-index` は生成時刻だけ。`related-news-map`・`glossary-detail-index` は新しい行とニュースが関連の候補に入った分。**`market-monthly-site.json` の 2026-11 の「運転開始」が 7 → 8 件・13.9 → 15.9 MW**（下厚崎の運転開始 2026年11月21日が 11 月に入る）→ (4) の気づき 1。

## (4) 本番の確認

- push 23:33（`8ebf671`）→ Vercel **success 23:44:09**（GitHub の commit の状態を 1 分ごとに見た・待つ間は本番を見に行っていない）。`/build-info.json` の builtAt **23:39:52**。
- 照合（23:45:06〜23:45:59・1 本ずつ約 5 秒あけ・素の URL・1 回だけ・403 の challenge なし）:

| ページ | HTTP・x-vercel-cache・age | 確かめたこと |
|---|---|---|
| `/build-info.json` | 200・PRERENDER・0 | builtAt 2026-12-08T23:39:52+09:00 |
| `/projects` | 200・**HIT・38** | **316 掲載件数・3,512.9 MW（293 件分）・11,861.6 MWh（279 件分）**・`data-list-total` 316・**稼働中 168／建設中 52／計画中 89／その他 7**＝見込みどおり。見える本文がローカルのビルドと同じ（HIT の age 38＝本 deploy の公開〔23:44:09〕の後に作られたもの） |
| `/projects/pacifico-oita-bess` | 200・PRERENDER・0 | title・h1「パシフィコ・エナジー大分蓄電池プロジェクト」・description「…出力50MW・容量200MWh。」・本文の段落 3/3・運転開始「2027年後半」・事業者・市区町村 |
| `/projects/pacifico-nasushiobara-bess` | 200・PRERENDER・0 | title・h1「パシフィコ・エナジー下厚崎蓄電池プロジェクト」・description「…出力2MW・容量10MWh。」・本文 3/3・「2026年11月21日」・市場 3 つ（容量市場・需給調整市場・JEPX） |
| `/projects/oita-hiji-bess` | 200・PRERENDER・0 | title・h1「大分日出蓄電所」・description「大分県速見郡日出町に所在する…出力51MW・容量204MWh。」・本文 4/4・「2028年9月頃」・合同会社アルタイル |
| `/grid/prefecture/大分県` | 200・PRERENDER・0 | 「この県の蓄電所案件 **9件**」（2 か所）・title・description・h1 がローカルのビルドと同じ（案件の数を含まない） |
| `/grid/prefecture/栃木県` | 200・PRERENDER・0 | 「この県の蓄電所案件 **12件**」（2 か所）・同上 |
| `/operators/pacifico-energy` | 200・PRERENDER・0 | 大分・下厚崎・小金井の 3 行。見える本文がローカルのビルドと同じ |
| `/operators/agg-01078551` | 200・PRERENDER・0 | 「関与する案件（保有以外）」に「**出資** 大分日出蓄電所 51MW / 204MWh / 大分県」。見える本文がローカルのビルドと同じ |
| `/market/monthly/2026-11` | 200・PRERENDER・0 | 「運転開始が2026年11月の蓄電所（状態が稼働中のもの）は **8 件**です（出力が分かる 8 件の合計 **15.9 MW**）」・下厚崎の行あり（運転開始の欄は「2026年11月21日」）。見える本文がローカルのビルドと同じ → (5) の 1 |

- **IndexNow**: `reports/projects-pacifico-hiji-2026-12-08.indexnow-urls.txt` の 6 URL（新しい 3 ページ・`/projects`・`/operators/pacifico-energy`・`/operators/agg-01078551`＝便のとおり）。dry run（6 件・本番の鍵のファイル 200 一致・鍵 `605d…`）→ `--apply`（23:46:4x）→ **1〜6 件目 HTTP 200（受理）**。記録 `reports/projects-pacifico-hiji-2026-12-08.indexnow.json`（鍵は記録に無い）。中身が変わった県のページ 2 本と `/market/monthly/2026-11` は便の一覧に無いので送っていない。

## (5) 申告・気づき

1. **月報の 11 月号が変わる**（便の見込みに無いページ）: `/market/monthly/2026-11` の「蓄電所の 1 か月」は当サイトの一覧から作るので、下厚崎（稼働中・運転開始 2026年11月21日）が入り **7 か所・13.9 MW → 8 か所・15.9 MW** になる（172 行の報告の数とは変わる）。「加えた」は publishedAt の月で数えるので 12 月の本便は入らない。設計どおりの動きとして直していない。
2. 下厚崎の運転開始の欄は計画どおり「2026年11月21日」（日付だけの既存の行は `2026-11-30` の形が多い）。`src/lib/projects-cod.ts` は両方の形を読むので、並び・月報・予定日超過の判定は正しく動く（月報で 11/21 の位置に入った）。一覧と月報の表の表示は書いた文字のまま（月報の表は「2026-11-20」「2026年11月21日」「2026-11-24」と形が混ざる）。そろえるなら cod を `2026-11-21` にする PATCH 1 件（別の便で）。
3. ローカルの build のログに `getAllNews` のページングの重複除去と欠落の WARN（2〜4 件）。手元の fetch のキャッシュの新旧が混ざったときに出るもの（本番のビルドは関係しない・10/5 に確かめた型）。★WARN は 0。
4. 一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\pz1208\`: `pr\`〔一次 4 本〕・`plan.json`・`plan_backup.json`・`check_X.py`・`ledger_add.py`・`projects_before.json`・`p301.txt`〔空・使わなかった〕・`gen_before\`〔書込前の生成物 17 本〕・`get_after.json`・`typecheck.log`・`build.log`・`srcnames.log`）にだけ作った。消していない。**申告**: 生成物の控えを取るときに、`gen_before\` のほかに同じ 17 本を `pz1208\` の直下にも写してしまった（重複の写し・`operators-detail-before.json` も同じ中身・消していない）。
5. `_QUEUE.md` の 174 行を DONE にした。30 分後の確かめはユウ。CC は 1 回見て終えた。

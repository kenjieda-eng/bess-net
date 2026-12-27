# projects 便（2026-12-27）— 12/25 の取りこぼしニュース便の 6 か所を蓄電所一覧に足す（POST 6）

microCMS `projects` の **POST 6**。PATCH・DELETE・PUT・301・除外・訂正履歴・更新履歴 0（便のとおり）。リポは POST の計画の道具（12/8 の写し）・計画の写し・書込の記録・資料名の台帳 9 件。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\projects便_取りこぼし6か所の追加_POST6_Claude_Code投入_2026-12-27起草_ユウ.md`（18,028 バイト・sha256 の先頭 16 桁 `de2d2516e0332a37`＝`_QUEUE.md` と一致） |
| 計画 | 同フォルダの `projects-plan-2026-12-27_X_取りこぼし6か所の追加_一次照合済み_ユウ.json`（28,623 バイト・sha256 の先頭 16 桁 `d488ed61ac98f204`＝便と一致）。リポに `reports/projects-plan-2026-12-27-X_ユウ.json` として写した（写しの sha256 も同じ・否定テストの後も同じ） |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 233 行（GO: ユウ 12/27 13:35・EDAさん 12/27 13:34「全てGoです　任せます」） |
| 開始 | 2026-12-27 14:34:28 JST（232 行を DONE にした後）・HEAD `0a01302`（232 行の報告の commit）・ほかの node・tsc のプロセス 0 |
| 道具 | `scripts/build-projects-posts-2026-12-27.ts --part=X`（GET だけ・`build-projects-posts-2026-12-08.ts` の写しで表だけ変えた）→ `scripts/apply-projects-2026-12-03.ts --plan=reports/projects-torikoboshi6-posts-2026-12-27.json`（`runApplier`・既定 dry run）。記録は `reports/projects-torikoboshi6-posts-{dry,apply,rerun}-2026-12-27.json` |
| 停止条件 | rm 系 0・push --force 0・.env 表示 0（読み込みのみ）・microCMS は POST 6 と GET だけ（PATCH・DELETE・PUT 0）・webhook は止めていない・232 行と同時に走らせていない |

## (1) 照合と書く前の確かめ

- **一次 9 本**を素の curl で取り直した（14:34:37〜14:34:55 JST・1.5 秒あけ・`-L`・ブラウザのふりをする UA なし）。9 本とも HTTP 200。

| 鍵 | 一次 | HTTP・バイト | sha256 の先頭 16 桁 | 便の表との比較 |
|---|---|---|---|---|
| IDEX | 新出光 2026-10-28（PDF） | 200・848,789 | `44e07538c6f309fd` | 同じ |
| SEI | 住友電気工業 2026-10-28（web） | 200・176,533 | `c1e88ccc9179985c` | 同じ |
| JALCO | JALCOホールディングス 2026-11-10（JPX・PDF） | 200・520,989 | `e3b97a4ff6a66e86` | 同じ |
| KAIHAN | 海帆 2026-11-27（JPX・PDF） | 200・151,311 | `1e1c8edcb82ad368` | 同じ |
| GLOME12 | グローム・ホールディングス 2026-12-11（JPX・PDF） | 200・12,557 | `713169fe71adf020` | 同じ |
| GLOME07 | グローム・ホールディングス 2026-07-21（PR TIMES・web） | 200・255,972（`prtimes.jp` → 301 → `prtimes.com` の同じパス） | `429eee35c61ecca1` | 便は 255,970・`056d17302bac98d4`（PR TIMES のページの動く部分の差）。`dateModified` 2026-07-21 19:10:17＝改訂なし |
| BM12 | Birdman 2026-12-17（JPX・PDF） | 200・174,614 | `d119d5a277b6b0d0` | 同じ |
| BM07 | Birdman 2026-07-02（JPX・PDF） | 200・668,114 | `aee69d4881975ea4` | 同じ |
| SCE | エスクリプトエナジー 2026-12-09（同社のサイト・PDF） | 200・590,282 | `b7dbf879df0cb42d` | 同じ |

- **照合**（scratchpad の `pj1227\check_pj.py`。NFKC にして空白を除き、**各行の `own_primary` の一次だけ**に照らした。本文の「」は入れ子を外側で 1 つに数え、出典リンクの `<a>` の中は数えない）。照らした文字は 2 通り:
  - **A（便の決まりの形）**: バイト数と sha256 が同じ 8 本（PDF 7・SEI）は控えのフォルダの `.txt`、GLOME07 は手元の HTML から取り出した文字 → **`ev` 58/58・「」 57/57・合わない 0**。
  - **D（手元だけで取り出した文字）**: PDF 7 本は pdfplumber、web 2 本は手元の HTML → **`ev` 58/58・「」 57/57・合わない 0**（A と同じ結果）。
  - 参考: 手元の `pdftotext`（Xpdf 4.00）は、表の行で見出しと値が 1 行ずれる（`-layout` でも長洲の設備概要・Birdman の表で 12 件）。GLOME12 は日本語の CMap（Adobe-Japan1）が手元に無く 0 字。どちらも D の pdfplumber では全部合った。

| 行 | 照らした一次 | `ev` | 本文の「」 | 出典リンク |
|---|---|---|---|---|
| A1 `idex-nagasu-bess` | IDEX・SEI | 13/13 | 12/12 | 2 |
| A2 `jalco-narita-bess` | JALCO | 7/7 | 9/9 | 1 |
| A3 `kaihan-soit31-bess` | KAIHAN | 8/8 | 7/7 | 1 |
| A4 `glome-toyooka-tanto-bess` | GLOME12・GLOME07 | 9/9 | 5/5 | 2 |
| A5 `birdman-sakaiminato-bess` | BM12・BM07 | 11/11 | 14/14 | 2 |
| A6 `sce-choshu-shunan-bess` | SCE | 10/10 | 10/10 | 1 |

  - 否定テスト 5 通り（A1 の ev「1,990kW」→1,900kW・A2 の本文「8.14MWh」→8.41MWh・A3 の本文「1,959.9kW」→1,995.9kW・A4 の ev「1,988kW」→1,898kW・A6 の本文「パワーコンディショナ24台」→42台）で 5 通りとも NG を出した（写しは scratchpad にだけ作った。計画の写しの sha256 は `d488ed61ac98f204` のまま）。
- **書く前の確かめ**（GET だけ・14:36）: slug 6 つは 0 件。projects を全件 GET（**453 件**・id の重複 0）し、`PROJECTS_301` の 301 元 63 件を除いた 390 件を、同じ県・市町村・名前の語・一次 9 本の URL で見た:
  - 一次 9 本の URL を出典か本文に持つ既存の行は 0。
  - 同じ市町村・名前の語で出た行は、便が挙げた 4 つ（`js-tamana-nagasu-bess`・`namiju-sakaiminato-bess`・`nc-shunan-yuno`・`glome-nishikata-kanai-2465-bess`）と、便に無い 2 つ → (5) の 1:
    - `mikimori-tamana-gun-bess`（熊本県玉名郡蓄電所（三木森HD）・計画中・出力と容量は調査中・運転開始「2026年12月（予定）」・出典は三木森ホールディングスの 2026-07-09 の PR TIMES）。市区町村の欄が「玉名郡」で、10 案件のうちの 1 つ。事業者・出典・状態が違い、新出光の長洲蓄電所と同じ設備だと示すものは無い。
    - `pr-energy-bess-2`（小山市蓄電所（TAOKE ENERGY）・栃木県小山市・1.97 MW／8.14 MWh）。成田と同じ規格の値だが、市が違う。
- **dry run**（14:37:48）: POST 6（A1・A2・A5・A6 は 13 field、容量の欄を入れない A3・A4 は 12 field）・中止 0・失敗 0・生の文字列の不一致 0。
- **#127**: 書込の前に、新しい 6 ページ・`/projects`・県のページ・事業者ページ・月報は本番で開いていない。

## (2) 書込と GET 照合

- **POST 6**（14:38:03〜14:38:19 JST）: 6 件とも **全 field が送信値と一致**（#106・applier の照合）。別に GET して、select の値（状態・市場）が落ちていないことも確かめた。→ dry run の再実行: **skip 6**。

| | slug（id） | GET で読み戻した値 |
|---|---|---|
| A1 | `idex-nagasu-bess`（`r5212zfqb`） | 長洲蓄電所（新出光）・**稼働中**・1.99／8・熊本県 玉名郡長洲町・事業者 株式会社新出光・EPC 株式会社新出光ファシリティーズ・運転開始 `2026-11-01`・市場 空 |
| A2 | `jalco-narita-bess`（`7bbwt-hw8b`） | 成田蓄電所（JALCOホールディングス）・**建設中**・1.97／8.14・千葉県 成田市・事業者 JALCOホールディングス株式会社・EPC 空・運転開始「2027年1月末」・市場 需給調整市場 |
| A3 | `kaihan-soit31-bess`（`xsiyf3nnxeei`） | SOIT-31蓄電所（海帆）・**計画中**・1.9599／容量 空・鹿児島県 薩摩川内市田海町・事業者 株式会社海帆・運転開始「2028年6月」・市場 空 |
| A4 | `glome-toyooka-tanto-bess`（`0d3tawrmc`） | GM豊岡市但東町蓄電所（グローム・ホールディングス）・**稼働中**・1.988／容量 空・兵庫県 豊岡市但東町出合・事業者 福山医療器株式会社（グローム・ホールディングス株式会社の連結子会社）・運転開始 `2026-12-11`・市場 需給調整市場 |
| A5 | `birdman-sakaiminato-bess`（`8e4jkoz-r`） | 鳥取県境港市高松町の系統用蓄電池設備（Birdman）・**稼働中**・1.9999／8.128・鳥取県 境港市高松町・事業者 株式会社Birdman・運転開始 `2026-07-04`・市場 JEPX・需給調整市場 |
| A6 | `sce-choshu-shunan-bess`（`y94lf23om9`） | SCE長州周南蓄電所・**稼働中**・2／8・山口県 周南市大字長穂・事業者 エスクリプトエナジー株式会社・EPC 株式会社エネフォワード・運転開始 `2026-12-09`・市場 JEPX |

- **webhook**: `projects` の API にも webhook があり、POST 6 件で `0a01302` に 6 本のビルドが走った（14:38:18〜14:38:30 開始）。最後の 1 本（BU3Kqi・14:38:30 開始＝最後の書込 14:38:19 の後）が **14:49:30 success**、間の 5 本は Canceled。

## (3) 台帳・build

- **資料名の台帳** `src/data/source-documents.json` に **9 件**（628 → 637・一次 9 本は全部未登録だった）。PDF 7 本の `title_verbatim` は「（PDF・本文の見出し）」＋見出しの逐語（控えの `.txt` と手元の pdfplumber の両方で見出しを確かめた）。web 2 本は 14:34 に取った `<title>` の逐語。配列の末尾に足しただけ（既存 628 件は 1 字も変えていない）。`npm run verify:source-names`: src は「台帳に無い資料名 0 種」。microCMS も見ると「台帳に無い 216 種」と WARN が出るが、この道具が見るのは explainer・glossary・faq・policy-events だけで、projects は見ない（＝本便とは関係しない既存の分）。
- `npm run type-check` ok（EXIT 0）。`npm run build`（14:40:10〜14:46:22・**BUILD EXIT 0**）の prebuild の verify は全部 ok。ログに WARN は 0 行（★ の行は「抽出断片を除外: 579 → 576」の 1 行で、ほかの便のビルドにも同じ行がある）。`--html .next/server/app` で `verify:projects-labels`（HTML 367 件・状態のバッジ無し 0）・`verify:projects-list`（軸 3: 行 322・`data-list-total` 322・見出し **稼働中 172／建設中 54／計画中 89／その他 7**）とも ok。
- ビルドの `/projects`: **322 掲載件数・3,524.8 合計出力 MW（299 件分）・11,893.9 合計容量 MWh（283 件分）**＝見込みと同じ。ローカルのビルドでは、新しい 6 つの詳細ページの HTML は作られていなかった（`projects` の HTML は 367 件で、12/8 と同じ数。手元の fetch のキャッシュの slug の一覧で作った形と見られる・#116）。`next start` で開くと 6 ページとも 200 で描かれた。本番は 6 ページとも PRERENDER（(4)）。
- `projects-pref-count.json`: 変わったのは **熊本 17 → 18・千葉 8 → 9・鹿児島 5 → 6・兵庫 9 → 10・鳥取 3 → 4・山口 4 → 5** だけ＝見込みと同じ。
- **事業者の判定の前後**（ビルドの生成物 `operators-detail-index.json` を、書込の前〔229 行のビルド・12/26 19:46〕と後で比べた・576 社）: 変わったのは 6 社だけ＝見込みと同じ。
  - 保有（`relatedProjects`）: グローム・ホールディングス（`glome-hd`）1 → 2（`glome-toyooka-tanto-bess`）。
  - 関与（`involvedProjects`）: 住友電気工業（`sumitomo-electric`）0 → 1「機器供給」・電源開発（`agg-01050764`）0 → 1「運用・最適化」・電源開発〔J-POWER〕（`jpower`）0 → 1「運用・最適化」（3 つとも長洲）・東京ガス（`tokyo-gas`）4 → 5「運用・最適化」・エネフォワード（`agg-03010421`）0 → 1「EPC・施工」（2 つとも SCE長州周南）。
- **月報**（`market-monthly-site.json` の 2026-11）: 「運転開始」が **8 → 9 件・15.9 → 17.9 MW**（長洲 2026-11-01 が入る）＝見込みと同じ。
- **ローカル（`next start`・14:51）**: `/projects` 322・3,524.8・11,893.9。新しい 6 ページは 200・`<h1>` が名前・title が名前で始まる・事業者・市区町村・運転開始・EPC（A1・A6）が見える・本文の段落が全部ある（空白を除いて比べた。用語のリンクが入るので、空白込みでは一部の段落が合わない）。県のページ 6 つは「この県の蓄電所案件」が 18・9・6・10・4・5。title・description・h1 は変電所の件数だけで、案件の数を含まない。事業者ページ 6 つに新しい行へのリンク 1 つずつ。月報は「9 件」「17.9 MW」・長洲の行 1。新しい 6 ページの `<main>` の中の内部リンク 38 本は全部 200。

## (4) 本番の確認

- push 14:53:55（`480786e`）→ Vercel **success 15:01:41**（C4F1ao・GitHub の commit の状態を 1 分ごとに見た・待つ間は本番を見に行っていない）。`/build-info.json` の builtAt **14:57:28**。
- 照合（15:02:29〜15:04:27・1 本ずつ 5 秒あけ・素の URL・1 回だけ）。数え方: `<script>`・`<style>`・`<!-- -->` を除き、タグを剥がした見える文字で数えた。本文の段落は空白を除いて比べた。

| ページ | HTTP・x-vercel-cache・age | 確かめたこと |
|---|---|---|
| `/projects` | 200・PRERENDER・0 | **322 掲載件数・3,524.8 MW（299 件分）・11,893.9 MWh（283 件分）**・`data-list-total` 322・見出し **稼働中 172／建設中 54／計画中 89／その他 7**＝見込みどおり |
| `/projects/idex-nagasu-bess` | 200・PRERENDER・0 | `<h1>`・title が名前・本文の段落 5/5・事業者・市区町村・運転開始・EPC・description「…出力1.99MW・容量8MWh。」 |
| `/projects/jalco-narita-bess` | 200・PRERENDER・0 | 同上・段落 4/4・「2027年1月末」・description「…出力1.97MW・容量8.14MWh。」 |
| `/projects/kaihan-soit31-bess` | 200・PRERENDER・0 | 同上・段落 4/4・「2028年6月」・description「…出力1.9599MW。」（容量なし） |
| `/projects/glome-toyooka-tanto-bess` | 200・PRERENDER・0 | 同上・段落 4/4・事業者「福山医療器株式会社（グローム・ホールディングス株式会社の連結子会社）」・description「…出力1.988MW。」 |
| `/projects/birdman-sakaiminato-bess` | 200・PRERENDER・0 | 同上・段落 4/4・description「…出力1.9999MW・容量8.128MWh。」 |
| `/projects/sce-choshu-shunan-bess` | 200・PRERENDER・0 | 同上・段落 4/4・EPC「株式会社エネフォワード」・description「…出力2MW・容量8MWh。」 |
| `/grid/prefecture/{熊本県・千葉県・鹿児島県・兵庫県・鳥取県・山口県}` | 6 つとも 200・PRERENDER・0 | 「この県の蓄電所案件」が **18・9・6・10・4・5 件**（各 2 か所）。title・description・h1 は変電所の件数だけで、案件の数を含まない（ローカルのビルドと同じ文字） |
| `/operators/glome-hd` | 200・PRERENDER・0 | 案件のリンク 2（第2号と、新しい但東町） |
| `/operators/sumitomo-electric` | 200・PRERENDER・0 | 長洲へのリンク 1・「機器供給」 |
| `/operators/agg-01050764`・`/operators/jpower` | どちらも 200・PRERENDER・0 | 長洲へのリンク 1・「運用・最適化」 |
| `/operators/tokyo-gas` | 200・PRERENDER・0 | SCE長州周南へのリンク 1・「運用・最適化」 |
| `/operators/agg-03010421` | 200・PRERENDER・0 | SCE長州周南へのリンク 1・「EPC・施工」 |
| `/market/monthly/2026-11` | 200・PRERENDER・0 | 「運転開始が2026年11月の蓄電所（状態が稼働中のもの）は **9 件**です（出力が分かる 9 件の合計 **17.9 MW**）」・長洲の行 1 |

- **IndexNow**（15:04:47）: `reports/projects-torikoboshi6-2026-12-27.indexnow-urls.txt` の 14 URL（新しい 6 ページ・`/projects`・事業者 6 ページ・`/market/monthly/2026-11`＝便のとおり）を `--urls … --apply --log=reports/projects-torikoboshi6-2026-12-27.indexnow.json` で 1 回。本番の鍵のファイル HTTP 200・中身一致、**1〜14 件目 HTTP 200（受理）**。鍵は先頭 4 文字だけ（`605d…`）。

## (5) 申告・気づき

1. **便の一覧に無い近い行が 2 つ**（(1) の書く前の確かめ）: `mikimori-tamana-gun-bess`（三木森HD の玉名郡・計画中・町名なし）と `pr-energy-bess-2`（TAOKE ENERGY の小山市・1.97 MW／8.14 MWh＝成田と同じ規格の値）。どちらも事業者・出典・所在地（市）が違い、同じ設備だと示すものは無いので、書いた。三木森HD の玉名郡の行は、町名が分かれば長洲町か別の町か確かめられる（ユウへ）。
2. **長洲の状態「稼働中」**は、便のとおり新出光と住友電気工業の 2026-10-28 の発表（設備概要の「商業運転開始日 2026年11月1日」）による。11/1 より後の日付で「始めた」と書いた一次は、CC も読んでいない。
3. **手元の `pdftotext` で照らせない PDF がある**: 表の行が 1 行ずれる（長洲の設備概要・Birdman の表）・GLOME12 は日本語の CMap が無く 0 字。便の決まり（同じ sha256 なら控えの `.txt`）に加え、手元の pdfplumber で全部を取り出し直して照らした（(1) の D）。
4. **`projects` の API にも webhook がある**: POST 6 件で 6 本のビルドが走った（最後の 1 本 14:49:30 success）。CLAUDE.md #125 の「webhook のある API」の例に projects は書かれていない。
5. 月報の 11 月号は 8 → 9 件・15.9 → 17.9 MW（便の見込みどおり）。7 月号・12 月号はまだ無い。
6. 一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\pj1227\`: `pr\`〔一次 9 本〕・`txtA\`・`txtB\`・`txtC\`・`txtD\`〔照らした文字 4 通り〕・`neg\`〔否定テストの写し 5 つ〕・`check_pj.py`・`neg.py`・`html2txt.py`・`pdf2txt.py`・`ledger_add.py`・`check_site.py`・`linkcheck.py`・`projects_before.json`・`p301.txt`・`overlap.txt`・`get_after.json`・`gen_before\`〔書込前の生成物 17 本〕・`local\`・`prod\`〔取得物〕・各ログ）にだけ作った。消していない。
7. `_QUEUE.md` の 233 行を DONE にした。30 分後の確かめはユウ。CC は 1 回見て終えた。

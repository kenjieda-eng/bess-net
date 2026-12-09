# 流通案件のページ便その3（2026-12-09）— ページ内の印がヘッダーに隠れない・免責の空白・訂正履歴に /anken の 1 件

コードのみ・microCMS の書き込み 0。ユウの差分をそのまま当てた（4 ファイル）。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\流通案件のページ便その3_印の位置と訂正履歴_コードのみ_Claude_Code投入_2026-12-09起草_ユウ.md`（sha256 の先頭 16 桁 `2f248b8162324a75`＝`_QUEUE.md` と一致） |
| 差分 | 同フォルダの `流通案件のページ便その3_差分_2026-12-09_ユウ.patch`（8,984 バイト・sha256 の先頭 16 桁 `c6cfeebceedb6d4f`＝便と一致）。`git apply --check` ok → 当てた（4 ファイル・+38／−5） |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 182 行（GO: ユウ 12/09 14:55・EDAさん 12/9 14:55「GOしてください」） |
| 開始 | 2026-12-09 15:13 JST・HEAD `5e104cc`（181 行の報告＝便の書いたとおり・181 は DONE） |
| 訂正履歴の日付 | `2026-12-09`（差分のまま。本便が本番に出た日も 12/9） |
| 停止条件 | rm 系 0・push --force 0・.env 表示 0（読み込みのみ）・microCMS の書き込み 0・差分に無い変更 0（文を足していない・言い換えていない）・ほかの GO 便と同時に走らせていない（GO は本便の 1 行だけ） |

## (1) build と検査

- 変えたファイル: `src/app/globals.css`（`.anchor-below-header`）・`src/app/anken/page.tsx`（`#list`・`#secondary`・`#area-…` の行を class に・免責の空白）・`src/app/editorial-policy/page.tsx`（`#related-company` を class に）・`src/data/corrections.json`（末尾に `20261209-01`）＝差分のとおり。
- `npm run build`（**`BUILD EXIT 0`**）: 3 ページとも ○（静的）のまま。`npx tsc --noEmit` **exit 0・誤り 0 件**（build の後）。
- `npm run verify:corrections`（prebuild の中と単独の 2 回）: **exit 0 だが WARN 1 件**（便の「ok」と違う → (3) の 1）。
  - `[verify:corrections] 検査 18361 件・記録 623 件（訂正 497・表示の停止 125・表示の再開 1）`
  - `WARN 1 件 - 20261209-01: /anken に記事末の「訂正履歴」を出すページが無い`
  - 181 行のビルドでは `検査 18333 件・記録 622 件（訂正 496・…）`・`ok`。ほかの検査（日付・種類・一次・社内の語・表示の状態・報告の実在）はこの 1 件でも通っている（WARN はこの 1 行だけ）。

## (2) ローカルと本番の確かめ

比べる元は、本番の旧版 3 ページ（15:14 に素の URL で取った・3 本とも HIT・age 1,361／2,380／2,826）。

| ページ | 確かめたこと | 前 → 後 |
|---|---|---|
| `/anken` | 印 11 個（`#list`・`#secondary`・`#area-` 9 つ）の class `anchor-below-header` | 0 → **11**（インラインの `scroll-margin-top:7rem` 29 → 0〔前は表の 27 行すべてと節 2 つに付いていた。いまは印の付いた 9 行と節 2 つだけが class を持つ〕） |
| `/anken` | 免責「務めるRAUL株式会社」／「務める RAUL株式会社」 | 0／1 → **1／0** |
| `/anken` | 「RAUL株式会社」・表の行・「実例」 | 3・27・0 → **3・27・0**（変わらない） |
| `/editorial-policy` | `#related-company` の節 | `class="page-section" style="scroll-margin-top:7rem"` → **`class="page-section anchor-below-header"`** |
| `/corrections` | 件数の文・表示の件数 | 「いま 622 件（訂正 496 件・…）」「622 件のうち 622 件を表示」→ **「いま 623 件（訂正 497 件・表示の停止 125 件・表示の再開 1 件）」「623 件のうち 623 件を表示」** |
| `/corrections` | 先頭の記録 | 2026年12月3日・上組 → **「2026年12月9日・訂正・レポート・その他 蓄電所の流通案件（全国）｜売買・連系枠確保済案件の取り次ぎ」**・直す前の 2 行・直した後・一次 1 本（差分の文のまま）。`/anken` へのリンク 2 → 3 |

- **印の位置（内蔵ブラウザ・ローカルの `next start`）**: ページを開いた直後と、ページ内で印を順に替えたとき（`location.hash`）の両方で、上に貼りつく要素（お知らせの帯とヘッダー）の下端と、飛んだ先の頭の位置を測った。

| 幅 | ヘッダーの下端 | 飛んだ先の頭 | 余白 | 測った印 |
|---|---|---|---|---|
| 1280 | 197px | 224px（14rem） | **+26〜+27px** | `#list`・`#secondary`・`#area-kyushu`・`#area-chubu`・`#area-hokkaido`・`/editorial-policy#related-company`（見出しの頭も 224px） |
| 768 | 249px | 272px（17rem） | **+23〜+24px** | `#list`・`#secondary`・`#area-kyushu`・`#area-chubu`・`#related-company` |
| 375 | 75px | 96px（6rem） | **+21px** | 同じ 5 つ |

  - 幅 1280 の `/anken#area-chubu`: 中部の 1 行目の頭が 224px（ヘッダーの下）。その上に関東の最後の行（169〜224px）の下半分が見える。画面でも中部の 1 行目から読める（181 行の申告の「中部の 1〜2 行目が隠れる」は解消）。
- commit `cbc757a`・push 15:23 → Vercel **success 15:29:49**（GitHub の commit の状態を 1 分ごとに見た・待つ間は本番を見に行っていない）。`/build-info.json` の builtAt **15:25:48**。
- 本番（素の URL・1 本ずつ約 5 秒あけ・1 回だけ）:

| ページ | 時刻・HTTP・x-vercel-cache・age | 確かめたこと |
|---|---|---|
| `/build-info.json` | 15:30:27・200・PRERENDER・0 | builtAt 2026-12-09T15:25:48+09:00 |
| `/anken` | 15:30:33・200・PRERENDER・0・152,185 バイト | **見える本文がローカルと同じ**（バイト数も同じ）・上の表の数も同じ |
| `/corrections` | 15:30:39・200・PRERENDER・0・2,079,040 バイト | **見える本文がローカルと同じ**（バイト数も同じ）・上の表の数も同じ |
| `/editorial-policy` | 15:30:45・200・PRERENDER・0・53,611 バイト | **見える本文がローカルと同じ**（バイト数も同じ）・上の表の数も同じ |

  - HTML の生の差は、3 本とも JS の chunk の名前（hash）と buildId だけ（ローカルと Vercel で別のビルドのため）。
  - 本番の CSS（`/_next/static/css/5623e2fd3eabf42b.css`・15:30 台に 1 回）に `.anchor-below-header{scroll-margin-top:6rem}`・`@media (min-width:768px){…17rem}`・`@media (min-width:1024px){…14rem}` がある。
- **IndexNow**: `reports/anken-anchor-2026-12-09.indexnow-urls.txt` の 3 URL（`/anken`・`/editorial-policy`・`/corrections`）。dry run（3 件・本番の鍵のファイル 200 一致・鍵 `605d…`）→ `--apply`（15:33:32）→ **1〜3 件目 HTTP 200（受理）**。記録 `reports/anken-anchor-2026-12-09.indexnow.json`（鍵は記録に無い）。

## (3) 申告・気づき

1. **申告（便の確かめと違った）: `verify:corrections` が WARN 1 件**（exit 0・ビルドは通る）。`/anken` には記事末の「訂正履歴」の部品（`<CorrectionHistory path=…>`）が入っていない。そのため本便の 1 件は **`/corrections` にだけ載り、`/anken` の記事末には出ない**。編集方針は「何を、いつ訂正したかを記事末「訂正履歴」に残します」と書いている。検査（`scripts/verify-corrections.ts` の 4b）は、部品の無いパスを警告にする（例外は一覧のページ `/events`・`/policy-calendar`・`/subsidies`・`/projects` だけ）。部品を `/anken` に差し込むか、`/anken` を例外の一覧に足すかは、差分に無い変更なので**していない**。次の便でどちらかを選ぶのはユウの判断。
2. 気づき（直していない）: `/corrections` で本便の 1 件の種別の札は「**レポート・その他**」と出る（`/anken` のパスに当てはまる区分が無いため）。差分の外。
3. 申告: 一時物は scratchpad の `aa1209\`（比べる元・ローカルと本番の取得物・本番の CSS・数える道具 `chk182.py`・印の位置のメモ `anchors_local.txt`・ビルドのログ）にある。消していない。確かめのブラウザ操作は内蔵ブラウザでローカルの `next start` に対してだけ（幅は確かめの後に desktop へ戻し、サーバーは止めた）。
4. 181 行の申告の 3 つのうち、印の位置（幅の広い画面で見出しが隠れる）と免責の半角空白は本便で解消。訂正履歴は `/corrections` に 1 件載った（記事末は上の 1）。

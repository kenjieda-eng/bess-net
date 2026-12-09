# projects 便（2026-12-09）— 下厚崎の運転開始の書き方をそろえる（PATCH 1・1 欄）

microCMS `projects` の **PATCH 1 件・1 欄（cod）**。POST・DELETE・PUT・301・除外・訂正履歴 0（便のとおり）。本文は変えていない。リポは計画の道具（12/6 の写し）・計画の写し・書込の記録。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\projects便_下厚崎の運転開始の書き方をそろえる_PATCH1_Claude_Code投入_2026-12-09起草_ユウ.md`（3,253 バイト・sha256 の先頭 16 桁 `fe8770051e6ad1b4`＝`_QUEUE.md` と一致） |
| 計画 | 同フォルダの `projects-plan-2026-12-09_Y_下厚崎の運転開始の書き方をそろえる_一次照合済み_ユウ.json`（2,648 バイト・sha256 の先頭 16 桁 `21e0b8aeec3b680b`＝便と一致）。リポに `reports/projects-plan-2026-12-09-Y_ユウ.json` として写した |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 177 行（GO: ユウ 12/09 09:05・EDAさん 12/9 09:04「はい、Goしてください」） |
| 開始 | 2026-12-09 09:46 JST・HEAD `f493735` |
| 道具 | `scripts/build-projects-2026-12-09.ts`（GET だけ・`build-projects-2026-12-06.ts` の写しで計画と出力の名前だけ変えた）→ `scripts/apply-projects-2026-12-03.ts --plan=reports/projects-shimoatsuzaki-patch-2026-12-09.json`（`runApplier`・既定 dry run）。記録は `reports/projects-shimoatsuzaki-patch-{dry,apply,rerun}-2026-12-09.json`（POST の計画 `projects-shimoatsuzaki-posts-2026-12-09.json` は 0 件） |
| 停止条件 | rm 系 0・push --force 0・.env 表示 0（読み込みのみ）・microCMS は PATCH 1 と GET だけ（DELETE・PUT 0）・webhook は止めていない・ほかの GO 便と同時に走らせていない |

## (1) 照合

- **一次**（https://www.pacificoenergy.jp/news/detail/20261201/ ・末尾の `/` まで）を素の curl で取り直した（09:46・ブラウザのふりをする UA なし）: HTTP 200・**45,471 バイト・sha256 の先頭 16 桁 `e4575d5a3b82489a`＝計画と同じ**。`<title>`「パシフィコ・エナジー、4号となるフルマーチャント型蓄電所が稼働 | パシフィコ・エナジー株式会社」。見える本文に「**商業運転開始：2026年11月21日**」が 1 か所。
- **GET**（書く前・09:47）: `pacifico-nasushiobara-bess`（id `dve646mqr_ef`・updatedAt 2026-12-08T14:24:16Z）は 1 件。cod の old「2026年11月21日」が計画と一致（**old 1/1**）。keep（名前・状態・出力・容量・県・市区町村・事業者・EPC・市場参加・出典）が計画と一致（**keep 10/10**）。problems 0。
- **dry run**: PATCH 1（op 1・cod 11 → 10 字）・中止 0・失敗 0・生の文字列の不一致 0。
- **#127**: 書込の前に `/projects/pacifico-nasushiobara-bess`・`/projects`・`/market/monthly/2026-11` は本番で開いていない（書込の前に本番で取ったのは、178・179 行の比べる元の `/methodology` と `/anken` だけ）。

## (2) PATCH の旧 → 新（GET で読み戻したもの）

| | slug（id） | 欄 | 旧 | 新 |
|---|---|---|---|---|
| Y1 | `pacifico-nasushiobara-bess`（`dve646mqr_ef`） | cod | 「2026年11月21日」 | **「2026-11-21」** |

- 本実行 09:47 JST。applier の読み戻しで **送信した 1 field が一致・ほかの field の変化 0**（#106/#122）。→ dry run の再実行: **skip 1**（最終状態と一致）。
- 本文の「商業運転開始を「2026年11月21日」とする」（一次の逐語の引用）は変えていない（便のとおり）。

## (3) build と本番の確認

- `npm run build`（**`BUILD EXIT 0`**・〜09:51）: prebuild の verify は全部 ok（WARN 0）。`npx tsc --noEmit` **exit 0・誤り 0 件**（`npm run typecheck` は script の名前違いで走らず、`type-check`＝`tsc --noEmit` を直に流した）。
- ビルドの `/projects`: **316 掲載件数・3,512.9 合計出力 MW（293 件分）・11,861.6 合計容量 MWh（279 件分）・稼働中 168／建設中 52／計画中 89／その他 7**＝変わらない。下厚崎の行の運転開始が「2026-11-21」・「2026年11月21日」の形は 0。
- ビルドの `/market/monthly/2026-11`: 「運転開始が2026年11月の蓄電所（状態が稼働中のもの）は **8 件**です（出力が分かる 8 件の合計 **15.9 MW**）」・下厚崎の行が「2026-11-21」（表の 8 行がすべて `YYYY-MM-DD` になった）。
- ビルドに `/projects/pacifico-nasushiobara-bess` の HTML は無い（ローカルの fetch のキャッシュで事前生成されない既知の件・174 行と同じ）→ 本番で確かめた。
- commit `35a89c3`・push 09:53 → Vercel **success 10:03:57**（GitHub の commit の状態を 1 分ごとに見た・待つ間は本番を見に行っていない）。`/build-info.json` の builtAt **09:58:09**。PATCH の webhook で `f493735` のビルドも走った（その commit の状態の最終更新 09:55:25）。
- 照合（10:04:45〜10:05:05・1 本ずつ約 5 秒あけ・素の URL・1 回だけ）:

| ページ | HTTP・x-vercel-cache・age | 確かめたこと |
|---|---|---|
| `/build-info.json` | 200・PRERENDER・0 | builtAt 2026-12-09T09:58:09+09:00 |
| `/projects` | 200・**HIT・39** | **316・3,512.9 MW（293 件分）・11,861.6 MWh（279 件分）・稼働中 168／建設中 52／計画中 89／その他 7**。下厚崎の行が「2026-11-21」。**見える本文がローカルのビルドと同じ**（HIT の age 39＝本 deploy の公開の後に作られたもの） |
| `/projects/pacifico-nasushiobara-bess` | 200・PRERENDER・0 | 「**運転開始 2026-11-21**」・市場参加 容量市場／需給調整市場／JEPX。本文の「2026年11月21日」（一次の引用）は 1 か所のまま |
| `/market/monthly/2026-11` | 200・PRERENDER・0 | **8 件・15.9 MW**・下厚崎の行が「2026-11-21」・「2026年11月21日」の形 0。**見える本文がローカルのビルドと同じ** |

- **IndexNow**: `reports/projects-shimoatsuzaki-cod-2026-12-09.indexnow-urls.txt` の 2 URL（`/projects/pacifico-nasushiobara-bess`・`/market/monthly/2026-11`＝便のとおり）。dry run（2 件・本番の鍵のファイル 200 一致・鍵 `605d…`）→ `--apply`（10:05:24）→ **1〜2 件目 HTTP 200（受理）**。記録 `reports/projects-shimoatsuzaki-cod-2026-12-09.indexnow.json`（鍵は記録に無い）。

## (4) 申告・気づき

1. 申告: 一時物は scratchpad の `sk1209\`（一次の取得物・比べる元・本番の取得物・メモ）にある。消していない。
2. 申告: 最初に `npm run typecheck` を流して「Missing script」で止まった（正しい名前は `type-check`）。ビルドの後に `npx tsc --noEmit` を流し、誤り 0 件。
3. 気づき: 176 行の報告の「空 10」は microCMS の 450 件（301 元・除外で一覧に出ないものを含む）の数で、`/projects` に出る「その他」は 7 件（ユウが 178 行の便で確かめた数・176 行の報告にも併記）。差の 3 件は一覧に出ないレコード。本便で数は変わっていない。

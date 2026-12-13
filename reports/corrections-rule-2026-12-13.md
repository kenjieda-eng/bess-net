# 小さな直し便（2026-12-13）— 訂正履歴の検査の決まり 2 を直す（表示の状態は「表示の停止」「表示の再開」の最後の記録で見る・訂正は表示を変えない）

コードのみ・microCMS の書き込み 0。ユウの差分をそのまま当てた（`scripts/verify-corrections.ts` の 1 ファイル）。画面・データは変わらない。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\小さな直し便_訂正履歴の検査の決まり2_訂正は表示を変えない_コードのみ_Claude_Code投入_2026-12-13起草_ユウ.md`（sha256 の先頭 16 桁 `01364c51812fed38`＝`_QUEUE.md` と一致） |
| 差分 | 同フォルダの `小さな直し便_訂正履歴の検査_差分_2026-12-13_ユウ.patch`（4,540 バイト・sha256 の先頭 16 桁 `d900ded799c6cf0f`＝便と一致）。`git apply --check` ok → 当てた（1 ファイル・13 行足し・6 行消し） |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 191 行（GO: ユウ 12/13 17:3x・EDAさん 17:36「Goです」）。GO の行は 191・192 の 2 本で、本便が 1 本目。192 行は本便が DONE になってから |
| 開始 | 2026-12-13 17:51 JST・HEAD `685d99c`（190 行の報告）＝便の書く origin/main と同じ |
| 停止条件 | rm 系 0・push --force 0・.env 表示 0（読み込みのみ）・microCMS の書き込み 0・差分に無い変更 0・192 行と同時に走らせていない |

## (1) build と検査

- 当てる前（HEAD `685d99c`）の `verify:corrections`:
  ```
  [verify:corrections] 検査 18448 件・記録 626 件（訂正 500・表示の停止 125・表示の再開 1）
  [verify:corrections] WARN 1 件
    - 20261212-02: 訂正なのに projects/pr-219mwh-bess が除外の一覧に在る
  ```
- 当てた後の `npm run verify:corrections`（**ok・WARN 0**。検査の件数は見込みどおり **18,077**）:
  ```
  [verify:corrections] 検査 18077 件・記録 626 件（訂正 500・表示の停止 125・表示の再開 1）・訂正だけで対象が除外中 1 件（一覧では題名だけ: 20261212-02 projects/pr-219mwh-bess）
  [verify:corrections] ok   日付・種類・一次・社内の語・表示の状態・報告の実在
  ```
  `--strict` でも exit 0。
- `npm run build`（**`BUILD EXIT 0`**・17:52〜17:57 JST）: prebuild の `verify:corrections` は上と同じ 2 行（ok・WARN 0）。build のログ全体で「WARN」の行は 0（前の build まで出ていた 20261212-02 の 1 件が消えた）。
- `npx tsc --noEmit`（build の後）: **exit 0・誤り 0 件**（便の「誤りの組 67」は生成物の無い手元の木の数。生成物のそろったこの木では 0）。

## (2) 本番の /corrections

- commit `2c3809e`（コード＋本報告の (0)(1)）を 17:57 JST に push → Vercel の commit status **success 18:04:42 JST**（2026-12-13T09:04:42Z）。`/build-info.json` は `{"dateJst":"2026-12-13","builtAt":"2026-12-13T18:00:41+09:00"}`。
- 本番の `/corrections`（素の URL・18:04:57 JST）: HTTP 200・`x-vercel-cache: PRERENDER`・`age: 0`・2,088,200 バイト。「**626 件のうち 626 件を表示**」。
- 当てる前の本番（17:51 に素の URL で取った・`x-vercel-cache: HIT`・`age: 7047`）と、`<main>` の見える文が**まったく同じ**（240,600 字）・バイト数も同じ＝画面の変化なし。`20261212-02`（バンプージャパンから合計219MWhの系統用蓄電システムを受注）は前と同じく載っている。
- IndexNow は送っていない（便のとおり。ページは変わらない）。

## (3) 申告・気づき

1. build は、`.env.local` を読み込んだシェルから背景の `&` で起こし、ログの終わりを別の背景の待ちで見た（いつもの `run_in_background` の形と違うが、build はそのまま最後まで走り `BUILD EXIT 0`）。
2. 型の検査の数: 便の「誤りの組 67」に対し、こちらは 0 件（生成物のそろった木で数えた）。
3. 9/25 の除外の記録は、便のとおり足していない。`src/data/corrections.json` は触っていない。
4. 一時物はリポジトリの外（scratchpad の `cr1213`）に作り、消していない。リポジトリの中の既存の未追跡のファイルと、`src/data/substations/*.json`・`scripts/experimental/operators/alias-expansion-report.json` の変更は、触っていない・commit していない。

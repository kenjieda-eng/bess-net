# 照会中の一文を外す便 — EPRX の利用条件の注記から「照会中です」を外す（3 ページ・コードのみ）（CC・`_QUEUE.md` 207 行）

## (0) 読んだ便・開始

- 便: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\照会中の一文を外す便_EPRXの利用条件の注記から照会中ですを外す_3ページ_コードのみ_Claude_Code投入_2026-12-19起草_ユウ.md`（最終更新 2026-12-19 16:52・5,533 バイト・sha256 の先頭 16 桁 `18aae8a7a2271587`＝`_QUEUE.md` と一致）
- 差分: 同じフォルダの `照会中の一文を外す便_差分_2026-12-19_ユウ.patch`（最終更新 16:53・6,105 バイト・sha256 の先頭 16 桁 `0558c76aa624f7c5`＝一致）
- GO: `_QUEUE.md` 207 行（GO: ユウ 12/19 17:1x・EDAさん 16:50「任せます」）。206・207 の 2 本の 2 本目＝206 行（指標の読み方便）が DONE になってから着手した。
- 実行開始: **2026-12-19 17:32 JST**・main の HEAD **`aeb5643`**（206 行の報告の commit。206 行のコードは `6eac3c9`）。
- `git apply --check` ok（指標の読み方便の差分の後の木）→ 当てた（4 ファイル・10 行増・5 行減）。中身は便 §1 のとおり:
  - `/tracker/imbalance`・`/tools/balancing-revenue`・`/tools/balancing-benchmark` の出典の注記の 2 文目「同項は商用目的での利用に EPRX との事前契約を求めており、当サイトの利用が該当するかは EPRX に照会中です。」→「**同項は商用目的での利用に EPRX との事前契約を求めています。**」
  - 前 2 つのページはコードの注記（画面に出ない）に理由を 2 行。`src/lib/next-step.ts` は冒頭のコードの注記だけ（判定の中身は変わらない）。
- microCMS の書込 0。

## (1) build と検査

- `npm run build`（`.env.local` をシェルに読み込み・`NEXT_PUBLIC_GA_MEASUREMENT_ID=G-TEST000000`・17:32:36〜17:36:41）: **BUILD EXIT 0**。prebuild は全部 ok（`verify:next-step` ok「拾う 19・拾わない 8・判定 18 の試験がすべて通った」・`verify:eprx-shortage` ok）。
- `npm run type-check`（build の後）: exit 0・誤り 0 件。
- `npm run verify:next-step`: ok（同じ 1 行）。

## (2) ローカルの数・本番

### ローカル（`next start`・ビルド後の HTML から `<script>` と `<!-- -->` を除いて数えた）

| ページ | HTTP | 「照会中」 | 「同項は商用目的での利用に EPRX との事前契約を求めています。」 | 「事前契約を求めており」 | `id="shortage-monthly"` |
|---|---|---|---|---|---|
| `/tracker/imbalance` | 200 | 0 | 1 | 0 | 1（指標の読み方便の節が残っている） |
| `/tools/balancing-revenue` | 200 | 0 | 1 | 0 | — |
| `/tools/balancing-benchmark` | 200 | 0 | 1 | 0 | — |

便 §4 の期待（どれも 200・照会中 0・新しい文 1・旧い言い方 0・shortage-monthly 1）と全部一致。

### 本番

（下に追記）

## (3) 申告・気づき

- 停止条件の操作 0（rm 系・push --force・.env の表示 0。`.env.local` は読み込みだけ）。microCMS には触れていない（build の取得だけ）。
- 差分に無い変更はしていない。更新履歴・訂正履歴は足していない（便の起草メモのとおり）。

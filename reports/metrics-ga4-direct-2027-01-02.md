# 計測の取得便その 5 — GA4 の Direct（参照元なし）の訪問の中身を 1 回取った（読むだけ・2027-01-02・CC）

依頼: `計測の取得便その5_GA4のDirectの訪問の中身を1回取る_読むだけ_Claude_Code投入_2027-01-02起草_ユウ.md`（sha256 先頭 16 桁 `d1813f2760e6ade6`）。
`_QUEUE.md` の GO は 1/2 18:23（EDAさん「GOしてください」）。

## 結論
- 12 の分け方が全部取れた（終了コード 0・`summary.json` の errors 0）。取れなかった分け方は無い。
- 出力はリポの外 `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\02_計画・運営\計測_自動取得\_調べ\ga4-direct_2026-11-16_2026-12-27\` にある。CSV 12・JSON 12・`summary.json` 1 の計 25 ファイル。
- 書き込みは 0（microCMS・本番・GA4 の設定のどれにも書いていない）。GA4 の管理画面は開いていない。鍵・メールアドレス・API キーは、画面・ログ・報告・commit のどれにも出していない。
- **数字（セッション数など）はこの報告に書いていない**。読むのはユウ。

## 1. 開始
- 開始: 2027-01-02 18:25（JST）
- HEAD: `80fb4a9`（origin/main と同じ）
- 差分 `計測の取得便その5_差分_2027-01-02_ユウ.patch` の sha256 先頭 16 桁: `b632ac914edc0b3b`（依頼どおり）
- `git apply --check`: 通った。当てた結果 `scripts/metrics/fetch-ga4-direct-breakdown.ts`（156 行）が新しく入った。blob は `9e1db6f`（差分の index 行と同じ）。
- 差分はそのまま当てた。スクリプトには手を入れていない。

## 2. type-check
- `npm run type-check`（`tsc --noEmit`）: 終了コード 0。
- 新しいスクリプトが対象に入っていることを `tsc --noEmit --listFilesOnly` で確かめた（tsconfig の include が `**/*.ts`）。

## 3. 実行
- `.env.local` は `set -a && . ./.env.local && set +a` でこの実行の環境変数に読み込んだだけで、値は表示していない。
  - `GSC_GA4_SA_KEY_FILE` と `GA4_PROPERTY_ID` は値があり、鍵のファイルもそのパスにあった。
  - `METRICS_OUT_DIR` は値が無いので、スクリプトの既定の出力先（上のフォルダ）になった。
- 実行: `npx tsx scripts/metrics/fetch-ga4-direct-breakdown.ts --from 2026-11-16 --to 2026-12-27`
  - 実行日が 1/2 で 1/6 より前なので、`--to` は 2026-12-27 の 6 週（ISO 週 202647〜202652）にした。
- 18:26:15 に始めて 18:26:31 に終わった。終了コードは 0。
- API の呼び出しは `runReport` の 12 回で、どの分け方も 1 回で全行が取れた（ページ送りなし）。

## 4. 分け方ごとの結果
行数は「週 × 分け方」の行の数。どれも 6 週ぶんの行がある。

| 分け方（ファイル名） | ディメンション（週のほか） | 取れた | 行数 | 行のうち「(not set)」 |
|---|---|---|---|---|
| all-channels（フィルタなし） | sessionDefaultChannelGroup | 取れた | 32 | 0 |
| direct-country | country | 取れた | 173 | 6 |
| direct-city | country・city | 取れた | 876 | 76 |
| direct-device | deviceCategory | 取れた | 18 | 0 |
| direct-os | operatingSystem | 取れた | 36 | 6 |
| direct-browser | browser | 取れた | 48 | 6 |
| direct-screen | screenResolution | 取れた | 434 | 0 |
| direct-landing | landingPagePlusQueryString | 取れた | 23,742 | 6 |
| direct-hour | hour | 取れた | 144 | 0 |
| direct-hostname | hostName | 取れた | 13 | 0 |
| direct-new-returning | newVsReturning | 取れた | 18 | 6 |
| direct-language | language | 取れた | 28 | 0 |

- どの分け方にも「(other)」の行は無い。GA4 が行を 1 つにまとめた形跡は無い。
- CSV の行数と JSON の行数は、12 組とも一致した。
- 「(not set)」の行は、その値が GA4 で空のもの。数の大きさは見ていない（読むのはユウ）。

## 5. 申告
- 書き込み: 0（microCMS・本番・GA4 の設定）。`src/` は触っていない。build は要らない便なので回していない。
- 鍵・メールアドレス: 表示していない。`summary.json` と実行のログには、出力先のパスと行数だけが入っている。
- 一時物: 実行のログと確かめ用の小さなスクリプトは、リポの外の scratchpad（`ga0102/`）に置いた。消していない。
- commit に入れたのは、スクリプト 1 本とこの報告だけ。出力の CSV・JSON はリポに入れていない。

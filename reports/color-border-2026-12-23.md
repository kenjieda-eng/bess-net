# 枠線の便 — 枠線の色（--color-border）を決めて、出ていなかった枠線を出す／北陸の訂正履歴の根拠の名前の二重を直す（2026-12-23・CC）

## (0) 開始
- 絶対パス: `C:\Users\kenji\Documents\GitHub\bess-net`
- 開始: 2026-12-23 16:37:45 JST
- HEAD: `38d9f18`（origin/main も `38d9f18`＝更新履歴の便の報告の後）
- `_QUEUE.md`: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md`（GO は本便の 1 行だけ・READY 0）
- 便: `枠線の便_枠線の色を決めて出ていない枠線を出す_北陸の訂正履歴の名前の二重を直す_コードのみ_Claude_Code投入_2026-12-23起草_ユウ.md` sha256 先頭 16 桁 `6a8e38e48dfc5241`（一致）
- 差分: `枠線の便_差分_2026-12-23_ユウ.patch` sha256 先頭 16 桁 `1c91f497e523fe62`（一致）。見本 3 枚も同じフォルダにある。
- `git apply --check`: ok → 当てた。変えたのは `src/app/globals.css`（+2 行）・`src/data/corrections.json`（3 行）だけ。差分に無い変更はしていない。
- 当てた後: `corrections.json` の「予想潮流等の情報公開 北陸電力送配電」0・`"name": "予想潮流等の情報公開"` 3・JSON として読める（628 件）。
- `src` の中の `var(--color-border)`（代わりの値なし）は 337 か所・95 ファイル、代わりの値つきは 38 か所（便の 336・94 より 1 多いのは、足した注記の行自体に `var(--color-border)` の字があるため）。
- 資料名の台帳（`src/data/source-documents.json`）には「予想潮流等の情報公開」の名前はどちらの形も無い。`verify:source-names` は `corrections.json` を見ない（＝名前の変更で WARN は出ない）。

## (1) build・型
- 1 回目の `npm run build`（16:38:06 → 16:45:13）は **BUILD EXIT 1**。prebuild の検査は全部 ok（`verify:corrections` ok・記録 628 件）だったが、静的ページの書き出しで Windows のファイルの誤り `Error: UNKNOWN: unknown error, mkdir '…\.next\server\app\projects'`（errno -4094）と `.next\cache\fetch-cache` への書き込みの誤りが出て、`/projects/marubeni-2400mwh`・`/projects/pr-100mwh-bess` の 2 ページが書き出せなかった（本便の差分〔CSS 1 行・JSON の名前 3 件〕とは関係のない、ファイルの書き込みの誤り）。
  - そのとき、別のプロジェクト（`C:\dev\ANAsyumiCursorNext`）の `next build` が 16:42:31 から同じ PC で走っていた（Git Bash の `npx next build` から。CC が始めたものではないので止めていない）。CC のローカルのサーバーは動いていなかった。ディスクの取り合いによる一時的な誤りと見て、そのまま 1 回だけ build をやり直した。1 回目のログは scratchpad の `cb1223/build-1-failed.log`。
- 2 回目の `npm run build`（16:46:09 → 16:51:11）: **BUILD EXIT 0**。prebuild の検査は全部 ok（`verify:corrections` ok）。WARN 0 行・ファイルの誤り 0。
- `npm run type-check`（build の後）: exit 0・誤り 0（前の便の後も 0＝誤りの組は同じ）。

## (2) ローカルと本番の確かめ
- ローカル（`next start`・ビルド後の HTML・<script> と `<!-- -->` を除いて数えた）:
  - `.next/static/css/` の CSS に `--color-border:#e5e7eb` が 1 回（`d89a2b8f6f86a3c7.css`）。
  - `/corrections` 200: 「予想潮流等の情報公開 北陸電力送配電」**0**・「北陸電力送配電株式会社「」に続けて「予想潮流等の情報公開」のリンク（`https://www.rikuden.co.jp/nw_notification/U_154seiyaku.html`）が **3 か所**。
  - `/grid/hokuriku` 200（記事の末に「訂正履歴」がある）: 旧い名前 0・同じ表記が 2 か所（この 3 件のうち、このページの訂正の 2 件）。
  - `/tools/irr-simulator` 200: 内蔵ブラウザで入力欄の計算後の枠線を読んだ: `:root` の `--color-border` は `#e5e7eb`・定格容量（capacity_mwh）・定格出力・往復効率・設備耐用年数・年間サイクル数・放電深度の 6 つとも `1px solid rgb(229, 231, 235)`。画面でも薄い灰色の枠が出ている（1 枚: `reports/color-border-2026-12-23-irr-inputs.jpg`）。
  - ローカルのサーバーは確かめの後に止めた。

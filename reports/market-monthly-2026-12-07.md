# 月報便（2026-12-07）— 蓄電所マーケット月報（/market/monthly）を作る（市場の月次レポートの第 1 弾）

コードのみ（16 ファイル）。microCMS の書き込み 0・訂正履歴 0。差分のとおり（差分に無い変更 0）。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\月報便_蓄電所マーケット月報のページを作る_市場の月次レポート第1弾_コードのみ_Claude_Code投入_2026-12-07起草_ユウ.md`（20,228 バイト・sha256 の先頭 16 桁 `d622ed2055961c6f`＝`_QUEUE.md` と一致） |
| 差分 | 同フォルダの `月報便_蓄電所マーケット月報_差分_2026-12-07_ユウ.patch`（97,229 バイト・sha256 の先頭 16 桁 **`5c2ab1c52a7c7891`**＝便と一致） |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 171 行（GO: ユウ 12/07 16:20・EDAさん 12/7 16:15「OKです」） |
| 依存 | 169 行（`2b2c3d4`・報告 `e573f26`）・170 行（`66ac28d`・報告 `4834551`）とも DONE |
| 開始 | 2026-12-07 16:18:52 JST・HEAD `4834551`（＝origin/main＝便が `git apply --check` を確かめた土台） |
| 当て方 | `git apply --check` が通ったので `git apply`（`--3way`・手での入れ直しは無し）。16 ファイル（新 8: `src/lib/market-monthly.ts`・`src/lib/market-monthly-data.ts`・`scripts/precompute-market-monthly.ts`・`scripts/verify-market-monthly.ts`・`src/components/MarketMonthly.tsx`・`src/app/market/monthly/page.tsx`・`src/app/market/monthly/[month]/page.tsx`・`src/data/market-monthly-notes.json`／変更 8: `package.json`・`scripts/verify-generated-present.ts`・`src/app/globals.css`・`src/app/sitemap.ts`・`src/lib/site-config.ts`・`src/data/site-history.ts`・`src/components/MarketWeekly.tsx`・`src/app/market/jepx/page.tsx`）。+1,594／−1 |
| N7 の日付 | 差分の `2026-12-07` のまま（本番に出た日＝今日。直していない） |
| コミット | `2039872`（コード・16 ファイルを名前で add） |
| 停止条件 | rm 系 0・push --force 0・.env の表示 0（ビルドのための読み込みだけ）・microCMS の書き込み 0。**新しい 2 本の URL は、デプロイの success より前に本番で開いていない** |

## (1) 検査と build

- 当てた直後: `npm run build:market-monthly` → `[market-monthly] 号 1 本（最新 2026-11）・月の読みもの 1 本・集計した日 2026-12-07・平均の系列は 2026-12-08 の受渡分まで → src\lib\generated\market-monthly.json（15,382 bytes）`（ユウの手元と同じ大きさ）。`verify:market-monthly` ok。
- `npm run build`（`.env.local` を読み込んで・〜16:23）**`BUILD EXIT 0`**・★WARN 0。prebuild の該当の行:
  - `[market-monthly] 号 1 本（最新 2026-11）・月の読みもの 1 本・集計した日 2026-12-07 …（15,382 bytes）`
  - `[verify:generated] ok   market-monthly.json ← build:market-monthly OK 15,382 bytes`・`PASS 17/17 本（すべてこのビルドで生成）`
  - `[verify:site-history] 検査 969 件・項目 64 件（最新 2026-12-07・0 日前）・ルート 118 本` → ok
  - `[verify:market-monthly] 号 1 本（最新 2026-11）・集計した日 2026-12-07・数え直した値 96 個・月の読みもの 1 本` → `ok   月の計算・号の一覧（そろった月だけ・新しい順・月が終わった次の日から）・生成物は作り直しと同じ・表の値は素朴な数え直しと同じ・定型の文の数は表にある・月の読みものの決まり・ブラウザの部品は読まない`
  - ほかの verify も全部 ok（`verify:market-weekly`・`verify:jepx-dashboard`・`verify:eic-license`・`verify:source-names` など）。
- `npx tsc --noEmit`（build の後）**EXIT 0**。
- ルート: `○ /market/monthly`・`● /market/monthly/[month]`（`/market/monthly/2026-11` だけ）。

## (2) 2 本のページ（push の前・ローカルのビルドの HTML と `next start`）

便 §5 の見本を書き写したスクリプトで、ビルドの HTML（script の外）を照らした。**116 項目すべて同じ（NG 0）**。

- **入口** `/market/monthly`: 200・title「蓄電所マーケット月報｜JEPX スポット価格の月ごとのまとめ | 蓄電所ネット」・description は §5 と 1 字も違わない・h1「蓄電所マーケット月報」・canonical `https://bess-net.jp/market/monthly`・`index, follow`。
- **号** `/market/monthly/2026-11`: 200・title「蓄電所マーケット月報 2026年11月号｜JEPX の月平均とエリア別の値差 | 蓄電所ネット」・description は §5 と同じ・h1「蓄電所マーケット月報 2026年11月号」・canonical `https://bess-net.jp/market/monthly/2026-11`・`index, follow`。
- `/market/monthly/2026-10`・`/market/monthly/2026-12`: **404**（`next start`）。
- **数字**（入口・号の両方）: 要点の 5 文が §5 と逐語で同じ。表 4 つ＝エリア別の月平均 10 行 × 4 値・1 日の中の値差 10 行 × 5 値・日ごとの値の帯 4 行 × 3 値・推移 12 行 × 3 値が全部同じ。最も高かった日 11/24（37.50）・最も低かった日 11/1（17.20）。
- **月の読みもの**: 見出し「需給調整市場（11 月に公表された資料から）」・段落 3 本（§5 と逐語で同じ）・出典「資料2 需給調整市場前日取引化後の市場外調整力の状況等について（その２）（電力広域的運営推進機関（OCCTO）第64回 需給調整市場検討小委員会・2026年11月5日）」・リンク `https://www.occto.or.jp/iinkai/jukyuchousei/64.html`・書いた日「2026年12月7日」。
  - 会議のページを 12/7 16:2x に curl で 1 回取った: 200・`<title>`「第64回需給調整市場検討小委員会（第81回　調整力の細分化及び広域調達の技術的検討に関する作業会と合同開催）｜電力広域的運営推進機関」・「資料2 需給調整市場前日取引化後の市場外調整力の状況等について（その２） (2456KB)」が載っている・日付「2026年11月5日」。
- 出所の 2 行（JEPX の license_notice の逐語）・「EIC Data」・「集計した日」あり。外部リンクは、JEPX は `https://www.jepx.jp/` だけ・OCCTO は会議のページ 1 本・**EPRX は 0**（ほかはフッターの EIC Data 等の共通リンク）。
- **スマホ幅（375）**: 2 本とも `scrollWidth` 375＝幅。表 4 つは枠の中で横に送る（327／398・564・354・431）。コンソールの誤り 0。
- `/milestones` に N7「蓄電所マーケット月報を公開」（200）。

## (3) `/market/weekly`・号・`/market/jepx`（前のビルド＝本番 `66ac28d` と同じ木の出力と比べた）

| ページ | title | description | h1 | 表 | 見える本文の違い |
|---|---|---|---|---|---|
| `/market/weekly` | 同じ | 同じ | 同じ | 同じ（41 行） | 「関連するページ」の先頭に「蓄電所マーケット月報（月ごとのまとめ）」・フッターに「蓄電所マーケット月報」 |
| `/market/weekly/2026-11-30` | 同じ | 同じ | 同じ | 同じ（41 行） | 同上 |
| `/market/jepx` | 同じ | 同じ | 同じ | 同じ（上の表 11 行） | 説明の下「…は JEPX 週次マーケットメモ 、月ごとのまとめは 蓄電所マーケット月報 へ。」・関連に「蓄電所マーケット月報（月ごとのまとめ）」・フッター |

- 違いは足した行だけ（ほかの文字の違い 0）。

## (4) サイトマップ・本番の確認・IndexNow

- サイトマップ（ローカル）: 12,636 → 12,638 本。増えたのは `https://bess-net.jp/market/monthly`（lastmod 2026-12-07T00:00:00.000Z・priority 0.8）と `https://bess-net.jp/market/monthly/2026-11`（同 2026-12-07・0.6）だけ。

- push 16:27:01 → GitHub の commit status（Vercel）**success 16:34:17**（pending 16:27:02）。待つ間は本番を見に行かず、commit status だけを 1 分ごとに見た。`/build-info.json` の builtAt `2026-12-07T16:29:59+09:00`。
- 本番を素の URL で（クエリ無し・キャッシュ回避ヘッダ無し）、**success の後に** 5 秒あけて 1 本ずつ。**1 回目から全部 200**（168 行のような公開の前の 404 のキャッシュは無かった＝新しい 2 本を公開の前に開いていない）:

| 時刻 | URL | HTTP | x-vercel-cache | age | 中身 |
|---|---|---|---|---|---|
| 16:35:27 | `/market/monthly` | 200 | PRERENDER | 0 | §5 の照らし 116 項目のうち入口の分が全部同じ。バイト数もローカルと同じ（97,219） |
| 16:35:34 | `/market/monthly/2026-11` | 200 | PRERENDER | 0 | 号の分が全部同じ（照らしは 2 本で **116/116・NG 0**）。97,564 バイト＝ローカル |
| 16:35:39 | `/market/weekly` | 200 | PRERENDER | 0 | ローカルと見える本文が全部同じ（94,337 バイト）・関連に月報 |
| 16:35:45 | `/market/jepx` | 200 | PRERENDER | 0 | ローカルと見える本文が全部同じ（2,949,895 バイト）・説明の下と関連に月報 |
| 16:35:51 | `/sitemap.xml` | 200 | PRERENDER | 0 | URL の集合がローカルと同じ（12,638 本）。月報の 2 本は lastmod 2026-12-07 |

- **IndexNow**: `/market/monthly`・`/market/monthly/2026-11`・`/market/weekly`・`/market/jepx` の 4 本を `--urls` で 1 回（16:36:20・**HTTP 200 受理**・鍵は先頭 4 文字 `605d`・本番の鍵のファイル 200 で一致）。200 を確かめてから送った。ログ `reports/market-monthly-2026-12-07.indexnow.json`。

## (5) 申告・気づき

1. **便が「まだ照らせていない所」としている推移の表の 2026 年 1〜9 月のシステムプライスの月平均は、本便でも JEPX の一次と照らしていない**（便の範囲外。値は §5 の見本と同じ＝カタログの値。同じ系列の月平均は 169 行の `/market/jepx` の「月ごとの平均」にも出ている）。
2. 更新履歴 N7 の `ref` は差分のまま「月報の便（reports/market-monthly-2026-12-XX.md）」（N6 も同じ形で `XX` が残っている）。`ref` は内部用で画面に出ない（`src/data/site-history.ts` の注記）。差分に無い変更はしない決まりなので直していない。
3. 照らしのスクリプトの 1 回目は、値差と推移の表の 44 項目を NG と出した。表に棒の列（中身の無いセル）があるのを、スクリプトが数に入れていたため（数字の違いではない）。空のセルを外して照らし直して NG 0。
4. 一時物は scratchpad（`…\scratchpad\mm1207\`）にだけ作った（前後の HTML とサイトマップ・照らしのスクリプト・OCCTO のページの HTML・ビルドのログ）。消していない。
5. `next start` で 2 本を開いたので、localhost からの GA4 の page_view が数本送られた。

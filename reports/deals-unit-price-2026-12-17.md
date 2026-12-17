# 公表事例の金額の列の便 — /tracker/deals に 1kW・1kWh あたりの換算を足した（コードのみ）の報告（2026-12-17・CC）

_QUEUE.md の 201 行（GO: ユウ 12/17 19:3x・EDAさん 19:38「GOです」・1 本目）。

## (0) 開始

- 作業の木: `C:\Users\kenji\Documents\GitHub\bess-net`（branch main）
- 開始: 2026-12-17 19:53 JST・HEAD＝origin/main `0f9aa98`（便の起草時と同じ）
- `_QUEUE.md`: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md`（19:39 更新・GO はこの 1 行だけ）
- sha256（先頭 16 桁・_QUEUE.md の記載と一致）:
  - 便: `公表事例の金額の列の便_tracker_deals_に1kWと1kWhあたりの換算_取得2件_ご相談の入口へ1行_コードのみ_Claude_Code投入_2026-12-17起草_ユウ.md` → `79198a89c3c5c25e`
  - 差分: `公表事例の金額の列の便_差分_2026-12-17_ユウ.patch` → `23ae09085b0b949f`
- `git apply --check`: 6 ファイルとも当たる → `git apply`（19:53）。変わったファイル: 新 `src/data/deal-unit-prices.ts`・新 `src/lib/deal-unit-price.ts`・`src/components/DealsList.tsx`・`src/app/tracker/deals/page.tsx`・`scripts/verify-deals.ts`・`src/data/site-history.ts`。差分に無い変更はしていない。

## (1) build と検査

- `npm run build`（19:53〜19:59 JST・**BUILD EXIT 0**）: `.env.local` を読み込んだ後に GA の ID をダミー（`G-TEST000000`）にして build した（便 §3）。prebuild の verify は全部 ok・ログ全体で「WARN」の行は 0。
  - `verify:deals` ok（`76 件（acquisition 12・transfer 12・investment 28・fund 14・site-rights 12）・価格あり 16`・「形・逐語・出典・エリア・語・裁定で外した行と保留の行・換算 2 行」）。note は 14 行で、どれも前からあるもの（研究便の行番号なし 12・記事が表示中でない 2）。検査 15 の「換算できそうなのに元の値が無い取得」の note は 0。
  - `verify:site-history` ok（`検査 1050 件・項目 70 件（最新 2026-12-17・0 日前）・ルート 125 本`）・`verify:next-step` ok。
- `npm run type-check`（`tsc --noEmit`・build の後）: **exit 0・誤り 0**（前の便と同じ・増えた誤り 0）。
- `npm run verify:deals -- --strict --html .next/server/app/tracker/deals.html`: **ok**（「…換算 2 行・ビルド出力」・HTML 746,722 バイト）。
- `verify:contact-links`: ok（src・built HTML 5,696 ページ・リンク 6,334 本が全部 UTM つき）。`verify:no-301-links:static`: All checks passed。`verify:linkify`: clean。

## (2) ローカルの数（`next start`・ダミーの ID の build・`<script>` を除き `<!-- -->` を剥がした初期 DOM）

| 見たもの | 便 §4-3 の数 | ローカル |
|---|---|---|
| `/tracker/deals` | 200 | **200** |
| `data-unit-price-table` | 1 | **1** |
| `data-unit-price=""` | 2 | **2** |
| 「1kW あたり 約35万円・1kWh あたり 約8.8万円（当サイトの計算: 約7億円÷約2MW・約8MWh）」 | 1 | **1** |
| 「1kW あたり 約34万円（当サイトの計算: 約6.84億円÷約２ＭＷ）」 | 1 | **1** |
| 「そのうち 1kW・1kWh あたりに換算した取得は 2 件」 | 1 | **1** |
| 「kW・kWh あたりには換算しません」 | 0 | **0** |
| `href="#next-step"`・`id="next-step"` | 1・1 | **1・1** |
| `deal-card anchor-below-header` | 76 | **76** |
| meta description の「1kW・1kWh あたりにも換算しています」 | あり | **あり** |
| （参考）まとめから行へのリンク・「相場を示すものではありません」 | 2・1（便 §2） | **2・1** |
| `/milestones` の最初の項目 | N13 | **N13**「売買・出資の公表事例に 1kW・1kWh あたりの換算を追加」（次が N12） |

- 幅 375（内蔵ブラウザの mobile）: `scrollWidth` 375＝`clientWidth` 375・はみ出す要素 0。まとめの部分を目で 1 回見た。
- 幅 1024 で、まとめの 1 行目のリンク（`#deal-D-20260730-01`・荘川）を押した: 行の上端 224px・固定ヘッダーの下端 197px＝**隠れない**。続けてまとめの「運営元からのご案内」（`#next-step`）を押した: ご案内の上端 224px＝隠れない（目で 1 回）。
- コンソールのエラー 0。

### 本番（commit `27d7523`・push 20:00 → Vercel **success 20:07:46 JST**・`/build-info.json` の builtAt 2026-12-17T20:03:41+09:00）

素の URL（クエリ無し・キャッシュ回避のヘッダ無し）で 1 回ずつ・20:08:1x〜20:08:24 JST・数え方はローカルと同じ。

| ページ | HTTP・x-vercel-cache・age | 結果 |
|---|---|---|
| `/tracker/deals` | 200・PRERENDER・0 | `data-unit-price-table` 1・`data-unit-price=""` 2・荘川の文 1・みやまの文 1・「そのうち 1kW・1kWh あたりに換算した取得は 2 件」1・「kW・kWh あたりには換算しません」0・`href="#next-step"` 1・`id="next-step"` 1・`deal-card anchor-below-header` 76・meta description の 1 文あり。**ローカルと同じ**（746,722 バイトも同じ。バイト列は GA の ID などで違う） |
| `/milestones` | 200・PRERENDER・0 | 最初の項目 **N13**「売買・出資の公表事例に 1kW・1kWh あたりの換算を追加」・次が N12 |

- N13 の日付 2026-12-17 は本番に出た日（JST）と同じ＝直していない（便 §3）。
- デプロイを待つ間は本番を見に行っていない（GitHub の commit status を見て待った）。

### IndexNow

- `npx tsx scripts/indexnow-submit.ts --urls reports/deals-unit-price-2026-12-17.indexnow-urls.txt`（dry run）→ 同じファイルで `--apply` を 1 回（20:08:3x JST）。2 URL（`/tracker/deals`・`/milestones`）・**HTTP 200（受理）**・鍵は `605d…`（本番の鍵のファイル HTTP 200・中身一致）。記録 `reports/deals-unit-price-2026-12-17.indexnow.json`。

## (3) 申告・気づき

1. 停止条件: rm 系・`git push --force`・`.env` の表示・microCMS の書込（DELETE／PUT を含む）は、どれも 0。`.env.local` は値を表示しないシェル読込だけ。
2. 差分に無い変更は 0（この報告と IndexNow の記録 2 本は除く）。文は足していない・言い換えていない。
3. 一時物（消していない）: `C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\du1217\`（`deals.patch`〔便の差分の写し〕・`_QUEUE.before.md`・`build.log`・`build_start.txt`・`local\`・`prod\`〔取った HTML と応答ヘッダ〕・`tools\count.py`）。
4. 手元の `.next` は今ダミーの GA の ID（`G-TEST000000`）の build のまま（本番は Vercel の build で、本物の ID）。
5. 作業前からある未コミットの差分と、前の build が作った追跡外の生成物（`src/data/substations/*.json`〔追跡外の府県 6 本を含む〕・`scripts/experimental/operators/alias-expansion-report.json`）は commit に入れていない。

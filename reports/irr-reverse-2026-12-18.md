# IRR の逆算便 — IRRシミュレーターに「目標の利回りから逆算（払える価格の上限）」を足した（コードのみ）の報告（2026-12-18・CC）

_QUEUE.md の 202 行（GO: ユウ 12/18 11:2x・EDAさん 12/18 11:26「OKです」・1 本目）。

## (0) 開始

- 作業の木: `C:\Users\kenji\Documents\GitHub\bess-net`（branch main）
- 開始: 2026-12-18 11:28 JST・HEAD＝origin/main `b0df046`（便の起草時と同じ）
- `_QUEUE.md`: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md`（11:26 更新・GO はこの 1 行だけ）
- sha256（先頭 16 桁・_QUEUE.md の記載と一致）:
  - 便: `IRRの逆算便_IRRシミュレーターに目標の利回りから払える価格の上限_3シナリオ_ご相談の入口へ1行_コードのみ_Claude_Code投入_2026-12-17起草_ユウ.md` → `c4b20ed15bbf2063`
  - 差分: `IRRの逆算便_差分_2026-12-17_ユウ.patch` → `44cda843186db3c6`
- `git apply --check`: 10 ファイルとも当たる → `git apply`（11:28）。変わったファイル: 新 `src/lib/irr-reverse.ts`・`src/lib/irr-calculator.ts`・`src/lib/irr-defaults.ts`・`src/components/IRRSimulator.tsx`・`src/app/tools/irr-simulator/page.tsx`・`src/app/tools/page.tsx`・`src/app/start/buy/page.tsx`・`src/app/info/operating-bess-introduction/page.tsx`・`scripts/test-irr-calculator.ts`・`src/data/site-history.ts`。
- **N14 の日付を直した**（便 §3）: 差分の N14 は `date: "2026-12-17"`。本番に出るのは 12/18（JST）なので、`src/data/site-history.ts` の N14 の `date` だけを `"2026-12-18"` にした（N13 は 12/17 のまま）。ほかに差分に無い変更はしていない。

## (1) build と検査

- `npm run build`（11:29〜11:34 JST・**BUILD EXIT 0**）: `.env.local` を読み込んだ後に GA の ID をダミー（`G-TEST000000`）にして build した（便 §3）。prebuild の verify は全部 ok・ログ全体で「WARN」の行は 0。
  - `verify:site-history` ok（`検査 1063 件・項目 71 件（最新 2026-12-18・0 日前）・ルート 125 本`）・`verify:next-step` ok・`verify:lender-view` ok（253 件）・`verify:residual-value` ok・`verify:deals` ok（換算 2 行）。
- `npm run type-check`（`tsc --noEmit`・build の後）: **exit 0・誤り 0**（前の便と同じ・増えた誤り 0）。
- `npx tsx scripts/test-irr-calculator.ts`: **47/47 PASS**（新しい Group 7 の 14 件を含む）。
- `verify:contact-links`: ok（src・built HTML 5,696 ページ・リンク 6,334 本が全部 UTM つき）。`verify:no-301-links:static`: All checks passed。`verify:linkify`: clean。

## (2) ローカルの数（`next start`・ダミーの ID の build・`<script>` を除き `<!-- -->` を剥がした初期 DOM）

| 見たもの | 便 §4-3 の数 | ローカル |
|---|---|---|
| `/tools/irr-simulator` | 200 | **200** |
| `id="reverse"` | 1 | **1** |
| `data-irr-reverse-card=` | 3 | **3** |
| 「目標 5% に届く価格の上限」 | 3 | **3** |
| `id="next-step"`・`href="#next-step"` | 1・1 | **1・1** |
| 節の中の `href="/tracker/deals"` | 1 | **1** |
| meta description の「目標の利回りから払える価格の上限も逆算できます」 | あり | **あり** |
| 標準のカードの上限 ＝ 標準の NPV@5% ＋ 初期投資 | 差 0.1 まで（今日なら 26.3 億円） | **26.3 億円 ＝ +8.9 億 ＋ 17.4 億（差 0.0）**。楽観 41.8＝+28.6＋13.2・悲観 7.9＝−24.1＋32.0 も差 0.0。1kW あたり 33万・21万・6.3万円／1kWh あたり 8.4万・5.3万・1.6万円（便 §1 の既定の表示と同じ） |
| `/start/buy`・`/info/operating-bess-introduction` の `href="/tools/irr-simulator#reverse"` | 1・1 | **1・1** |
| `/tools` の「目標の利回りから払える価格の上限の逆算」 | 1 | **1** |
| `/milestones` の最初の項目 | N14（次が N13） | **N14**「IRRシミュレーターに、目標の利回りから払える価格の上限を出す欄を追加」・次が N13 |

目で 1 回ずつ（内蔵ブラウザ）:
- 幅 375: `scrollWidth` 375＝`clientWidth` 375・はみ出す要素 0（逆算の節を見た）。
- 目標の欄に 8 を入れた: カードが **34.6／21.8／6.5 億円** に変わり、URL が **`/tools/irr-simulator?ti=8`**。
- CSV（「📥 CSV エクスポート」を押した。ファイルは保存させず、ページの中で作られた中身だけを読んだ）: 「**目標の利回りから逆算（払える価格の上限）**」の節があり、目標 8・価格の上限 34.60／21.79／6.55 億円・1kW あたり 27.7／17.4／5.2 万円・1kWh あたり 6.9／4.4／1.3 万円（便 §2 のユウの値と同じ）。
- `/tools/irr-simulator?ti=10#reverse` で開いた（幅 1024）: 欄が **10**・楽観 30.8 億円・節の上端 224px・固定ヘッダーの下端 197px＝**隠れない**。
- （便 §2 のユウの確かめの再現）欄を 5 に戻すと URL が `/tools/irr-simulator#reverse`（`ti` が消え `#reverse` は残る）・標準 26.3 億円に戻る。
- コンソールのエラー 0。

### 本番（commit `68eeb8d`・push 11:36 → Vercel **success 11:43:42 JST**・`/build-info.json` の builtAt 2026-12-18T11:39:41+09:00）

素の URL（クエリ無し・キャッシュ回避のヘッダ無し）で 1 回ずつ・11:44:0x〜11:44:24 JST・数え方はローカルと同じ。

| ページ | HTTP・x-vercel-cache・age | 結果 |
|---|---|---|
| `/tools/irr-simulator` | 200・PRERENDER・0 | `id="reverse"` 1・カード 3・「目標 5% に届く価格の上限」3・`id="next-step"` 1・`href="#next-step"` 1・節の中の `/tracker/deals` 1・meta の 1 文あり・標準 26.3 億円＝+8.9＋17.4（楽観 41.8・悲観 7.9 も差 0.0）。**ローカルと同じ**（122,121 バイトも同じ） |
| `/start/buy`・`/info/operating-bess-introduction` | 200・PRERENDER・0 | `href="/tools/irr-simulator#reverse"` **1・1** |
| `/tools` | 200・PRERENDER・0 | 「目標の利回りから払える価格の上限の逆算」**1** |
| `/milestones` | 200・**HIT・age 32** | 最初の項目 **N14**・次が N13（中身は新しい build のもの＝age 32 秒は deploy の後に誰かが開いたため） |

- N14 の日付 2026-12-18 は本番に出た日（JST）と同じ（(0) で直したとおり）。
- デプロイを待つ間は本番を見に行っていない（GitHub の commit status を見て待った）。

### IndexNow

- `npx tsx scripts/indexnow-submit.ts --urls reports/irr-reverse-2026-12-18.indexnow-urls.txt`（dry run）→ 同じファイルで `--apply` を 1 回（11:44:3x JST）。5 URL（`/tools/irr-simulator`・`/tools`・`/start/buy`・`/info/operating-bess-introduction`・`/milestones`）・**HTTP 200（受理）**・鍵は `605d…`（本番の鍵のファイル HTTP 200・中身一致）。記録 `reports/irr-reverse-2026-12-18.indexnow.json`。

## (3) 申告・気づき

1. 停止条件: rm 系・`git push --force`・`.env` の表示・microCMS の書込（DELETE／PUT を含む）は、どれも 0。`.env.local` は値を表示しないシェル読込だけ。
2. 差分に無い変更は N14 の `date` の 1 か所だけ（便 §3 の指示どおり・(0)）。文は足していない・言い換えていない。この報告と IndexNow の記録 2 本は除く。
3. CSV の確かめでは、ボタンを押したときにブラウザがファイルを保存しないよう、ページの中でファイルの中身を受け取る処理を一時的に差し替えて読んだ（EDAさんの Downloads にファイルは作っていない）。
4. 一時物（消していない）: `C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\ir1218\`（`irr.patch`〔便の差分の写し〕・`_QUEUE.before.md`・`build.log`・`build_start.txt`・`local\`・`prod\`〔取った HTML と応答ヘッダ〕・`tools\count.py`）。
5. 手元の `.next` は今ダミーの GA の ID（`G-TEST000000`）の build のまま（本番は Vercel の build で、本物の ID）。
6. 作業前からある未コミットの差分と追跡外の生成物（`src/data/substations/*.json`・`scripts/experimental/operators/alias-expansion-report.json`・`scripts/_precheck_tmp.ts` ほか）は commit に入れていない。

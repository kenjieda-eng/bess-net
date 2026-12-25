# ニュースのページの直し便・その 1（2026-12-25 起草・ユウ）

EDAさん 2026-12-25 10:26「3回に増やす　全てやる方向で　ベストに」を受けた、ニュースのページのコードの直し。microCMS の書き込みは無い。
出どころ: `02_計画・運営/ニュースの比較_エネハブと蓄電所ネット_2026-12-25_ユウ.md`（12/25 にエネハブと見比べて見つけた弱い点）。

## (0) 実行の記録（CC が書く）
- いま読んでいる便のファイルの絶対パス: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\ニュースのページの直し便_その1_Claude_Code投入_2026-12-25起草_ユウ.md`（sha256 の先頭 16 桁 `05d530efd2bf6c47`＝`_QUEUE.md` 223 行と一致）
- 開始の時刻（JST）と main の HEAD: **2026-12-25 13:19**・**`bddf0f8`**（origin/main と同じ）。GO は 223・224 の 2 行で、223 から 1 本ずつ（224 は 223 の DONE の後）。
- 差分の sha256 の先頭 16 桁: **`a8b3fb483ccacb52`**（便の値と一致）。`git apply --check` OK → 当てた（11 ファイル・+828／−25）。
- commit: **`04f9eeb`**（コード＋この報告の (0)(1)・13:46:25 に push）。報告の (4) は後の docs の commit。
- Vercel の success の時刻: **2026-12-25 13:53:33 JST**（`04f9eeb`・13:46:27 開始）。`/build-info.json` の builtAt 13:49:23。待つ間は本番を見に行かず、GitHub の commit の状態だけを 1 分ごとに見た。

## (1) build と確かめ（CC が書く）
- `npm run build`（13:23:30〜13:29:54・exit 0・`.env.local` をシェルに読み込み・`NEXT_PUBLIC_GA_ID=G-TEST000000`・5,714 ページ）: prebuild は全部 ok・ログに **`[verify:news-related] OK（69 件）`**。`npm run type-check` exit 0。
  - ログの `[microcms] WARN getAllNews: ページングで重複 9 件を除去／欠落 9 件（totalCount 1517・取得 1508）` は、午前の取りこぼしニュース便の POST 9 件（12:08〜09）の直後のローカルの fetch のキャッシュ（`.next/cache/fetch-cache`）の新旧の混在（#116・前にも出たもの）。microCMS は 1,517 件で正常・本番には関係ない。このため、ローカルの build の出力には新規 9 本の詳細ページが無い（`next start` では求めに応じて作られ、下の 3 本は 200 で出た）。
- `npm run verify:news-related -- --cms`（決まりと既定の slug のうち、microCMS の解説に無いもの）: **決まりと既定の slug 36 個のうち、microCMS の解説に無いもの 0 個**・OK（69 件）。
- ローカルの 6 ページ（便の 5 の 4・`next start`・13:30:48〜50 に 1 回ずつ）: 全部、便の「0 のはず」「在るはず」のとおり（止める違いは 0）。
  - `/news`: 「編集部の深掘り」**0**・「今週のまとめ」の枠 **0**・「新しい解説」の枠 **1**。その中の `/explainer/…` へのリンク **5 本**＋「解説の一覧へ」（`/explainer`）。5 本の題名:
    1. 蓄電所を売るときの流れ：準備から引き渡しまでの手順（`selling-bess-process`）
    2. 稼働中の蓄電所を買う前に確かめること：書類と手続き（`buying-operating-bess-checklist`）
    3. 2026年 系統用蓄電池の制度変更まとめ（接続・需給調整市場ほか）（`bess-rule-changes-2026`）
    4. 需給調整市場の数字の読み方 ── 募集量・応札量・不足率・落札単価から何がわかるか（`balancing-market-indicators`）
    5. 蓄電池の候補地が決まったら ── 変電所と空き容量を自分で調べる手順（`how-to-check-grid-from-site`）
    - 「いちばん新しい記事: 2026年12月25日」が在る。一覧は「1264件中」。
    - 幅 1,200px と 390px（内蔵ブラウザ）: ページの横のはみ出し 0（scrollWidth＝clientWidth＝1,185／390）・上の枠（`news-latest-day`・`news-shelf`）は左右とも画面の中（1,200px: 32〜1,153／390px: 24〜366）・枠の中で画面の右をはみ出す要素 0。コンソールの誤り 0。
    - 当てる前（前の build・12/24 22:43）は「編集部の深掘り」2 か所・「今週のまとめ」の枠 1 だった。
  - `/news/hexa-bibai-kumamoto-pf-aurora-2026-12`: `/operators/honeycomb-1` がページの中に **0**（script を含めて 0＝本文のリンク・「本文で言及された事業者」・JSON-LD の mentions とも 0。JSON-LD の「ハニカム1合同会社」も 0）。「ハニカム11合同会社」の文字が在る（1）。`/operators/mufg-bank` へのリンクは在る（2）。「本文で言及された事業者」の枠は在る。「関連解説」は **`bess-pf-merchant-vs-multiuse`**（系統用蓄電池プロジェクトファイナンス ── フルマーチャント vs マルチユース）と、2 本目 **`long-term-decarbonization-auction`**（長期脱炭素電源オークションとは？蓄電池の条件と落札結果）。`fluence-japan-entry` と `toyota-bess-2025` は 0。
    - 当てる前（前の build）は `/operators/honeycomb-1` が 6（script の外 2）・本文に「ハニカム1」だけのリンク 1・関連解説は `fluence-japan-entry` と `toyota-bess-2025` だった。
  - `/news/powerx-banpu-aizuwakamatsu-delivery-2026-12`: 「関連解説」に `tesla-autobidder-japan` が **0**。出ている 2 本は `fukushima-bess-outlook`（福島県の系統用蓄電池動向 ── 復興・脱炭素・産業創出の三価値統合戦略）と `container-bess-comparison`（コンテナ型BESSパッケージ完全解説 ── Megapack/PowerTitan/EnerC の比較）。当てる前は `grid-connection-status` と `tesla-autobidder-japan`。
  - `/news/birdman-sakaiminato-primary-entry-2026-12`: 「関連解説」に **`balancing-market-fcr-detail`** が在る（2 本目 `balancing-market-indicators`）。
  - `/news/jalco-narita-shinsui-enki-2026-11`: 「関連解説」に **`bess-safety-and-fire`** が在る（2 本目 `balancing-market-indicators`）。
  - `/news/orix-maibara-koto-134mw-unten-2026-11`: 「関連解説」に **`long-term-decarbonization-auction`** が在る（2 本目 `ltdc-3rd-auction-ccs-ldes`）。
  - ニュース以外は変えていないこと: 解説の詳細ページ（`/explainer/bess-pf-merchant-vs-multiuse`）には「関連解説」の枠が無い（当てる前の本番も同じ＝見比べるものが無い）。そこで、同じ旧い選び方を使う案件の詳細 `/projects/orix-maibara` を、ローカル（当てた後）と本番（当てる前・HIT・age 529）で見比べた: 「関連解説」は両方 `who-answers` → `consultation-policy` の同じ並び・関連する事業者も両方 `renewable-energy-management` → `agg-01006942` で同じ。
- 全部のニュースのページ（build の出力の HTML・`.next/server/app/news/*.html`）: **1,258 ページ・「関連解説」の見出しがあるページ 1,258・無いページ 0**（各 2 本・延べ 2,516 本・出る解説 115 種類）。よく出る解説の上位 10:

| 本数 | 解説の slug |
|---:|---|
| 383 | grid-connection-process |
| 215 | multi-use-operation-strategy |
| 153 | container-bess-comparison |
| 112 | bess-investment-funds |
| 101 | bess-site-acquisition |
| 83 | storage-parity-aggregation |
| 76 | bess-epc-selection |
| 76 | bess-irr-sensitivity |
| 71 | lithium-cell-module-pack |
| 70 | balancing-market-indicators |

- 数字で終わるリンクのすぐ後ろが数字（0 のはず）: **0**（build の出力の HTML 5,711 ページを全部・script の外・`class="auto-link[^>]*>[^<]*[0-9０-９]</a>[0-9０-９]`）。自動リンクのあるページ 2,218・自動リンク 8,249。

## (2) 何を直したか
1. **/news の上の枠**（`src/app/news/page.tsx`・`src/lib/news-shelves.ts`）
   - 「今週のまとめ」: いちばん新しい記事の日から 10 日より前のまとめは出さない（12/25 の時点で、9/25 のまとめが 3 か月出たままだった）。まとめを再開すれば、また出る。
   - 「編集部の深掘り」（5 月と 1 月の記事が出たままだった）を、「新しい解説」（公開日の新しい 5 本＋解説の一覧へのリンク）に替えた。
   - 題の下に「いちばん新しい記事: ○年○月○日」（記事の公開日から出す。今日の日付は焼かない）。
2. **記事の「関連解説」の選び方**（`src/lib/news-related-explainers.ts`・`src/lib/related-cards.ts`・`src/app/news/[slug]/page.tsx`）
   - 前: 本文から機械で切り出した語（「Mega」「Energy」「エナジー」など）が、解説の題名か導入文に 1 つでも部分一致すれば採っていた。
     パワーエックスの納入の記事に「Tesla Autobidderとは」、プロジェクト・ファイナンスの記事に「Fluence…」「トヨタ…」が出ていた。
   - 後: ①題名とタグの決まり（浸水・接続検討・融資・ファンド・売買・併設・低圧・長期脱炭素電源オークションなど 12 個）→ ②用語集の用語が、解説の題名の主題にあるもの → ③都道府県の解説（「○○県の系統用蓄電池動向」）→ ④category ごとの既定。2 本まで。
   - ニュースの詳細ページだけ。解説・案件・政策カレンダー・低圧のページの「関連解説」の選び方は変えていない。
3. **社名の自動リンクの不具合**（`src/lib/match-boundary.ts`・`src/lib/linkify.ts`・`src/lib/related-cards.ts`）
   - 本文の「ハニカム11合同会社」に、別の会社「ハニカム1合同会社」の短い名前「ハニカム1」が当たり、「ハニカム1」だけがリンクになっていた。
     同じ記事の「本文で言及された事業者」と JSON-LD の mentions にも「ハニカム1合同会社」が出ていた（/news/hexa-bibai-kumamoto-pf-aurora-2026-12）。
   - 数字で終わる（始まる）名前は、すぐ後ろ（前）が数字なら当てない。自動リンクと、関連する事業者・案件の照合の両方（サイトの全部のページ）。
4. 試験 `scripts/verify-news-related.ts`（`npm run verify:news-related`・prebuild に足した・69 件）。

訂正履歴には足していない（機械が付けるリンクと関連の枠の不具合で、記事の文は正しかった）。更新履歴（site-history）にも足していない（新しいページ・データベース・道具ではない）。

## (3) ユウが確かめたこと（2026-12-25）
- `npm run verify:news-related`: OK（69 件）。変えたファイルの型の誤りは無い（`tsc --noEmit`。手元に無い generated の JSON の読み込みを除く）。
- 差分は `b4c5658` と `bddf0f8`（取りこぼしニュース便の後）のどちらにも当たる。
- 新しい選び方を、12/25 の本番の /news の 1,255 本（題名・導入文・タグ・category）と、12/20 の解説 174 本の題名、/glossary の用語 1,392 個で下読みした:
  どの記事も 1 本以上（0 本の記事は 0）。2,510 本の内わけは、決まり 319・用語 329・都道府県 119・category の既定 1,743。
  用語で当たった組は全部見た（需給調整市場・FIP・EPC・VPP・一次調整力・プロジェクトファイナンス・レドックスフロー電池・会社の名前など）。
  本番は本文も見るので、用語で当たる数はこれより増える。用語集は本番の全部（英語の名前を含む）なので、組み合わせは少し変わる。
- 手元では microCMS を読めないので、ページの見た目は見ていない（CC の build と本番で確かめる）。

## (4) 本番（CC が書く）

- 照合（13:53:45〜13:54:24・素の URL・1 本ずつ 5 秒あけ・1 回だけ・403 の challenge は出なかった）。6 本とも 200・x-vercel-cache **PRERENDER・age 0**（公開〔13:53:33〕の後の生成。STALE は無い）:

| ページ | 結果（ローカルと同じ目） |
|---|---|
| `/news` | 「編集部の深掘り」0・「今週のまとめ」の枠 0・「新しい解説」の枠 1（5 本はローカルと同じ 5 本＋「解説の一覧へ」）・「いちばん新しい記事: 2026年12月25日」・「1264件中」 |
| `/news/hexa-bibai-kumamoto-pf-aurora-2026-12` | `/operators/honeycomb-1` 0（script を含めて）・JSON-LD の「ハニカム1合同会社」0・「ハニカム11合同会社」の文字 1・`/operators/mufg-bank` 2・関連解説 `bess-pf-merchant-vs-multiuse` → `long-term-decarbonization-auction`・`fluence-japan-entry`／`toyota-bess-2025` 0 |
| `/news/powerx-banpu-aizuwakamatsu-delivery-2026-12` | 関連解説 `fukushima-bess-outlook` → `container-bess-comparison`・`tesla-autobidder-japan` 0 |
| `/news/birdman-sakaiminato-primary-entry-2026-12` | 関連解説 `balancing-market-fcr-detail` → `balancing-market-indicators` |
| `/news/jalco-narita-shinsui-enki-2026-11` | 関連解説 `bess-safety-and-fire` → `balancing-market-indicators` |
| `/news/orix-maibara-koto-134mw-unten-2026-11` | 関連解説 `long-term-decarbonization-auction` → `ltdc-3rd-auction-ccs-ldes` |

- `npm run verify:linkify`（入れ子のリンクの検査・本番を読む道具）: push の前（当てる前の本番）と公開の後の 2 回とも **15 ページ clean**。
- IndexNow: `reports/news-pages-fix-2026-12.indexnow-urls.txt` の 3 URL（`/news`・hexa・powerx）。dry run（3 件・本番の鍵のファイル 200 一致・鍵 `605d…`）→ `--apply`（13:54:56）→ **1〜3 件目 HTTP 200（受理）**。1 回だけ。記録 `reports/news-pages-fix-2026-12.indexnow.json`（鍵は記録に無い）。

### 申告
- 停止条件の操作 0（rm 系・push --force・.env の表示 0。`.env.local` は読み込みだけ）。microCMS の書き込み 0（GET は build と `verify:news-related --cms`）。
- `/news` は、解説の一覧（`getAllExplainerLite`・プロセスの中で 1 回・ニュースの詳細ページがすでに使っているもの）を新しく読む。ページは 1 つ・revalidate 300 なので、増える microCMS の取得は 5 分に 2 本ほど（解説は 177 本〔トップの表示〕＝100 件ずつ 2 ページ）。鉄則 #4 の目安より十分に小さい。
- 一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\np1225\`: `before\`〔当てる前の build のページ 4 つ〕・`local\`・`prodbefore\`・`prod1\`・`build.log`・`typecheck.log`・`verify_cms.log`・`verify_linkify.log`・`verify_linkify_after.log`・`scan_build.py`・`scan_build.txt`・`chk_pages.py`・`deploy1.log`）にだけ作った。消していない。`verify:linkify` の 1 回目のログだけ、うっかり `/tmp/vl.log` に書いた（消していない・同じ中身を scratchpad に写した）。
- build の出力の全ページの走査は、このディスクでは 830 秒かかった（os.walk）。数は上の (1)。
- `_QUEUE.md` の 223 行を DONE にした。30 分後の本番の確かめはユウ。CC は 1 回見て終えた。

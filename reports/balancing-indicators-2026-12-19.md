# 指標の読み方便 — 需給調整市場トラッカーの不足率を月次に＋解説「需給調整市場の数字の読み方」（CC・`_QUEUE.md` 206 行）

## (0) 読んだ便・開始

- 便: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\指標の読み方便_需給調整市場トラッカーの不足率を月次に_解説_需給調整市場の数字の読み方_コードとmicroCMS_POST1件_Claude_Code投入_2026-12-19起草_ユウ.md`（最終更新 2026-12-19 12:31・12,744 バイト・sha256 の先頭 16 桁 `a189e2a67c9e2e14`＝`_QUEUE.md` と一致）
- 差分: 同じフォルダの `指標の読み方便_差分_2026-12-19_ユウ.patch`（最終更新 12:31・63,798 バイト・sha256 の先頭 16 桁 `fa8f7aa0f1d29ef9`＝一致）。見本 3 枚は同じフォルダにある（開いていない）。
- GO: `_QUEUE.md` 206 行（GO: ユウ 12/19 17:1x・EDAさん 16:50「任せます」）。206・207 の 2 本の 1 本目。
- 実行開始: **2026-12-19 17:00 JST**・main の HEAD **`dda2c2b`**（origin/main も同じ＝便の前提どおり）。他の GO 便は走らせていない（207 行は本便の後）。
- `git apply --check` ok → 当てた（9 ファイル・808 行増・9 行減）。新しい 2 ファイルの sha256 は、手元の作業ツリーでは改行が CRLF（`core.autocrlf=true` のため）で値が違って見えたが、CR を除くと便の値と一致（`scripts/explainers/balancing-market-indicators.json` `79dc646a17f286d2`・`src/data/eprx-monthly-shortage.json` `d81488fbcfea8a8b`）。commit には LF で入る。

## (1) 解説の POST・build と検査

### 解説の POST（コードの push より先）

1. `--check-only`（17:0x）: ok（slug `balancing-market-indicators`・題 41 字・導入 159 字・本文 2,604 字〔タグ除く〕・内部リンク 7 本・行き先は全部ある）。
2. **POST の前に止めた点（EDAさんに伺って決めた）**: 便の JSON の category は「**市場統計**」だが、explainer の全件 GET（263 件）で「市場統計」を持つ記事は 0 件（使われている値は 低圧投資 87・市場制度 51・技術 39・法務 14・基礎 13・低圧 6・補助金 4・安全 3）。過去に「市場統計」で POST した解説 2 本（`lcoe-and-bess-economics`・`lcoe-and-power-mix`、2026-06・`scripts/post-explainer-lcoe*.ts`）は、いま category が **空**で保存されている＝explainer の select に「市場統計」の選択肢は無く、microCMS が黙って捨てた（#106）。サイトの側でも `src/lib/explainer-utils.ts` の CATEGORY_GROUP_MAP に「市場統計」は無い（空でも「市場統計」でも一覧では「その他」）。
   - EDAさんに 3 案（市場制度にする／市場統計のまま／止める）で伺い、「**市場制度**」で POST することになった（ほかの需給調整市場の解説 6 本〔`balancing-market`・`balancing-market-practical`・`balancing-market-fcr-detail`・`balancing-market-cap-cut-2026`・`balancing-price-cap-10yen-explainer` など〕と同じ値・一覧では「制度・市場」）。
   - JSON の変更はこの 1 か所だけ（`"市場統計"` → `"市場制度"`。差分の中身と行単位で突き合わせて、ほかの差 0）。
3. `--dry-run`: 「同じ slug は無い」。
4. **POST 1 回**（17:15:09〜12 JST）: `ok POST balancing-market-indicators（id=7hl-n3kzs）`。publishedAt 2026-12-19T08:15:10.996Z。
5. **GET 照合**（#106／#122）: slug・title・**category〔"市場制度"〕**・lead・sources・relatedTerms は送信値と一致。body は richEditor の保存時の正規化で文字列は一致しない（3,986 → 5,143 字）: 段落の間の改行が消える・見出しの id が振り直される（`h-five` → `h0955f8ec28` など 6 本）・表の `<thead>` が `<tbody>` に入り、`<th>`・`<td>` に `colspan="1" rowspan="1"` と `<p>` が付く。**タグを除いた本文は 2,541 字で完全に一致・リンク 7 本も同じ順で一致**。見出しの id を指すリンクは本文にもコードにも無い（`balancing-market-indicators#` は 0 件）。

### build と検査

- `npm run build`（`.env.local` をシェルに読み込み・`NEXT_PUBLIC_GA_MEASUREMENT_ID=G-TEST000000`・17:15:41〜17:21:55）: **BUILD EXIT 0**。prebuild は全部 ok。`verify:eprx-shortage` の行は「`[verify:eprx-shortage] ok   6 商品 × 2 年度 × 12 か月（144 セル）・年間＝カタログの年次`」。`verify:eprx-monthly` も ok（144 セル全一致）。
  - ビルドのログに `[microcms] WARN getAllNews: ページングで重複 9 件を除去／欠落 9 件（totalCount 1499・取得 1490）` が出た。手元の `.next/cache/fetch-cache` の新旧が混ざるときの既知の出方（12/18 の news の POST 9 件の前の 1,499 件を見ている）で、microCMS と本番には関係しない。本便は news に触れていない。
- `npm run type-check`（build の後）: exit 0・誤り 0 件。
- `npm run verify:eprx-shortage -- --strict`: ok（同じ 1 行）。
- `npm run verify:contact-links`: ok。`npm run verify:no-301-links:static`: ok。

## (2) ローカルの数・本番

### ローカル（`next start`・ビルド後の HTML から `<script>` と `<!-- -->` を除いて数えた）

| ページ | 便の期待 | 数えた値 |
|---|---|---|
| `/tracker/imbalance` | 200・`id="shortage-monthly"` 1・`<td title=` 156・「一次調整力・2025年度 4月: 77.7%」1・「③ 不足率（商品別・年次と月次）」1・`href="/explainer/balancing-market-indicators"` 2・「EPRX に照会中です」1・meta description に「③ 6商品 不足率（年次・月次）」 | 200・1・156・1・1・2・1・あり（全部一致） |
| `/explainer/balancing-market-indicators` | 200・h1＝題・「1. 5つの数字と、そこから出す約定率」1・「83.8%」1・出典欄に「取引実績の取りまとめ結果」「取引ガイド（全商品）」・「運営元からのご案内」0 | 200・一致・1・1・3 と 2（出典欄と本文）・0 |
| `/milestones` | 最初の項目が N15・次が N14 | 先頭「2026年12月19日 トラッカー 需給調整市場の不足率を月次でも表示し、数字の読み方の解説を追加」・次「2026年12月18日 ツール IRRシミュレーターに…」 |

- 目で見たもの（内蔵ブラウザ・ローカル）: 幅 375 でページ全体の横幅 375（はみ出し 0）。月次の表の枠は 327 の幅で中身 860、横に 400 送っても「商品」「年度」の列は同じ位置（左 24・88。`position: sticky`）で、月のセルだけが動く（スクリーンショットで確認）。幅 1280 でも横のはみ出し 0（scrollWidth 1265）。コンソールの誤り 0。

### 本番

- デプロイ: 解説の POST の webhook のビルド（`dda2c2b`・17:15:21 開始）が 17:23:17 に success（＝トラッカーのリンクより先に解説が本番に出た）。コードの push（`6eac3c9`・17:23:45 開始）が **17:30:37 に success**。`/build-info.json` の builtAt 17:26:37。待つ間は本番を見に行かず、GitHub の commit の状態だけを 1 分ごとに見た。
- 素の URL（キャッシュよけの引数なし・#112）を curl で 1 回ずつ・5 秒あけ（17:31:09〜17:31:29）: 4 本とも HTTP 200・**PRERENDER・age 0**。
  - `/tracker/imbalance`: ローカルと同じ（`id="shortage-monthly"` 1・`<td title=` 156・「一次調整力・2025年度 4月: 77.7%」1・「③ 不足率（商品別・年次と月次）」1・解説へのリンク 2・「EPRX に照会中です」1・meta description に「③ 6商品 不足率（年次・月次）」）。
  - `/explainer/balancing-market-indicators`: ローカルと同じ（h1＝題・「1. 5つの数字と、そこから出す約定率」1・「83.8%」1・出典の 2 資料・「運営元からのご案内」0）。
  - `/milestones`: 先頭が N15（2026年12月19日）・次が N14（2026年12月18日）。
- 30 分後の確かめ（鉄則 #5）はユウに任せる（CC は待っていない）。

### IndexNow

`reports/balancing-indicators-2026-12-19.indexnow-urls.txt` の 3 URL（`/tracker/imbalance`・`/explainer/balancing-market-indicators`・`/milestones`）。dry run（3 件・本番の鍵のファイル 200 一致・鍵 `605d…`）→ `--apply`（17:31:46）→ **1〜3 件目 HTTP 200（受理）**。記録 `reports/balancing-indicators-2026-12-19.indexnow.json`（鍵は記録に無い）。

## (3) 申告・気づき

- **原稿からの変更点（1 つ）**: 解説の category「市場統計」→「市場制度」（上の 2。EDAさんの判断）。ほかは差分のまま。
- `scripts/post-explainer-json.ts` は、何も付けないと POST する（`--dry-run` で GET だけ）。CLAUDE.md #125（書込スクリプトは既定 dry run・本実行は `--apply`）とは逆の作り。便の手順どおりに使い、スクリプトは変えていない。次に使う便で `--apply` 型にそろえるかはユウの判断に。
- 気づき（書いていない）: 解説 2 本（`lcoe-and-bess-economics`・`lcoe-and-power-mix`）は category が空のまま（一覧では「その他」）。直すなら PATCH の別便。
- 気づき（書いていない）: 更新履歴 N15 の `ref` は差分のまま「指標の読み方便（reports/balancing-indicators-2026-12-XX.md）」（`XX` が残っている）。画面には出ない欄で `verify:site-history` は ok。この報告のファイル名は `reports/balancing-indicators-2026-12-19.md`。直すなら次にさわる便で。
- N15 の `date` は差分のまま 2026-12-19（本番に出たのも 12/19 JST＝直していない）。
- 一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\bi1219\`: `explainer_all.json`・`cat_check.ts`・`get_check.ts`・`after.json`・`check.log`・`dry.log`・`post.log`・`build.log`・`tsc.log`・`local\`・`count.py`・`prod\`）にだけ作った。消していない。ローカルの確かめに内蔵ブラウザの preview（`next start`）を使い、終わってから止めた。

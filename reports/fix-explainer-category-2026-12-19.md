# 直し便 — 解説の POST スクリプトの既定を dry run に・カテゴリの検査・LCOE の解説 2 本のカテゴリを PATCH・更新履歴の内部 ref（2026-12-19・CC）

## (0) 開始
- 絶対パス: `C:\Users\kenji\Documents\GitHub\bess-net`
- 開始: 2026-12-19 21:12:59 JST
- HEAD: `d530e00`（origin/main も `d530e00`）
- `_QUEUE.md`: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md`（GO は本便の 1 行だけ・READY 0・HOLD 0）
- 便: `直し便_解説のPOSTスクリプトの既定をdry_runに_カテゴリの検査_LCOEの解説2本のカテゴリをPATCH_更新履歴の内部ref_Claude_Code投入_2026-12-19起草_ユウ.md` sha256 先頭 16 桁 `362e5809334b30c4`（一致）
- 差分: `直し便_差分_2026-12-19_ユウ.patch` sha256 先頭 16 桁 `974a1dea234665a3`（一致）
- `git apply --check`: ok → 当てた。変えたのは差分の 4 ファイルだけ（`scripts/post-explainer-json.ts`・`src/data/site-history.ts`・新 `scripts/patch-explainer-category.ts`・新 `scripts/explainers/category-fix-2026-12-19.json`）。差分に無い変更はしていない。
- 更新履歴の ref の 10 件: 書き換え後のファイル名は 10 件とも `reports/` にある。各項目の `date` とも同じ日付。「2026-12-XX」は 0 件になった。
- 「基礎」が microCMS の選択肢にあること: 指標の読み方便（12/19）で取った解説の全件（263 件）で、category「基礎」が保存されている解説が 13 件ある（＝選択肢にある値）。

## (1) build と検査・S1 の dry run
- `npm run build`（`.env.local` をシェルに読込・`NEXT_PUBLIC_GA_ID=G-TEST000000`）: 21:13:32 → 21:17:34 JST・**BUILD EXIT 0**。prebuild の検査は全部 ok（`verify:eprx-shortage` ok 144 セル・`verify:site-history` ok 項目 72 件〔最新 2026-12-19〕ほか）。WARN は 0 行（`getAllNews` の既知の WARN も今回は出なかった）。
- `npm run type-check`（build の後）: exit 0・誤り 0。前の便（照会中の一文を外す便）の後も 0＝誤りの組は同じ。
- `npm run verify:site-history`（単独）: ok。
- S1 `scripts/post-explainer-json.ts`:
  - `scripts/explainers/balancing-market-indicators.json --check-only`: ok（category 市場制度）・exit 0。
  - category を「市場統計」にした写し（scratchpad に作った・リポジトリの外）で `--check-only`: **NG**「category「市場統計」がサイトのカテゴリの表に無い」・exit 1。
  - `--apply --check-only`: 「一緒に付けない」で止まる・exit 1。
  - `.env.local` を読み込んで**フラグなしで 1 回**（21:18:04）: 形の検査 ok → 「skip 同じ slug が既にある（id=7hl-n3kzs）。何も書かずに終わる」・exit 0＝書いていない。

## (2) PATCH の前後と本番の確かめ
- 対象（本番のページは PATCH の前に開いていない・#127）:

| slug | id | 題 |
|---|---|---|
| `lcoe-and-bess-economics` | `1xx6-6jc-hm` | LCOEと蓄電池の経済性 ─ なぜ蓄電所は「LCOS」で見るべきか |
| `lcoe-and-power-mix` | `awizn6ieb2u` | LCOEと電源構成 ─ 最も安い電源が、なぜ日本で主役になれないのか |

- `--check-only`: ok（2 件）・exit 0。
- dry run（フラグなし・21:18:07）: 2 件とも「（空） → 基礎」・書いた 0・exit 0。
- PATCH の前の全欄の GET（21:18 台）: 2 件とも category `[]`・updatedAt 2026-10-22。
- **本実行 1 回目（`--apply`・21:18:29）**: `lcoe-and-bess-economics` の PATCH は HTTP 成功。しかし直後の読み戻しの GET が `（空）` を返し、スクリプトは「FATAL 読み戻しが目標と違う」で止まった（exit 1・2 件目には進んでいない）。
  - 便 §3 のとおりそこで書くのを止め、GET だけで調べた: 21:18:43 の GET では `lcoe-and-bess-economics` の category は `["基礎"]`・updatedAt 2026-12-19T12:18:30.726Z。PATCH の前の全欄と比べて変わったのは `category`・`updatedAt`・`revisedAt` だけ（後の 2 つは microCMS が付ける）。`lcoe-and-power-mix` は変化なし。
  - ＝PATCH は当たっていて、**PATCH の直後（同じ秒）の GET がまだ古い値を返した**（読み戻しの時差）。
  - EDAさんに伺い（21:18:43 と 21:25:26 の間）、「2 件目も PATCH する」の答えで続けた。スクリプトは変えていない。
- **本実行 2 回目（`--apply`・21:25:26）**: `lcoe-and-bess-economics` は「skip もう「基礎」」・`lcoe-and-power-mix` は「ok PATCH （空） → 基礎（読み戻し一致）」・書いた 1・skip 1・止めた 0・exit 0。
- PATCH の後の全欄の GET（21:25:37）: 2 件とも category `["基礎"]`。PATCH の前と比べて変わった欄は 2 件とも `category`・`updatedAt`・`revisedAt` だけ（本文・題・導入・出典などは同じ）。
- 再 dry run（フラグなし・21:25:41）: 2 件とも skip・書いた 0・止めた 0・exit 0（冪等）。
- microCMS への書き込みは explainer の PATCH 2 件だけ（POST・PUT・DELETE 0）。
- commit `9e8422c`（コードの 4 ファイル）を 21:25:56 に push（最後の PATCH 21:25:30 の後）。
- Vercel（GitHub の commit status）:
  - `9e8422c`（push）: pending 21:25:57 → **success 21:33:48 JST**（開始は最後の PATCH 21:25:30 の後）。
  - PATCH の webhook の build（`d530e00`）: 1 件目の PATCH の後 21:18:42 開始 → success 21:26:15。2 件目の PATCH の後 21:25:39 開始 → 21:33:48「Canceled from the Vercel Dashboard」（push の build に置き換わった・失敗ではない）。
- 本番（素の URL・1 回ずつ・<script> と `<!-- -->` を除いて数えた）:

| URL | HTTP | x-vercel-cache | age | Date (GMT) | `<span class="article-category">基礎</span>` | パンくずの「解説 / 基礎」 |
|---|---|---|---|---|---|---|
| /explainer/lcoe-and-bess-economics | 200 | PRERENDER | 0 | 12:34:20 | 1 | 1 |
| /explainer/lcoe-and-power-mix | 200 | PRERENDER | 0 | 12:34:21 | 1 | 1 |

- IndexNow（21:34:32）: 上の 2 URL を `scripts/indexnow-submit.ts --urls reports/fix-explainer-category-2026-12-19.indexnow-urls.txt --apply` で 1 回。先に dry run で 2 件・変電所の詳細 0・noindex 0・本番の鍵のファイル HTTP 200・中身一致を確かめた。本実行の出力は「1〜2 件目: HTTP 200（受理）」・鍵は `605d…`。

## (3) 申告・気づき
1. **読み戻しの時差（スクリプトは変えていない）**: `scripts/patch-explainer-category.ts` は PATCH の直後（同じ秒）に GET で読み戻す。1 回目はその GET が古い値（空）を返して FATAL で止まった。14 秒後の GET では値が入っていた。2 回目（2 件目）は直後の読み戻しで一致した。＝microCMS の GET は PATCH の直後に古い値を返すことがある。読み戻しに短い待ちと数回の取り直し（例: 2 秒おきに 3 回まで）を入れるかは、ユウの判断に任せる（差分に無い変更はしていない）。
2. **「低圧投資」はサイトのカテゴリの表に無いが、microCMS の選択肢にはある**: 12/19 の解説の全件（263 件）で category「低圧投資」が 87 件保存されている（`CATEGORY_GROUP_MAP` には無い）。S1 の新しい検査は表に無い値を NG にするので、「低圧投資」の解説を `post-explainer-json.ts` で POST しようとすると NG で止まる（実在の選択肢なのに）。表を足すか、検査を選択肢の一覧にするかはユウの判断に任せる。
3. **category が空の解説は、ほかにもある**: 12/19 の全件で category が空は 46 件（今回の 2 件を含む）＝今は 44 件。表示のされ方（一覧の「その他」か、ほかの場所で出しているか）は調べていない。
4. **IndexNow の記録のファイル**: 本実行に `--log` を付け忘れ、`reports/…indexnow.json` は無い。同じ URL を変わっていないのに 2 回送らない決まり（CLAUDE.md 2-4）なので、記録のために送り直してはいない。結果は上の (2) に本実行の出力を写した。
5. 一時物は scratchpad（リポジトリの外）の `fx1219` に置いたまま（「市場統計」の写しの JSON・全欄の GET の結果・ログ）。消していない。rm・Remove-Item は使っていない。
6. 本便では更新履歴（site-history）の項目・訂正履歴は足していない（便に無い。site-history は ref の書き換えだけ）。
7. deploy 後 30 分の確かめはユウ。

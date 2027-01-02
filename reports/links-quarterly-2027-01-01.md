# お役立ちサイト便（四半期 1 月）— links PATCH 4 ＋ links-excluded.ts 1 行 の報告（2027-01-01・CC・`_QUEUE.md` 247 行）

microCMS 書込は **links の PATCH 4 件だけ**（送った欄は `url` と `description` の 2 つ）。POST・DELETE・PUT 0。ほかの API への書込 0。訂正履歴には載せていない（便のとおり）。

## ■0 申告

- 読んだ便ファイル: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\お役立ちサイト便_四半期1月_転送4件のURLを移り先に_閉鎖1件を非表示_PATCH4とコード1行_Claude_Code投入_2027-01-01起草_ユウ.md`
  - 9,440 バイト・最終更新 2027-01-01 18:56・sha256 の先頭 16 桁 `8dca48469bb4308c`（`_QUEUE.md` と一致）。自動の回が置いた「・」入りの名前のファイルと中身は同じ（`cmp` で一致）。
- GO: `_QUEUE.md` 247 行（READY: ユウ 1/1 18:57・GO: EDAさん 1/1 21:06「GOしてください」＝4 本まとめての GO・**お役立ちサイトの PATCH 4 の事前承認を含む**）。上の 245・246 行が DONE になってから着手した（同時に走らせていない）。
- 実行開始: **2027-01-01 23:06 JST**・main の HEAD **`835b843`**（246 行の報告の commit・origin/main と同じ）。ユウが見たときは `d8702d2`。`src/lib/links-excluded.ts` は `d8702d2` から `835b843` まで**変化なし**（差分 0 行）。

## ■1 links の PATCH 4 件

- 道具: `scripts/patch-links-quarterly-2027-01-01.ts`（新規・既定 dry run・本実行は `--apply`・`--only=<id>`）。各件で (1) GET の url が「いまの url」・updatedAt が 2026-06-30 であることを確かめ、(3) description の「公式URL：<いまの url>」がちょうど 1 回のときだけ「公式URL：<新しい url>」に置き換え、(4) `{url, description}` だけを PATCH し、(5) GET で読み戻して送った 2 欄が一致・ほかの欄（relatedTerms・relatedOperators を含む）の変化 0 を確かめる。冪等（url と description が適用済みなら skip）。
- **前の GET**（23:06・読むだけ）: 4 件とも url は便の「いまの url」、updatedAt は 2026-06-30（re100-org 14:35:45.290Z・jpea-japan 14:35:46.599Z・egov-laws 14:36:27.695Z・eu-taxonomy 14:36:24.128Z）。description は textArea の平文で、「公式URL：<いまの url>」は各 1 回（末尾）。
- **dry run**: PATCH 4・skip 0・中止 0。
- **各件の直前の移り先の取り直し**（素の curl・`-L` なし・UA なし・1 本ずつ・約 7 秒おき。200 でないか題名に語が無ければ PATCH しない作り）と**本実行**:

| id | 移り先の取り直し（JST） | HTTP・転送 | `<title>` | PATCH 後の updatedAt | #106 |
|---|---|---|---|---|---|
| re100-org | 23:07:26 | 200・0 | RE100 | 2027-01-01T14:07:29.114Z | 送った 2 欄一致・他の欄の変化 0 |
| jpea-japan | 23:07:33 | 200・0 | JPEA 太陽光発電協会 | 14:07:36.249Z | 同上 |
| egov-laws | 23:07:40 | 200・0（800 バイト） | e-Gov 法令検索 | 14:07:43.109Z | 同上 |
| eu-taxonomy | 23:07:47 | 200・0 | EU taxonomy for sustainable activities - Finance - European Commission | 14:07:51.625Z | 同上 |

- **前後の差分**（description は「公式URL：」の後ろの URL だけが変わった。ほかの文字は同じ）:
  - re100-org: url `https://www.there100.org/` → `https://www.theclimategroup.org/re100`・description 106 → 118 字
  - jpea-japan: url `https://www.jpea.gr.jp/` → `https://www.jpea.or.jp/`・description 107 → 107 字
  - egov-laws: url `https://elaws.e-gov.go.jp/` → `https://laws.e-gov.go.jp/`・description 110 → 109 字
  - eu-taxonomy: url `https://ec.europa.eu/info/business-economy-euro/banking-and-finance/sustainable-finance/eu-taxonomy-sustainable-activities_en` → `https://finance.ec.europa.eu/sustainable-finance/tools-and-standards/eu-taxonomy-sustainable-activities_en`・description 212 → 193 字
- **冪等の確かめ**（dry run で再実行）: PATCH 0・**skip 4**・中止 0。
- 記録: `reports/links-quarterly-2027-01-01.dry.json`・`.apply.json`（before と after の url・description・updatedAt）・`.rerun.json`。microCMS の呼び出しは本実行で GET 8・PATCH 4。
- **links の webhook**: PATCH（23:07:29〜23:07:51）の後、GitHub の commit status に新しいビルドは現れなかった（23:19 まで見た。`835b843` のビルドは 23:05:56 に始まった 246 行の push の `FaDF5c` だけ）＝**links には webhook が無いとみられる**。反映は下の push のビルド。

## ■2 コード 1 行: greentech-media を HIDDEN_LINKS に

1. **取り直し**（23:08:10・素の curl・`-L` なし）: `https://www.greentechmedia.com/` は **HTTP 302**・Location `https://www.woodmac.com/market-insights/power-and-renewables/discover-global-power-and-renewables-insights/`。移り先は 200・題名「Discover global power and renewables insights | Wood Mackenzie」＝Greentech Media の記事のサイトではない（ユウの 1/1 の観測と同じ）→ 進めた。
2. `src/lib/links-excluded.ts` の HIDDEN_LINKS の末尾に便の 1 行をそのまま足した（`{ slug: 'greentech-media', row: '四半期 2027-01-01 /links 全件点検', reason: '…（2027-01-01 に素の curl で確認）' }`）。microCMS の greentech-media のレコードは触っていない（url `https://www.greentechmedia.com/`・updatedAt 2026-06-30 のまま）。
3. **当サイトの中からのリンク**: `src`（`git grep`）に `greentech-media` は links-excluded.ts の 1 行だけ。ビルドの出力（`.next/server/app` の全ファイル）に `links/greentech-media` を含むファイルは **0**。`greentechmedia.com` の文字は、sitemap の route の JS に束ねられた HIDDEN_LINKS の reason の文だけ（リンクではない）。→ /links の一覧と詳細のほかにリンクは無い。

## ■3 確かめ（ローカル）→ push

- `npm run type-check` **0**。
- `npm run build`（23:08:44〜23:14:02）**EXIT 0**・★WARN・error の行 0。
- ビルドの出力:
  - `/links`: 見える文字に「**198サイト**」1・「**該当 198 件 / 全 198 件**」1（「199サイト」「該当 199 件」0）・JSON-LD の numberOfItems **198**・Greentech の文字 0。一覧のカードの 4 件は新しい URL（各 2 本）。
  - `/links/greentech-media.html` は**生成されない**（`.next/server/app/links/*.html` は 198 本）。
  - sitemap（`sitemap.xml.body`）の `/links/…` は **198** で、`greentech-media` は 0。
  - ほかのページ: /links の件数を出すのは `/events`（`getLinkCountSafe`）だけで、「お役立ちサイト（業界団体・公的機関 **198件**）」になった（件数＝totalCount − 除外の数なので、除外の 1 行で 1 減るのは想定どおり）。ほかのページの題名・件数に /links の件数は出ない。
- `npm run verify:no-301-links`（ビルドの出力の全面）**All checks passed**。
- `verify:linkify`（`scripts/verify-no-nested-anchors.ts --base http://localhost:3111`・ローカルの `next start`）**15 ページ clean**。ローカルの `/links/greentech-media` は **404**。サーバーは止めた。
- ★申告（便と違ったこと）: **ローカルのビルドでは、4 件の詳細ページ（`/links/re100-org` ほか）の HTML が古い url のまま**だった（古い url 8・新しい url 0）。一覧は新しい url。詳細は `getLinkBySlug`（slug で 1 件を引く実行時の fetch・revalidate 600）で、ローカルの fetch のキャッシュ（`.next/cache/fetch-cache`）の古い応答で描かれた（落とし穴 #116）。同じキャッシュの `slug[equals]re100-org` の項目はビルドの途中（23:13）に新しい url（`theclimategroup.org/re100` 2 回・`there100.org` 0）に入れ替わっていた＝microCMS のデータは新しく、古いのはローカルのキャッシュだけ。本番の確かめは ■4。
- commit **`f27b044`**（links-excluded.ts 1 行・道具・dry／apply／rerun の記録）を push（23:19:28）。

## ■4 本番

- **push のビルド**（GitHub の commit status・`f27b044`）: `Giav5f`（23:19:29 開始）が **2027-01-01 23:26:46 JST に success**。
- ★申告: 1/1 の作業は、このビルドを待っている間（23:22）にセッションが切れて止まった。再開は **1/2 17:03 JST**（EDAさん「きのうの続きをして。…書き込みはやり直さず、本番の確かめと報告と DONE だけ」）。microCMS への書込・push はやり直していない。**ビルド直後の本番の状態は見ていない**。
  - その間に毎朝の再ビルド `5AfwCq`（1/2 06:40:18 開始・06:47:35 success・`/build-info.json` の builtAt **2027-01-02T06:43:17+09:00**）が走った＝下の確かめは、この再ビルドの後の本番。
- **本番の確かめ**（素の URL・クエリ無し・1 回ずつ・5 秒あけ・1/2 17:04:11〜17:04:41）:

| URL | HTTP | x-vercel-cache | age | 中身（見える文字・script・style・`<!-- -->` を除く） |
|---|---|---|---|---|
| /links | 200 | STALE | 805 | 「**198サイト**」1・「**該当 198 件 / 全 198 件**」1（199 は 0）・numberOfItems **198**・Greentech の文字 0・4 件のカードは新しい url（各 2）・古い url 0 |
| /links/greentech-media | **404** | STALE | 15,648 | — |
| /links/re100-org | 200 | STALE | 15,647 | 新しい url 8（href 2）・古い url 0・「公式URL：https://www.theclimategroup.org/re100」1 |
| /links/jpea-japan | 200 | STALE | 15,648 | 新しい url 8（href 2）・古い url 0・「公式URL：https://www.jpea.or.jp/」1 |
| /links/egov-laws | 200 | STALE | 15,648 | 新しい url 8（href 2）・古い url 0・「公式URL：https://laws.e-gov.go.jp/」1 |
| /links/eu-taxonomy | 200 | STALE | 15,649 | 新しい url 8（href 2）・古い url 0・「公式URL：https://finance.ec.europa.eu/…」1 |

  - STALE は「古い版を返しつつ裏で作り直す」の印。どのページも中身は新しい（旧の残りは 0）。詳細 4 本の age（約 4 時間 21 分）は毎朝の再ビルドの後の ISR の版。
- **IndexNow**（1/2 17:05:07）: `/links` と詳細 4 本（re100-org・jpea-japan・egov-laws・eu-taxonomy）の **5 URL** を 1 回。dry run（鍵 605d…・本番の鍵のファイル 200・中身一致）→ `--urls=reports/links-quarterly-2027-01-01.indexnow-urls.txt --apply --log=reports/links-quarterly-2027-01-01.indexnow.json` で **HTTP 200（受理）**。ログに鍵は入っていない。/links/greentech-media は送っていない（404 にしたページ）。
- 30 分後の確かめはユウ（CC は待たない）。

## ■5 便と違ったこと・申告

1. **links には webhook が無いとみられる**（PATCH 4 件の後にビルドが始まらなかった）。便は「webhook の有無は未観測」と書いていた。CLAUDE.md #125 の「webhook は API ごと」に足す候補（ユウへ）。
2. **ローカルのビルドでは 4 件の詳細が古い url で描かれた**（ローカルの fetch のキャッシュ・#116）。本番は 1/2 17:04 の時点で 4 件とも新しい url。
3. **作業が 1/1 23:22 に止まり、1/2 17:03 に再開した**（上の ■4）。ビルド直後の本番は見ていない。書込のやり直しは無い（PATCH は 1/1 の 4 回だけ）。
4. 便に入れていないもの（de-bmwi・kr-motie・meti-gx・sasb-org・eu-commission・読めなかったもの）は触っていない。
5. 一時物はすべて scratchpad（リポジトリの外）の `lq0101\` に置いた（前の GET・移り先の HTML と見出し・greentechmedia の取得・ビルドのログ・照合の道具・本番の HTML）。消していない。
6. commit: `f27b044`（links-excluded.ts 1 行・道具・dry／apply／rerun の記録）と、本報告・IndexNow の一覧とログ。`src/data/substations/*.json` と `scripts/experimental/operators/alias-expansion-report.json`（この便の前からの作業ツリーの変更）は入れていない。

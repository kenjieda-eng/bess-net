# ニュースの記事と蓄電所一覧を、出典でつなぐ便（2026-12-27 起草・ユウ）

## (0) 実行の記録（CC が書く）
- 開始 2026-12-27 16:04:48 JST・`C:/Users/kenji/Documents/GitHub/bess-net`・HEAD＝origin/main `0a11a29`（233 行の projects 便の報告の commit。その push の Vercel は 15:12:52 success）・ほかの node・tsc のプロセス 0。
- 便: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\ニュースと蓄電所一覧を出典でつなぐ便_コードだけ_Claude_Code投入_2026-12-27起草_ユウ.md`（7,448 バイト・最終更新 12/27 15:40）。`_QUEUE.md` 234 行目（GO: ユウ 12/27 15:59・EDAさん 15:59「GOしてください」）。
- sha256 先頭 16 桁（どちらも一致）: 便 `ef897f4c04481ea8`・差分 `ab04643dc6032c5d`。`git apply --check` ok → 当てた（5 ファイル・128 行足し・4 行消し）。
- commit: `9dc8980`（push 16:20:45・コードと本報告の (0)(4) の前半）＋本報告の本番の分の commit。
- Vercel success（JST）: **16:28:24**（BtEjnV・`/build-info.json` の builtAt 16:23:48）。待つ間は本番を見に行っていない。
- IndexNow:（新しいページは無いので送らない）＝送っていない。

## (1) 何を直したか（下書き・ユウ）
- ニュースの記事の下の「蓄電所一覧で見る」に、**記事と同じ発表を出典にしている蓄電所の行**を先頭に出すようにした。
  - 理由: 蓄電所一覧の 38 行は、発表に固有の名前が無く、一覧の名前が説明の形（「岩手県遠野市の系統用蓄電所（…）」など）。名前では記事と当てられなかった（その 2 の便・12/25 の起草メモ）。
  - 38 行の出典（28 本）を 12/27 に読み直した。固有の名前が書いてあったのは 1 本だけ（三菱地所ほかの発表の「上長都蓄電所」）。名前を作って直すことはしない。
- 変えたファイル: `src/lib/news-projects.ts`（`normalizeSourceUrl`・`findProjectsBySource`・枠の並び）／`src/lib/microcms.ts`（`getAllProjectsLite` に `sourceUrl`）／`src/app/news/[slug]/page.tsx`（記事の出典の URL を渡す）／`scripts/verify-news-projects.ts`（試験を足した）。
- microCMS は読むだけ（`fields` に `sourceUrl` を 1 つ足した）。書き込みは無い。
- 更新履歴（site-history）には足さない（新しいページではない）。

## (2) 決まり
- URL のそろえ方: http → https・ホストの大文字と小文字・`prtimes.com` → `prtimes.jp`・`#` より後ろ・末尾の `/`。`?` より後ろは落とさない。
- サイトのトップ（パスが空）が出典の行は、当てない。
- 同じ出典の行が 3 つより多いときは、市町村が記事に出てくる行を先に、3 件まで。残りは下の「蓄電所一覧を『○○』で検索」の行から行ける。
- 出典で当たった行 → 名前で当たった行（記事に出てくる順）の順に並べる。同じ行は 1 回だけ。

## (3) ユウが起草のときに数えたこと（2026-12-27）
- 12/25 に取った /news の 1,255 本と、12/27 11:46 の /projects の 316 行で数えると、出典の URL が同じ記事は 134 本・当たる行は 174 行（別々の行）。
- そのうち、名前が説明の形の行に当たる記事は 14 本・17 行（例: `hexa-bibai-kumamoto-pf-aurora-2026-12` → `hexa-bibai-bess`・`hexa-kumamoto-bess`）。

## (4) CC が確かめること（結果をここに書く）
- `npm run build`（16:09:10〜16:13:51・BUILD EXIT 0・`.env.local` をシェルに読み込み・ダミーの GA の ID）: prebuild は全部 ok・ログに **`[verify:news-related] OK（69 件）`** と **`[verify:news-projects] OK（61 件）`**・WARN 0 行。`npm run type-check`: EXIT 0（手元の生成物がそろっているので誤り 0）。
- build の出力（`.next/server/app/news/*.html`）で、次の記事の「蓄電所一覧で見る」の枠（「前」は同じ日の 14:46 の build＝233 行の便の build・直す前のコード）:
  - `/news/hexa-bibai-kumamoto-pf-aurora-2026-12`: **在る**（前は枠が無かった）。`/projects/hexa-bibai-bess`（北海道美唄市・50 MW／200 MWh・計画中）・`/projects/hexa-kumamoto-bess`（熊本県熊本市・40 MW／160 MWh・計画中）。
  - `/news/gritz-3sites-juden-2026-10`: **在る**（前は蓄電所の行 0・検索の行 2）。`/projects/gritz-kitaibaraki-bess`・`/projects/gritz-tochigi-bess`・`/projects/gritz-oshu-bess` の 3 つ（この順）＋検索の行「GRITZ」3 件・「東北電力」4 件。
  - `/news/mikimori-hd-bess-10sites-81mwh-2026-07`: 蓄電所の行は **3 件**（前は 0）＝`/projects/mikimori-kuma-bess`（熊本県球磨郡）・`/projects/mikimori-tamana-gun-bess`（熊本県玉名郡）・`/projects/mikimori-kamimashiki-bess`（熊本県上益城郡）。3 つとも出力・容量は「調査中」・計画中。残りの 7 つは検索の行「三木森ホールディングス」10 件から行ける。
  - `/news/orix-maibara-koto-134mw-unten-2026-11`（これまでどおり、先頭が `/projects/orix-maibara` か）: **先頭は `/projects/orix-maibara`**。続いて `kepco-orix-kinokawa`（紀の川）・`mufg-trust-yufu-bess`（由布）＋検索の行「オリックス」2 件＝前と同じ 3 つ・同じ順（12/25 の報告の「米沢・由布・米原湖東」の並びは、その後の data の変化で 14:46 の build の時点でもう今の形だった）。
- 全部のニュースのページで、枠が在るページの数・蓄電所の行が 1 つ以上のページの数（前と後）: build の出力の 1,279 ページで数えた（scratchpad の `ns1227\count_box.py`）。

| | 12/25 の報告（1,264 ページ） | 前（12/27 14:46 の build） | 後（本便の build） |
|---|---|---|---|
| 枠が在るページ | 777 | 791 | **802**（+11） |
| 蓄電所の行が 1 つ以上のページ | 203（行の延べ 240） | 208（延べ 246） | **259**（延べ 322・+51） |
| 検索の行が 1 つ以上のページ | 764 | 778 | 780 |

  - 前と後で枠の中の蓄電所の行が変わったページは 59: 行が 0 → 1 以上が 51・前の行は全部残って足された（または並びが変わった）ものが 7・**前の行の 1 つが外れたものが 1**（`/news/bluesky-energy-4sites-unten-2026-08`: 姫路・大崎・みやき町 → 姫路・大崎・**中津**。4 か所が同じ出典で、枠は 3 件まで。市町村の欄が記事に出てくる順に並べるが、みやき町の行の市町村の欄は「三養基郡みやき町」で、記事の文は「佐賀県みやき町蓄電所」＝欄の文字のままは出てこないので 4 番目になる。みやき町は検索の行から行ける）。枠が消えたページは 0。
- 蓄電所の行のリンク先（`/projects/…`）で、build の出力に無いもの: リンク先は 221 種類で、**221 種類とも microCMS に在り、301 元は 0**。そのうち **71 種類（延べ 86）は build の出力に HTML が無い**（前の build でも 42 種類・延べ 53）。12/25 の報告と同じ理由で、リンク切れではない: ローカルの build の出力の `/projects/*.html` は 367 件で、microCMS の新しい行が入っていない（ローカルの fetch のキャッシュに古い slug の一覧が残る形・#116）。**71 種類を `next start` で 1 本ずつ（1 秒おき）開いて、71 本とも 200・`<h1>` が行の名前どおり**。便の 5 の 3 の「無いリンク 0」は、build の出力のファイルの有る無しでは満たさず、ページの 200 で確かめた（申告）。
- 本番（16:29:04〜・素の URL・1 回ずつ・5 秒おき）: 4 本とも **200・PRERENDER・age 0**。「蓄電所一覧で見る」の枠は、4 本とも build の出力と同じ行・同じ順:
  - `/news/hexa-bibai-kumamoto-pf-aurora-2026-12`: `hexa-bibai-bess`・`hexa-kumamoto-bess`。
  - `/news/gritz-3sites-juden-2026-10`: `gritz-kitaibaraki-bess`・`gritz-tochigi-bess`・`gritz-oshu-bess`＋検索の行 2。
  - `/news/mikimori-hd-bess-10sites-81mwh-2026-07`: `mikimori-kuma-bess`・`mikimori-tamana-gun-bess`・`mikimori-kamimashiki-bess`＋検索の行「三木森ホールディングス」10 件。
  - `/news/orix-maibara-koto-134mw-unten-2026-11`: 先頭が `orix-maibara`・続いて `kepco-orix-kinokawa`・`mufg-trust-yufu-bess`＋検索の行「オリックス」2 件。
  - 数え方: `<!-- -->` を除き、`news-projects-section` の中の `<a>` の行き先と見える文字を読んだ。
- 申告: 一時物は scratchpad（`ns1227\`: 数えた道具 `count_box.py`・`box4.py`、前と後の数 `before.json`・`after.json`・`diff.txt`、HTML の無い 71 種類の確かめ `missing-status.txt`、ビルドのログ、本番の取得物）にだけ作った。消していない。30 分後の確かめはユウ。

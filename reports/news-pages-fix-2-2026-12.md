# ニュースのページの直し便・その 2 — 記事から蓄電所一覧へ（2026-12-25 起草・ユウ）

EDAさん 2026-12-25 10:26「3回に増やす　全てやる方向で　ベストに」を受けた、ニュースのページのコードの直しの 2 本目。microCMS の書き込みは無い。
その 1（`reports/news-pages-fix-2026-12.md`）の後に当てる。

## (0) 実行の記録（CC が書く）
- いま読んでいる便のファイルの絶対パス: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\ニュースのページの直し便_その2_Claude_Code投入_2026-12-25起草_ユウ.md`（sha256 の先頭 16 桁 `15513d9a9a42ff6a`＝`_QUEUE.md` 224 行と一致）
- 開始の時刻（JST）と main の HEAD: **2026-12-25 13:55**・**`ff4c06f`**（origin/main と同じ）。その 1（223 行）は DONE（`04f9eeb`・`ff4c06f`）で、`src/lib/news-related-explainers.ts` が main に在ることを確かめてから当てた。
- 差分の sha256 の先頭 16 桁: **`208e9c8bff53cc09`**（便の値と一致）。`git apply --check` OK → 当てた（6 ファイル）。
- commit: **`24acb11`**（コード＋この報告の (0)(1)・14:08:06 に push）。報告の (4) は後の docs の commit。
- Vercel の success の時刻: **2026-12-25 14:15:07 JST**（`24acb11`・14:08:08 開始）。`/build-info.json` の builtAt 14:10:58。待つ間は本番を見に行かず、GitHub の commit の状態だけを 1 分ごとに見た。

## (1) build と確かめ（CC が書く）
- `npm run build`（13:56:02〜14:00:26・exit 0・`.env.local` をシェルに読み込み・`NEXT_PUBLIC_GA_ID=G-TEST000000`・5,723 ページ）: prebuild は全部 ok・ログに **`[verify:news-projects] OK（46 件）`** と **`[verify:news-related] OK（69 件）`**。`npm run type-check` exit 0。
  - その 1 の build で出ていた getAllNews の重複・欠落 9 件の WARN は、今回は出なかった（ローカルの fetch のキャッシュが新しくなり、午前の新規 9 本も build の出力に入った＝5,714 → 5,723 ページ）。
- ローカルの記事（便の 5 の 3・`next start`・14:01:18〜19 に 1 回ずつ）:
  - `/news/orix-maibara-koto-134mw-unten-2026-11`: 「蓄電所一覧で見る」の枠が在る。中に `/projects/orix-maibara`（米原湖東蓄電所（オリックス・東芝プラント）・**滋賀県米原市・134 MW／548 MWh**・稼働中）が在る。「**蓄電所一覧を「オリックス」で検索**」の行が在り、**2 件**・出力の合計 182.0 MW（出力の分かる 2 件）。JSON-LD の mentions に `/projects/orix-maibara` が在る。
    - 枠の行は、上から `mufg-trust-yonezawa-bess`（米沢蓄電所）・`mufg-trust-yufu-bess`（由布蓄電所）・`orix-maibara`・検索の行の順。米沢・由布は、これまでの「関連プロジェクト」に出ていた 2 件（当てる前の本番〔その 1 の公開の後〕も、この 2 件だけで米原湖東は無かった）。作りのとおり、前の「関連プロジェクト」を先頭に置き、その後に名前で当たったものを置いている。記事の主題の米原湖東が 3 番目になる（報告だけ・直していない）。
  - `/news/powerx-banpu-aizuwakamatsu-delivery-2026-12`: 枠の中に `/projects/banpu-fukushima-bess`（会津若松蓄電所（バンプージャパン）・福島県会津若松市・**26 MW／109.6 MWh**・建設中）が在る。検索の行は「パワーエックス」1 件・出力の合計 2.0 MW。当てる前は「関連プロジェクト」の枠そのものが無かった。
  - `/news/hexa-bibai-kumamoto-pf-aurora-2026-12`: 枠が**無い**（蓄電所の行 0・検索の行 0）。美唄・熊本は一覧の名前が説明の形なので、便の見込みどおり。JSON-LD の `/projects/` も 0。
  - `/news/birdman-sakaiminato-primary-entry-2026-12`: 枠が**無い**（Birdman の行は一覧に無い・「Birdman」の検索は 0 件なので行を出さない）。
  - `/news/jalco-narita-shinsui-enki-2026-11`: 枠が**在る**。蓄電所の行は 0（成田の行は一覧に無い）。検索の行は「**TAOKE ENERGY**」**18 件**・出力の合計 35.1 MW（出力の分かる 18 件）（出典は JALCO の名前、本文に出てくる事業者の TAOKE ENERGY で検索した行。「JALCO」は一覧の検索で 0 件なので出ない）。
  - 5 本とも「関連プロジェクト」の見出しは 0。
- 全部のニュースのページ（build の出力の HTML・`.next/server/app/news/*.html` の **1,264 ページ**）:
  - 「関連プロジェクト」の見出し: **0**（置き換えた）。
  - 「蓄電所一覧で見る」の枠が在るページ **777**・蓄電所の行が 1 つ以上のページ **203**（行の延べ 240）・検索の行が 1 つ以上のページ **764**。
  - よく出る検索の語: パワーエックス 91・日本蓄電池 81・サンヴィレッジ 38・デジタルグリッド 32・TAOKE ENERGY 29・東京センチュリー 28・大阪ガス 28・リミックスポイント 27・東京ガス 23・しろくま電力 20・伊藤忠商事 18・テス・エンジニアリング 17。
  - **蓄電所の行のリンク先（`/projects/…`）が build の出力に在るか: 42 種類（延べ 51）が build の出力に無かった**（便は「無いリンク 0」）。調べた結果、リンク切れではない:
    - 原因はローカルの build の出力のほう。microCMS の projects は 453 件、build の出力の `/projects/*.html` は 367 件で、**microCMS にあって build に無い 86 件は、どれも新しく足した行**（`oita-hiji-bess`・`pacifico-nasushiobara-bess`・`au-re-west-*`・`hexa-*` など。`getAllProjectSlugs` は全件を返す作りなので、ローカルの fetch のキャッシュ〔#116〕に古い slug の一覧が残っている）。42 種類は 42 種類ともこの 86 件の中。
    - `projects/[slug]` は `generateStaticParams` に無い slug も求めに応じて作る（dynamicParams の既定・revalidate 600）。**42 種類を `next start` で 1 本ずつ（1 秒おき）開いて、42 本とも 200**・題名（h1）も行の名前どおり（例: `buddynet-fujinomiya-bess`＝日進LRD蓄電所・`buddynet-saku-bess`＝長野5号蓄電所）。404 は 0。
    - 42 種類のうち `mufg-trust-yonezawa-bess`・`mufg-trust-yufu-bess` は、当てる前の本番の「関連プロジェクト」でもリンクしていたページ。
    - このため commit を止めずに進めた。便の 5 の 3 の「無いリンク 0」は、build の出力のファイルの有る無しでは満たさず、ページの 200 で確かめた（申告）。
- 検索の行の件数と、リンク先の一覧の件数（3 つ・`next start` の `/projects?q=…` を内蔵ブラウザで開いて、画面の「該当 ○ 件」を読んだ）: 3 つとも同じ。

| 検索の語 | 記事の行 | `/projects?q=…` の画面 |
|---|---|---|
| オリックス（orix の記事） | 2 件・出力の合計 182.0 MW（2 件） | 該当 2 件（全 316 件中）｜合計出力 182.0 MW（2 件分） |
| TAOKE ENERGY（JALCO の記事） | 18 件・35.1 MW（18 件） | 該当 18 件（全 316 件中）｜合計出力 35.1 MW（18 件分） |
| 日本蓄電池（`nc-omura-kamisuwa-setti-2026-12`） | 27 件・51.7 MW（出力の分かる 26 件） | 該当 27 件（全 316 件中）｜合計出力 51.7 MW（26 件分） |

- 幅 390px（内蔵ブラウザ・orix と powerx の記事）: 「蓄電所一覧で見る」の枠は左右とも画面の中（24〜366px）・枠の中で画面の右をはみ出す要素 0。コンソールの誤り 0。
  - **ページ全体には横のはみ出しが在る**（orix 591px・powerx 461px／画面 390px）。原因は、記事の下の「出典」の欄に URL をそのまま文字で出しているリンク（`https://www.orix.co.jp/…`・`https://prtimes.jp/…`）が折り返さないこと。この便では触っていない作り（`src/app/news/[slug]/page.tsx` の `{news.sourceUrl}`・差分に変更なし）で、前からあるもの。直していない（ユウへ: 出典の URL に折り返しの CSS を足す小さな直しの候補）。

## (2) 何を直したか
1. 記事の下の「関連プロジェクト」（一覧の名前の全部が本文にそのまま出てくるときだけ出ていた）を、「蓄電所一覧で見る」に広げた（`src/app/news/[slug]/page.tsx`・`src/lib/news-projects.ts`・`src/lib/microcms.ts` の `getAllProjectsLite`）。
   - **蓄電所の行**: 一覧の名前からかっこを外した「芯」（「米原湖東蓄電所」）が、題名・導入文・本文に出てくる蓄電所。3 件まで。名前の下に、都道府県と市町村・出力／容量・状態（蓄電所一覧の値）。
     - 説明の形の名前（「岐阜県可児市の系統用蓄電所」など）と 5 文字より短い名前は使わない。
     - 名前のすぐ前が漢字・カタカナ・英数字なら当てない（「JAPEX苫小牧蓄電所」に、レノバの「苫小牧蓄電所」を当てない）。
     - 同じ名前の蓄電所が 2 つ以上あるときは、事業者の名前も記事にあるものだけ。1 つに決まらなければ当てない。
     - 6 文字以下の名前（「松山蓄電所」など）は、事業者の名前・市町村・出力か容量の数字のどれかも記事にあるときだけ。
   - **検索の行**: 記事を出した会社（出典の名前）と、本文に出てくる事業者の名前で蓄電所一覧を検索したときの件数と、出力の合計。2 行まで。0 件の会社は出さない。
     数え方は蓄電所一覧の検索（`matchKeyword`）と同じなので、リンク先（`/projects?q=…`）に出る行の数と同じになる。件数は手で書いていない。
   - JSON-LD の mentions の蓄電所も、この枠に出したものに合わせた。
2. 蓄電所の軽い一覧（slug・名前・状態・都道府県・市町村・出力・容量・事業者・EPC・運転開始）を、プロセスの中で 1 回だけ取る（一覧から外したものは入れない＝/projects と同じ集合）。取れなかったときは、これまでの「関連プロジェクト」の中身をそのまま出す。
3. 試験 `scripts/verify-news-projects.ts`（`npm run verify:news-projects`・prebuild に足した・46 件）。

更新履歴（site-history）には足していない（新しいページ・データベース・道具ではない）。

## (3) ユウが確かめたこと（2026-12-25）
- `npm run verify:news-projects`: OK（46 件）。`npm run verify:news-related`: OK（69 件）。変えたファイルの型の誤りは無い。
- 12/25 の本番の /news の 1,255 本（題名・導入文・出典の名前）と、/projects の 316 行で下読みした:
  名前で蓄電所が当たった記事 124 本・検索の行が出る記事 144 本・どちらかが出る記事 218 本（本番は本文も見るので、これより増える）。
  8 文字以下の名前で当たった 41 組は全部見た（別の蓄電所に当たったものは無い）。6 文字以下の名前で、ほかに合うものが無くて落とした 13 組も見た（正しい組も落ちるが、当てすぎない側に倒している）。
- 枠の見た目は、サイトの CSS を読み込んだ静的な HTML で、幅 1,200px と 390px で見た（横のはみ出し 0）。**本物のページは手元で出せない**（microCMS を読めない）ので、CC の build と本番で確かめる。

## (4) 本番（CC が書く）

- 照合（14:15:35〜14:16:01・素の URL・1 本ずつ 5 秒あけ・1 回だけ・403 の challenge は出なかった）。5 本とも 200・x-vercel-cache **PRERENDER・age 0**（公開〔14:15:07〕の後。STALE は無い）。中身はローカルと全部同じ:

| 記事 | 「蓄電所一覧で見る」 |
|---|---|
| `orix-maibara-koto-134mw-unten-2026-11` | 在る。米沢蓄電所（山形県米沢市・75 MW／309 MWh・建設中）・由布蓄電所（大分県由布市・70 MW／280 MWh・建設中）・**米原湖東蓄電所（オリックス・東芝プラント）（滋賀県米原市・134 MW／548 MWh・稼働中）→ `/projects/orix-maibara`**・「蓄電所一覧を「オリックス」で検索」2 件・出力の合計 182.0 MW。JSON-LD の mentions に `orix-maibara` ほか 2 |
| `powerx-banpu-aizuwakamatsu-delivery-2026-12` | 在る。**会津若松蓄電所（バンプージャパン）（福島県会津若松市・26 MW／109.6 MWh・建設中）→ `/projects/banpu-fukushima-bess`**・「パワーエックス」1 件・2.0 MW |
| `hexa-bibai-kumamoto-pf-aurora-2026-12` | 無い |
| `birdman-sakaiminato-primary-entry-2026-12` | 無い |
| `jalco-narita-shinsui-enki-2026-11` | 在る。「TAOKE ENERGY」18 件・35.1 MW だけ |

- 5 本とも「関連プロジェクト」の見出しは 0。
- ローカルの build の出力に無かった行のリンク先（(1) の 42 種類）のうち 3 つを本番で開いた（`buddynet-fujinomiya-bess`・`nc-karatsu-hamatama-bess`・`mufg-trust-yonezawa-bess`・5 秒おき）: 3 つとも **200・PRERENDER**＝本番の build では作られている。ローカルだけの古い slug の一覧（#116）だったことの裏づけ。
- IndexNow: `reports/news-pages-fix-2-2026-12.indexnow-urls.txt` の 2 URL（orix・powerx）。dry run（2 件・本番の鍵のファイル 200 一致・鍵 `605d…`）→ `--apply`（14:16:41）→ **1〜2 件目 HTTP 200（受理）**。1 回だけ。記録 `reports/news-pages-fix-2-2026-12.indexnow.json`（鍵は記録に無い）。

### 申告
- 停止条件の操作 0（rm 系・push --force・.env の表示 0。`.env.local` は読み込みだけ）。microCMS の書き込み 0（GET は build と、projects の slug の一覧の照合 1 回）。
- 便の 5 の 3 の「蓄電所の行のリンク先が、どれも build の出力に在るページであること（無いリンク 0）」は、build の出力のファイルでは 42 種類が無かった。ページを開いて 42 本とも 200（ローカル）・3 本は本番でも 200 を確かめ、リンク切れではないと判断して commit を止めなかった（(1) に経緯）。
- `getAllProjectsLite`（ニュースの詳細ページが新しく読む projects の軽い一覧）: プロセスの中で 1 回・100 件ずつ（453 件＝5 ページ）。projects の publishedAt は 453 件で重複 0（12/25 の GET）なので、`orders: '-publishedAt'` だけのページングで境目の重複・欠落は起きない（#124）。すでに同じ作りの `getLinkableTargets` と同じ負荷の型で、鉄則 #4 の目安より十分に小さい。
- 幅 390px でページ全体が横にはみ出すのは、出典の URL の文字（前からの作り・この便で触っていない）。(1) に書いた。
- 一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\np1225\p2\`: `local\`・`prod\`・`deadchk\`〔42 本の HTML〕・`build.log`・`typecheck.log`・`chk_p2.py`・`scan_p2.py`・`scan_p2.txt`・`projects_slugs.json`・`built_projects.txt`・`missing_built.txt`・`dead_targets.txt`・`deadchk.log`・`deploy2.log`）にだけ作った。消していない。
- `_QUEUE.md` の 224 行を DONE にした。30 分後の本番の確かめはユウ。CC は 1 回見て終えた。

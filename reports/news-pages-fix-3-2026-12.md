# ニュースのページの直し便・その 3 — 小さな直し 3 つ（2026-12-25 夕 起草・ユウ）

その 1・その 2（12/25 に公開）の後で分かったことの手当て。コードの直し 2 つと、microCMS の PATCH 1 件（news 1 件の出典の URL）。

## (0) 実行の記録（CC が書く）
- いま読んでいる便のファイルの絶対パス: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\ニュースのページの直し便_その3_Claude_Code投入_2026-12-25起草_ユウ.md`（sha256 の先頭 16 桁 `7d178920c4e72b26`＝キューと同じ）
- 開始の時刻（JST）と main の HEAD: 2026-12-25 17:45:37・`560f3d4`（＝origin/main）
- 差分の sha256 の先頭 16 桁: `606d450c9c33aff3`（便と同じ）。`git apply --check` ok → 当てた（8 ファイル・362 行足し・8 行削り）
- ほかのプロジェクトの build: 開始の時に、別のプロジェクト（eic-data-web）の build が 17:43 から走っていた。当てるところまで進め、bess-net の build はそれが終わるのを待ってから始めた（下の (1)）。
- commit:
- Vercel の success の時刻（コード）:
- PATCH の時刻と、その後の Vercel の success の時刻:

## (1) build と確かめ（CC が書く）
- `npm run build`（prebuild の `[verify:news-projects]`）・`npm run type-check`・`npm run verify:patch-news-source-url`:
  - build: 17:53:09〜18:04:02・BUILD EXIT 0・5,723 ページ。`.env.local` はシェルに読み込むだけ・`NEXT_PUBLIC_GA_ID=G-TEST000000`。prebuild は全部 ok（ログに `[verify:news-related] OK（69 件）`・`[verify:news-projects] OK（48 件）`）。WARN の行は 0。
  - `npm run type-check`: exit 0。`npm run verify:patch-news-source-url`: `OK（24 件）`。`--check-only`: `ok 形の検査`（1 件）。
- ローカルの記事（便の 5 の 3）（`next start`・素の curl）:
  - `/news/orix-maibara-koto-134mw-unten-2026-11`: 「蓄電所一覧で見る」の蓄電所の行は 1 番目 `/projects/orix-maibara`（米原湖東蓄電所〔オリックス・東芝プラント〕・滋賀県米原市・134 MW／548 MWh・稼働中）、2 番目 `/projects/kepco-orix-kinokawa`（紀の川蓄電所〔オリックス・関西電力〕・和歌山県紀の川市・48 MW／113 MWh・稼働中）、3 番目 `/projects/mufg-trust-yufu-bess`（由布蓄電所・大分県由布市・70 MW／280 MWh・建設中）。米沢は出ない（便の見込みどおり）。検索の行「オリックス」は 2 件・出力の合計 182.0 MW（その 2 と同じ）。
    - その 2 のときは 米沢 → 由布 → 米原湖東 だった。
    - 記事の JSON-LD の mentions の `/projects/` も枠の行に合わせて変わる（その 2 の作りで、枠の行から作っている）: 前 `mufg-trust-yonezawa-bess`・`mufg-trust-yufu-bess`・`orix-maibara` → 後 `kepco-orix-kinokawa`・`mufg-trust-yufu-bess`・`orix-maibara`。
  - `/news/powerx-banpu-aizuwakamatsu-delivery-2026-12`: 前と同じ（会津若松蓄電所〔バンプージャパン〕・26 MW／109.6 MWh の 1 行と「パワーエックス」1 件・2.0 MW）。hexa・Birdman（一次調整力）は枠なし、JALCO は「TAOKE ENERGY」18 件だけ（どれもその 2 と同じ）。
  - 全部のニュースのページ（build の出力 1,264 本）: 枠の在るページ 777・蓄電所の行が 1 つ以上 203（行の延べ 240）・検索の行が 1 つ以上 764。その 2 の 777・203・240・764 と全部同じ（変わったのは並びと、4 つ以上当たる記事でどれが 3 つに入るか）。「関連プロジェクト」の見出し 0。
  - 蓄電所の行のリンク先: orix の記事の 3 行（orix-maibara・kepco-orix-kinokawa・mufg-trust-yufu-bess）は `next start` で 3 本とも 200。build の出力に無いリンク先は 41 種類（その 2 は 42）で、ローカルの build の projects の slug の一覧が古いため（#116・その 2 の報告と同じ）。
- 幅 390px の横のはみ出し（内蔵ブラウザ・`next start`）:
  - orix の記事・powerx の記事・解説 `/explainer/ltdc-3rd-auction-ccs-ldes`（出典の URL が解説の中でいちばん長い 162 字）: 3 本とも scrollWidth＝clientWidth＝390（はみ出し 0）。出典の欄の `overflow-wrap` は `anywhere`。
    - 解説の中の表（TABLE）は 390px より広いが、ページ全体の横幅は 390 のまま（表の側で収まっている。本便の外）。
  - 幅 1,200px: 3 本とも、出典の欄の高さが規則の有り・無しで同じ（解説 383px・ニュース 26px＝URL が 1 行に収まる所では折り返しが起きない）。見た目は前と同じ。
- PATCH（dry run の表示・--apply の表示・読み戻し）:

## (2) 何を直したか
1. **「蓄電所一覧で見る」の並び**（`src/lib/news-projects.ts`）: 記事に出てくる順（題名 → 導入文 → 本文）に並べる。
   - 前: これまでの「関連プロジェクト」（一覧の名前の全部が本文に出てくるもの）を先頭に置いていた。オリックスの米原湖東蓄電所の記事で、本文の終わりに名前が出るだけの米沢・由布が先になり、記事の主題の米原湖東が 3 番目だった（その 2 の報告）。
   - 後: 名前で当たったものと合わせて、出てくる位置の順。位置が分からないものは後ろ。3 件まで、は同じ。
2. **出典の URL の折り返し**（`src/app/globals.css`）: 出典の欄（`.article-sources`）に URL をそのまま文字で出しているので、長い URL が折り返さず、幅 390px でページ全体が横にはみ出していた（その 2 の報告: orix 591px・powerx 461px）。URL の途中でも折り返すようにした。ニュース・お知らせ・解説・低圧のページの出典の欄に効く。
3. **出典のリンク切れ 1 件**（microCMS の PATCH・`scripts/patch-news-source-url.ts`〔新しい道具〕）:
   - `birdman-sakaiminato-bess-unten-2026-07` の出典と本文の関連リンクが TDnet の PDF で、約 1 か月で消えるため 404 になっていた。
   - 東証の上場会社情報サービス（JPX）にある同じ PDF（同じ番号）に替える。送る欄は sourceUrl と body（URL の所だけ）。
4. 試験: `verify:news-projects` 46 → 48 件、`scripts/verify-patch-news-source-url.ts`（新・24 件。prebuild には入れていない）。

訂正履歴・更新履歴には足していない（記事の文は変えていない／新しいページではない）。

## (3) ユウが確かめたこと（2026-12-25）
- `npm run verify:news-projects`: OK（48 件）。`verify:news-related`: OK（69 件）。`verify:patch-news-source-url`: OK（24 件）。変えたファイルの型の誤りは無い。差分は `560f3d4` に当たる。
- 出典の折り返し: サイトの CSS を読み込んだ静的な HTML で、幅 390px の横幅が 627px → 390px（直す前 → 後）。1,200px は変わらない。
- 差し替え先の PDF: 12/25 16:52 に PC から素の curl で、TDnet の URL＝404、JPX の URL＝200（668,114 バイト・sha256 の先頭 16 桁 `aee69d4881975ea4`）。文字にして読み、Birdman の 2026年7月2日「系統用蓄電池設備の完工及び運用開始に関するお知らせ」（1,999.9kW・8,128kWh・7月1日・7月4日）であることを確かめた。
- 本番の記事（12/25 11:50 に取ったもの）では、TDnet の URL は本文の関連リンクに 1 か所と、出典の欄。
- **microCMS は手元で読めない**ので、PATCH の道具は、にせの取得先での試験（24 件）まで。本物は CC の dry run で確かめる。

## (4) 本番（CC が書く）

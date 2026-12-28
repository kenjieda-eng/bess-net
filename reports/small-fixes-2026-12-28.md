# 小さな直し便 12/28 — ニュース 2 本のリンク・千歳の行の名前・コードの直し 2 つ（2026-12-28・CC・`_QUEUE.md` 238 行）

microCMS の書込は、道具（`scripts/patch-text-replace.ts`）を通した **PATCH 4 回だけ**（news の body 2・projects の 1 行の name と body）。POST・PUT・DELETE 0。手で足した PATCH 0。IndexNow は送っていない（新しいページが無い・便の 4 の 7）。

## ■0 申告と commit・Vercel

- 読んだ便ファイル: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\小さな直し便_リンク2本と千歳の名前とコード2つ_Claude_Code投入_2026-12-28起草_ユウ.md`
  - 12,468 バイト・最終更新 2026-12-28 18:58・sha256 の先頭 16 桁 `435155d2fbea40b5`（`_QUEUE.md` と一致）。
- 差分: 同じフォルダの `小さな直し便_差分_2026-12-28_ユウ.patch`・40,402 バイト・sha256 の先頭 16 桁 **`9e80ad3bb0b5fb64`**（便の値と一致）。
- GO: `_QUEUE.md` 238 行（READY: 12/28 20:27 → GO: 12/28 21:09・EDAさん「GOしてください」＝PATCH 4 回の事前承認を含む）。
- 実行開始: **2026-12-28 21:14:47 JST**・main の HEAD **`26001b2`**（237 行の報告の commit）。他の GO 便とは同時に走らせていない。webhook は止めていない（4 回＝20 件以下）。
- `git apply --check` は `26001b2` に当たった（便の 2 の「main `b59247a` に当たる」から 237 行の commit 1 本ぶん進んでいたが、当たる範囲は重ならない）→ 当てた（10 ファイル・+431／−27）。
- #127: 書込の対象の本番の URL（ニュース 2 本・`/projects/pr-daigas-hokkaido`）は、PATCH の前に開いていない。前の値は microCMS の GET（読むだけ・全欄）で保存した。
- **commit `2f76bfe`**（21:32:04・10 ファイルを名前で指定して add。`src/data/substations/*.json`・`alias-expansion-report.json` は入れていない）→ push → **Vercel `3FgYBu` success 21:40:09**（開始 21:32:10）。
- PATCH（21:40:38〜21:40:41）で走った webhook の build は **4 本**（21:40:49 に 2 本・21:40:52・21:40:53。4 本とも最後の PATCH より後に始まった）。**最初の `5mer3Q` が success 21:59:42**（19 分）で、本番はこの build（`/build-info.json` の builtAt 21:50:06）。**ほかの 3 本は今回は自動で取り消されず、1 本ずつ順に build している**（22:03 の `vercel ls` で Building 1・Queued 2）。3 本とも同じ commit・同じ PATCH の後の data なので、終われば同じ中身で本番を置き換える。報告の時点の状態は ■4 の末尾。

## ■1 ローカルの確かめ

- `.env.local` をシェルに読み込み（値は表示していない）→
  - `npm run verify:patch-text-replace`: **ok 46 件**。
  - `npx tsx scripts/patch-text-replace.ts reports/small-fixes-2026-12-28.items.json --check-only`: **4 件・ok 形の検査**。
  - `npm run verify:news-projects` **OK（67 件）**・`verify:news-related` **OK（69 件）**・`verify:corrections` **ok**（記録 713 件）。
- `npm run build`（21:20:29〜21:26:42・**BUILD EXIT 0**・ダミーの GA の ID）: prebuild は全部 ok・ログに **`[verify:news-projects] OK（67 件）`**・**`[verify:balancing-rules] ok`**・`[verify:news-related] OK（69 件）`・fetch failed 0。
- `npm run type-check`: **EXIT 0**（手元に生成物がそろっているので誤り 0。ユウの 28 件は手元に無い生成物の JSON の分）。
- build の出力（`.next/server/app/…html`・`<!-- -->` を剥がし、script・style を除いた見える文で数えた）:
  - `/tracker/balancing-rules`: 「需給調整市場の上限価格は10円に：下がった理由と蓄電所の収入」**4 回**・「一次調整力（FCR）とは？10秒以内に応じるしくみと条件」**1 回**・古い題名「需給調整市場の上限価格が10円に ── 「19.51円→15円→10円」の3年間と、蓄電池収益への意味」**0 回**（頭の「上限価格が10円に ──」も 0）。
  - `/news/bluesky-energy-4sites-unten-2026-08`: 「蓄電所一覧で見る」の 3 件が **`bluesky-himeji-bess`・`bluesky-osaki-bess`・`bluesky-miyaki-bess`**（前は 3 件目が `bluesky-nakatsu-bess`）＋検索の行 2（前と同じ）。
  - `/news/hexa-bibai-kumamoto-pf-aurora-2026-12`: `hexa-bibai-bess`・`hexa-kumamoto-bess`（**前と同じ**）。`/news/orix-maibara-koto-134mw-unten-2026-11`: `orix-maibara`・`kepco-orix-kinokawa`・`mufg-trust-yufu-bess`＋検索の行 1（**前と同じ**・12/27 の報告と同じ）。
  - 全部のニュースのページ（12/27 の数え方 `count_box.py` の写し）: 「前」は当てる前のコードの build（同じ日 15:44 の build＝236 行の便）。

    | | 12/27 の報告 | 前（15:44 の build） | 後（本便の build） |
    |---|---|---|---|
    | ニュースのページ | 1,279 | 1,279 | 1,279 |
    | 枠が在るページ | 802 | 802 | 802 |
    | 蓄電所の行が 1 つ以上のページ | **259**（延べ 322） | 259（延べ 322） | **259**（延べ 322） |
    | 検索の行が 1 つ以上のページ | 780 | 780 | 780 |

    - **行が変わったページは 1 つだけ**＝`bluesky-energy-4sites-unten-2026-08`（中津 → みやき町）。並びだけ変わったページ 0。
    - 申告: ローカルの build の出力のニュースは 1,279 ページで、237 行の便で足した 12/28 の 6 本が入っていない（ローカルの fetch のキャッシュに古い一覧が残る形・12/27 の報告と同じ・#116）。前と後は同じ 1,279 ページで比べた。
  - `/corrections`: 「2026年11月24日・訂正・案件 **上長都蓄電所（上長都ひかり蓄電）** 直す前: 名称を「北海道千歳市の系統用蓄電池」…」＝新しい名前 1 回・古い名前 0 回（記録の中身は変えていない）。
  - PATCH の前なので、ニュース 2 本の build の出力には古い解説へのリンクが 1 つずつ・`/projects/pr-daigas-hokkaido` の h1 は古い名前のまま（想定どおり）。

## ■2 `--titles` の結果

- `npx tsx scripts/verify-balancing-rules.ts --titles`（21:27 ごろ・microCMS を読むだけ）: **`--titles: 9 本のうち、いまの題名と同じ 9`**・`ok 生成一致・裁定 R1〜R7・…`・EXIT 0。違う題名 0。

## ■3 microCMS（PATCH 4 回）

- 前の値: 3 件を全欄 GET して保存（21:20:49・読むだけ）。

  | API / slug | id | revisedAt（前） | 欄の数 |
  |---|---|---|---|
  | news / `hirasol-izumizaki-negaposi-3800kw-2026-09` | `rzad_9pkoify` | 2026-09-25T01:53:03.989Z | 14 |
  | news / `news-weekly-2026-09-w4` | `c5mye_vjj` | 2026-09-25T01:54:09.041Z | 13 |
  | projects / `pr-daigas-hokkaido` | `b887sl9rvlx` | 2026-11-24T11:46:58.133Z | 20 |

  - news の body は richEditor（9/25 の POST の見出しの id `hw4-01`… が `he9f58fccac`… になっている）。週次の本文の見出しは 6 つ。10/9 の用語集の便で「文を変えなかった見出しの id は不変」だったので、段落の中の URL だけを替える今回は読み戻しが送った値と一致すると見て進めた（結果は一致）。
- **dry run**（21:40:28）: 4 件とも「1 か所を置き換える」・**HOLD 0**。欄の長さ: ニュース 2 本 **1,111 → 1,117**・**2,828 → 2,834**（+6）、千歳の name **20 → 16**・body **621 → 617**（−4）＝便の見込みどおり。
- **`--apply`**（21:40:35〜21:40:42）: **計 書いた 4・skip 0・HOLD 0**、4 件とも「書いた・読み戻し ok」。

  | 件 | revisedAt（後） |
  |---|---|
  | news `rzad_9pkoify`（body） | 2026-12-28T12:40:38.993Z |
  | news `c5mye_vjj`（body） | 2026-12-28T12:40:40.093Z |
  | projects `b887sl9rvlx`（name） | 2026-12-28T12:40:40.970Z |
  | projects `b887sl9rvlx`（body） | 2026-12-28T12:40:41.792Z |

- **もう一度 dry run**: **skip 4**（4 件とも「もう直っている」）・書いた 0・HOLD 0。
- 後の値の全欄 GET と、前の値との突き合わせ（#106）: 変わった欄は、ニュース 2 本が **body・revisedAt・updatedAt だけ**、千歳の行が **name・body・revisedAt・updatedAt だけ**。body と name は「前の値の中の 1 か所を置き換えたもの」と **1 文字も違わない**。古い URL 0・新しい URL 1（ニュース 2 本）、古い名前 0・新しい名前 1（name・body）。週次の見出しの id 6 つは前と同じ。

## ■4 本番の確かめ

- `5mer3Q` の success（21:59:42）の後、素の URL で 1 本 1 回・5 秒おき（22:03:27〜22:04:03）。7 本とも **200**。`<!-- -->` を剥がし、script・style を除いた見える文で数えた。

  | ページ | x-vercel-cache・age | 結果 |
  |---|---|---|
  | `/news/hirasol-izumizaki-negaposi-3800kw-2026-09` | PRERENDER・0 | 本文に `/explainer/balancing-price-cap-10yen-explainer` へのリンク **1**・`/explainer/balancing-market-cap-cut-2026` へのリンク **0**。h1＝title。本文の段落 **5/5** が本番の文に在る |
  | `/news/news-weekly-2026-09-w4` | PRERENDER・0 | 新しいリンク **1**・古い **0**。h1＝title。段落・見出し **14/14** が在る |
  | `/projects/pr-daigas-hokkaido` | PRERENDER・0 | h1「**上長都蓄電所（上長都ひかり蓄電）**」・本文の先頭の太字も同じ（1 回）・古い名前 0。25 MW・50 MWh・2027年1月（それぞれ 2 回）・出典の URL（`…/mec250616_chitose.pdf`）は前と同じ。本文の段落 **3/3** が在る |
  | `/projects` | HIT・181 | 「上長都蓄電所（上長都ひかり蓄電）」**1**・古い名前 **0**。**322 掲載件数・3,524.8 MW（299 件分）・11,893.9 MWh（283 件分）**＝前と同じ（前は 21:51:38 に 1 回取った値＝PATCH の前の deploy `3FgYBu` の本番・PRERENDER・age 0。そのときは古い名前 1・新しい名前 0。状態の内訳 稼働中 172・建設中 54・計画中 89・その他 7） |
  | `/tracker/balancing-rules` | PRERENDER・0 | 新しい題名 2 つ（4 回・1 回）・古い題名 0（ローカルと同じ） |
  | `/news/bluesky-energy-4sites-unten-2026-08` | PRERENDER・0 | `bluesky-himeji-bess`・`bluesky-osaki-bess`・`bluesky-miyaki-bess`（ローカルと同じ） |
  | `/corrections` | PRERENDER・0 | 「2026年11月24日・訂正・案件 上長都蓄電所（上長都ひかり蓄電）」在る・古い名前 0 |

  - 申告: 段落の照合は、はじめ「タグを空白に替えて比べる」形で 3 ページが NG（5 中 3・14 中 8・3 中 1）と出た。本番の本文は用語集の語に自動でリンクが付くため、タグを除いたときの空白の入り方が microCMS の値と違うことによるもので、**保存した同じ HTML を取り直さずに、空白を全部除いて比べ直すと 5/5・14/14・3/3**。中身の違いではない。
  - `/projects` の 1 回目の「前」の取得は、書込の後・新しい deploy の前（#127 の「書込前に開かない」には当たらない。中身は PATCH の前の build）。
- webhook の build の残り 3 本: 報告の時点（22:0x）で `YP3quN`・`G2QD7C`・`2Y6hv7` は pending（1 本が Building・2 本が Queued）。同じ commit `2f76bfe` で、3 本とも最後の PATCH の後に始まっているので、終わっても中身は同じ。本番の確かめは上の `5mer3Q` の本番で行った。
  - 追記（22:07）: `YP3quN`・`G2QD7C` は 22:07:02 に「Canceled from the Vercel Dashboard」（いつもの間の build の取り消し）、**最後に始まった `2Y6hv7` が success 22:07:03**。本番を取り直してはいない（同じ commit・同じ data）。

## ■5 一時物の申告（消していない）

scratchpad の `fx1228\` にだけ作った: 数えた道具（`count_box.py`・`box4.py` は 12/27 の `ns1227\` の写し・`check_local.py`・`prod_check.py`・`para_recheck.py`・`get_records.ts`）、前と後の数（`before.json`・`after.json`・`after.txt`・`local-check.txt`）、microCMS の前と後の全欄（`before-records.json`・`after-records.json`）、道具の出力（`dry1.txt`・`apply.txt`・`dry2.txt`・`apply-start-utc.txt`）、build のログ（`build.log`・`build-times.txt`・`typecheck.txt`・`titles.txt`）、deploy の待ち（`deploy1.log`・`deploy2.log`）、本番の取得物（`prod\`・`prod-before\`・`prod.txt`）、commit メッセージ（`msg1.txt`）。リポジトリの中に一時物は作っていない。

30 分後の確かめはユウ（CC は待たない）。

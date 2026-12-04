# 週次ニュース便 12/4 — ニュース 7 件 POST 報告（2026-12-04・CC・`_QUEUE.md` 160 行）

microCMS 書込は **news の POST 7 件だけ**（PATCH・DELETE・PUT 0）。projects・policy-events・events への書込 0。

## ■0 申告

- 読んだ便ファイル: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\週次ニュース便_2026-12-04_ニュース7件_Claude_Code投入_ユウ.md`
  - 20,610 バイト・sha256 の先頭 16 桁 `bee150bef0319566`（`_QUEUE.md` と一致）
- GO: `_QUEUE.md` 160 行（GO: ユウ 12/04 15:18・EDAさん 15:18「両方OK」）。便のとおり、12/2 の便ファイル（ニュース 4 件）と 12/4 15:04 の便ファイル（ニュース 3 件）・その JSON は使っていない。
- 実行開始: **2026-12-04 15:25 JST**・main の HEAD **`f5433cf`**
- 入力 JSON: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\news-import-2026-12-04_週次ニュース便7件_12-02下書きを含む_原文照合済み_ユウ.json`
  - 13,559 バイト・sha256 の先頭 16 桁 **`1d6b4cf8cf9321a1`**（便の値と一致）。
  - `scripts/news-import-2026-12-04.json` にコピーして使った（コピーの sha256 も同じ）。値は変えていない（原本も変更なし）。
- 他の GO 便（161 行の projects）とは同時に走らせていない（161 行はこの報告の後に着手）。webhook は止めていない（7 件＝20 件以下）。
- #127: 新規 7 slug の本番 URL は POST の前に開いていない（重複確認は microCMS の GET）。

## ■1 ニュース POST（7 件）

### 手順と結果

1. **一次の再照合**（POST の直前・15:25:54〜15:26:30）
   - 7 件が使う PR TIMES の個別ページ 9 本（揖斐郡の 2 施設は日本蓄電池 2 本＋リミックスポイント 1 本）を、**素の curl**（`-A` なし）で 1.5 秒あけて取り直した。9 本とも HTTP 200。
   - 一次の更新日時（JSON-LD の dateModified）: 最も新しいのがオーロラ（`000000011.000167879`）の 2026-12-04 03:40:02。9 本ともユウの照合（12/4 15:0x）より前＝その後の改訂なし。
   - 7 件の title・lead・body（URL を除く）に出る日付・数字＋単位・数字の **131 個**と「」の引用を、対応する一次（統合した件は 3 本とも）の本文（script・style を除き NFKC・カンマと空白を除く・異体字セレクタを除く）と機械照合: **NG 0**（152 行と同じ道具 `nw1201\numcheck.py`）。
     - kW／MW を kWh／MWh の中だけで当てない別の照合も 9 個で NG 0。
     - 否定テスト 5 通り（茅野の 1,983kW → 1,938kW・姶良の 11月25日 → 11月26日・ヘキサの 90MW → 95MW・小豆島の 8,226kWh → 8,262kWh・Tekoma の「東京ガス」→「大阪ガス」）で、5 通りとも NG を出した。
   - 便の注意点: ヒラソルの題名は「取得」（「運用開始」0 回・「4MW」1 回＝一次の h1 の合計出力）。姶良の「建設」0 回・「設置」6 回。Tekoma に「各 2MW」の書き方は無い（「各」は「各電力市場」の 1 回だけ）。揖斐郡の「12月1日」4 回・「6か所目」「2027年4月」各 1 回。ヘキサの本文の日付は 2026年12月3日（発表日）だけ＝融資の実行日は書いていない。小豆島の受注の 3 段（昭電テックス・ニシム電子工業・パワーエックス）あり。
2. **重複**（15:27 頃・microCMS の news を全件 GET＝**1,483 件**・`orders=-publishedAt,-createdAt`・id・slug の重複 0）:
   - 7 slug・9 本の一次の URL とも既存 0。「揖斐川」「谷汲」「Tekoma」「美唄」「ハニカム」「茅野」「姶良」「TJグリッド」を題名に含む既存 0。
   - 便が挙げた近いもの 10 本（`cosmo-shodoshima-heisetsu-2026-11`・`hirasol-izumizaki-negaposi-3800kw-2026-09`・`nc-ikeda-yawata-setti-2026-08`・`hexa-oyabe-50mw-2026-10`・`hexa-fukushima-miyagi-merchant-bess-2026-09`・`hexa-tokyo-gas-fukushima-bess-offtake-49mw-2026-07`・`hexa-ltdca-2025-chugoku-tohoku`・`aurora-chronos-japan-launch`・`nc-fuji-obuchi-setti-2026-11`・`nc-karatsu-ochi-juden-2026-11`）を題名で見た。どれも別の出来事か別の設備。
3. **CATEGORY_OVERRIDE** に 7 slug を足した（`scripts/import-news.ts`・経緯コメント「週次ニュース便 12/4（2026-12-04 起草・対象 12/1 00:00〜12/4 12:00 配信）」）。値は各件の `_category` と全部一致することを機械で確かめた（投資 2・技術 1・連系 3・開発計画 1）。
4. **dry run**: ok 7（新規 7・skip 0・err 0）。
5. **パイロット** `--limit 2 --apply`（15:28:24〜35）: ヒラソル（id `izxt97ucz4gj`）・パワーエックス（id `vz1q-at8xkb`）→ GET 照合（title・lead・body・tags・sourceName・sourceUrl・category）全欄一致。
6. **残り 5 件** `--skip 2 --apply`（15:29:00〜16）: ok 5・err 0。news 1,483 → **1,490**。
7. **全 7 件の GET 照合**: 7 件とも全欄一致（`&` の正規化の差も 0）。

| slug | id | category |
|---|---|---|
| hirasol-tj-grid-fund-2sites-2026-12 | izxt97ucz4gj | 投資 |
| powerx-ces-shodoshima-heisetsu-order-2026-12 | vz1q-at8xkb | 技術 |
| nc-chino-miyagawa-juden-2026-12 | 58c5-0j358v | 連系 |
| nc-aira-kajiki-setti-2026-12 | 8blssz1b620 | 開発計画 |
| tekoma-kyushu-2sites-cod-tokyogas-2026-12 | vo2dnqs41yyt | 連系 |
| nc-ikeda-ibigawa-juden-2026-12 | dd7a-3kbo_h6 | 連系 |
| hexa-bibai-kumamoto-pf-aurora-2026-12 | 8cv2so-ielz | 投資 |

- 原稿からの変更: なし（JSON のまま送った）。

## ■2 本番照合（素の URL・script を除いた初期 DOM）

- webhook のビルド: POST 7 件で `f5433cf` に 7 本（15:28:45〜15:29:27 に開始）。15:42:10 に 1 本が公開（ほかは取り消し・または後続）。`/build-info.json` の builtAt **15:34:35**（最後の POST〔15:29:16〕の後に始まったビルド）。待つ間は本番を見に行かず、GitHub の commit の状態だけを 30 秒ごとに見た。
- 照合（15:42:40〜15:43:14・1 本ずつ約 4 秒あけ・1 回だけ・403 の challenge は出なかった）:

| ページ | HTTP・x-vercel-cache・age | 確かめたこと |
|---|---|---|
| `/build-info.json` | 200・PRERENDER・0 | builtAt 2026-12-04T15:34:35+09:00 |
| `/news` | 200・PRERENDER・0 | 「**1237件中**」（12/1 の 1,230 件＋7）・新規 7 件の題名 7/7 が本文に |
| 新規 7 本 `/news/{slug}` | 7 本とも 200・PRERENDER・0 | 7 本とも title に題名・リードが本文に・数字 **58 個**（7 件の title・lead・body の数字）が script の外の本文に全部ある |

## IndexNow

`reports/weekly-news-2026-12-04.indexnow-urls.txt` の 8 URL（新規 7＋`/news`）。dry run（8 件・本番の鍵のファイル 200 一致）→ `--apply`（15:43:4x）→ **1〜8 件目 HTTP 200（受理）**。記録 `reports/weekly-news-2026-12-04.indexnow.json`（鍵は記録に無い）。

## 申告

- 停止条件の操作 0（rm 系・push --force・.env の表示 0。`.env.local` は読み込みだけ）。microCMS は news の POST 7 と GET だけ。
- 一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\wn1204\`: `pr\`〔一次 9 本〕・`prod\`・`map.json`・`extra_checks.py`・`mut_*.json`〔否定テストの写し 5 本〕・`news_all.json`）にだけ作った。消していない。
- `_QUEUE.md` の 160 行を DONE にした。30 分後の本番の確かめはユウ。CC は 1 回見て終えた。

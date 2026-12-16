# 売る前にそろえる書類の便 — 新しいページ /start/sell/documents（コードのみ）の報告（2026-12-16・CC）

_QUEUE.md の 198 行（GO: ユウ 12/16 18:3x・EDAさん 18:33「はいGOしてください」・1 本目）。

## (0) 開始

- 作業の木: `C:\Users\kenji\Documents\GitHub\bess-net`（branch main）
- 開始: 2026-12-16 18:50 JST・HEAD＝origin/main `cdfe417`（便の起草時の `b369476` の後に 196・197 行の dry run の commit 2 本＝`45714e2`・`cdfe417`。どちらも `scripts/experimental/`・`reports/` だけで、差分の 7 ファイルとは重ならない）
- `_QUEUE.md`: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md`（18:34 更新・GO は 198・199・200 の 3 行・上から 1 本目のこの行だけを実行）
- sha256（先頭 16 桁・_QUEUE.md の記載と一致）:
  - 便: `売る前にそろえる書類の便_新しいページ_start_sell_documents_そろえ方と相談の窓口つき_コードのみ_Claude_Code投入_2026-12-16起草_ユウ.md` → `c9fab77dcebb2f4e`
  - 差分: `売る前にそろえる書類の便_差分_2026-12-16_ユウ.patch` → `822653ffa2a2673e`
- `git apply --check`: 7 ファイルとも当たる → `git apply`（18:50）。変わったファイル: 新 `src/app/start/sell/documents/page.tsx`（287 行）・新 `src/data/sell-documents.ts`（60 行）・`src/app/sitemap.ts`・`src/app/start/sell/page.tsx`・`src/app/tools/asset-check/page.tsx`・`src/app/tools/asset-ledger/page.tsx`・`src/data/site-history.ts`。差分に無い変更はしていない。

## (1) build と検査

- `npm run build`（18:50〜18:56 JST・**BUILD EXIT 0**）: `.env.local` を読み込んだ後に GA の ID をダミー（`G-TEST000000`）にして build した（便 §3・本物の GA4 に localhost の表示を入れないため）。prebuild の verify は全部 ok・ログ全体で「WARN」の行は 0。
  - `verify:asset-check` ok（`検査 29078 件`・「設問・採点・前提・一次・禁止語・保存なし」）
  - `verify:site-history` ok（`検査 1037 件・項目 69 件（最新 2026-12-16・0 日前）・ルート 125 本`）
  - ルートの一覧に `○ /start/sell/documents`（静的）
- `npm run type-check`（`tsc --noEmit`・build の後）: **exit 0・誤り 0**。便 §2 の「誤りの組 67」は起草時の木の数で、この木（build の後）では 12/13・12/14 の便と同じく 0。増えた誤りは無い。
- `npm run verify:contact-links`: ok（src の生の URL・UTM の無い href 0）。ビルド後の HTML も `--html .next/server/app` で見た: **5,696 ページ・リンク 6,334 本が全部 UTM つき**・campaign 別に `sell_documents 1`（新しい名・ほかの名は変えていない）。
- `npm run verify:no-301-links:static`: All checks passed。

## (2) ローカルの数（`next start`・ダミーの ID の build・`<script>` を除き `<!-- -->` を剥がした初期 DOM）

| 見たもの | 便 §4-3 の数 | ローカル |
|---|---|---|
| `/start/sell/documents` | 200 | **200** |
| h1 | 「蓄電所を売る前にそろえる書類」 | **同じ** |
| title | （便 §2）「蓄電所を売る前にそろえる書類（8 分野 40 項目の一覧）」 | **同じ**（＋ layout の「 \| 蓄電所ネット」） |
| canonical | `/start/sell/documents` | **`https://bess-net.jp/start/sell/documents`** |
| `id="doc-` | 40 | **40** |
| `id="axis-` | 8 | **8** |
| `data-consult-demand` | 1 | **1** |
| `eic-jp.org/contact` へのリンク（`utm_campaign=sell_documents`） | 1 | **1**（`utm_content=cta`）。ほかにフッターの共通リンク 1（`site_footer`・全ページ共通） |
| `/tools/asset-check#q-` へのリンク | （便 §1 の形） | **40** |
| `/start/sell` の `href="/start/sell/documents"` | 2 | **2** |
| `/tools/asset-check`・`/tools/asset-ledger` の同じリンク | 1・1 | **1・1** |
| `/milestones` の最初の項目 | N12 | **N12**（「「蓄電所を売る前にそろえる書類」を公開」・次が N11「月報の名前を…」） |
| `/sitemap.xml` の `/start/sell/documents` | 1 | **1** |

- 幅 375（内蔵ブラウザの mobile）: `scrollWidth` 375＝`clientWidth` 375・はみ出す要素 0。目で 1 回見た（上の部分・ヘッダー〜「使い方」）。
- 分野の目次の「系統（5）」を押した: `#axis-D` に移り、見出しの上端 224px・固定ヘッダーの下端 197px＝**隠れない**（幅 1024 で目で 1 回）。
- コンソールのエラー 0。

# 計測の便（2026-12-13）— ページの表示は、サイトの中でパス（ページ）が変わったときだけ数える（数え方 B）

**EDAさんへ: Vercel success 2026-12-13 18:20:44 JST（commit `5a8edbc`）。GA4 の設定（「閲覧履歴イベントに基づくページの変更」）を切ってください（手順は便の §3）。切るまでの間は、パスが変わったときに 2 回数えます。**

コードのみ・microCMS の書き込み 0。ユウの差分をそのまま当てた（2 ファイル・うち新しい 1）。GA4 の管理画面は触っていない（設定の切り替えは EDAさん・便の §3）。

## (0) 実行の記録

| 項目 | 値 |
|---|---|
| 便 | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\計測の便_ページの表示はパスが変わったときだけ数える_数え方B_コードのみ_GA4の設定はEDAさん_Claude_Code投入_2026-12-13起草_ユウ.md`（sha256 の先頭 16 桁 `824a1fe493da9101`＝`_QUEUE.md` と一致） |
| 差分 | 同フォルダの `計測の便_数え方B_差分_2026-12-13_ユウ.patch`（3,732 バイト・sha256 の先頭 16 桁 `2a4052a2b16da780`＝便と一致）。`git apply --check` ok → 当てた（新しい `src/components/GaPageView.tsx`・`src/app/layout.tsx`） |
| `_QUEUE.md` | `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\_QUEUE.md` の 192 行（GO: ユウ 12/13 17:3x・EDAさん 17:36「Goです」）。2 本目＝191 行が DONE になってから着手 |
| 開始 | 2026-12-13 18:05 JST・HEAD `ee15df8`（191 行の報告）。便は origin/main `685d99c` に当たると書いているが、191 行の commit（`2c3809e`・`ee15df8`）は本便の 2 ファイルを触っていない＝`ee15df8` でも `git apply --check` ok |
| 停止条件 | rm 系 0・push --force 0・.env 表示 0（読み込みのみ・GA の ID の値も表示していない）・microCMS の書き込み 0・差分に無い変更 0・GA4 の管理画面は触っていない・本番の GA4 に確かめの操作を入れていない・191 行と同時に走らせていない |

## (1) build と検査

- 変えたファイル: 差分のとおり 2 ファイル（新しい `src/components/GaPageView.tsx`・`src/app/layout.tsx` に import 1 行と `{gaId && <GaPageView />}`〔説明のコメント 1 行つき〕）。
- `npm run build`（**`BUILD EXIT 0`**・18:06〜18:09 JST）: `.env.local` を読み込んだ**後**に、シェルで `NEXT_PUBLIC_GA_MEASUREMENT_ID=G-TEST000000` を付け直して build した（`.env.local` にも同じ名前の値があるため、読み込みの前に付けると本物の値で上書きされる）。prebuild の verify は全部 ok・ログ全体で「WARN」の行は 0。`verify:eic-license`・`verify:no-301-links:static`（All checks passed）・`verify:source-names:src`（台帳に無い資料名 0 種）・`verify:contact-links`・`verify:next-step`・`verify:corrections`・`verify:site-history` ok。
  - 作った HTML（`.next/server/app/projects.html`）の GA の ID は `G-TEST000000` だけ（`gtag('config', …)` で他の ID は 0 本）。本物の ID の値は表示していない。
  - ルートの一覧: 127 本の ○／●／ƒ の別が、191 行の build（GA の部品の前）と同じ。`/projects`・`/subsidies` は ○（静的）のまま。
  - 部品の JS: `page_referrer` の文字を含む chunk が 1 本。
- `npx tsc --noEmit`（build の後）: **exit 0・誤り 0 件**（便の「誤りの組 67」は生成物の無い手元の木の数）。

## (2) ローカルの dataLayer と本番

### ローカル（`next start`・ダミーの ID の build・内蔵ブラウザで `window.dataLayer` を読んだ）

数えたのは `e[0]==='event' && e[1]==='page_view'` の数。`config` は どの段でも 1（`G-TEST000000`）。

**通し 1（便の手順のとおり・「#」を含む）**

| 段 | 操作 | URL（操作の後） | page_view の数 | 送った中身 |
|---|---|---|---|---|
| 1 | `/projects` を開く | `/projects` | 0 | — |
| 2 | 絞り込み 1（地域＝北海道） | `/projects?pref=北海道` | 0 | — |
| 3 | 絞り込み 2（年＝2026） | `/projects?pref=北海道&year=2026` | 0 | — |
| 3' | 「条件をクリア」（「表へ移動」は絞り込み中は隠れるため。「?」の変化がもう 1 回） | `/projects` | 0 | — |
| 4 | 「表へ移動」の「建設中（53）」（`#status-construction`） | `/projects#status-construction` | 0 | — |
| 5 | ヘッダーの「補助金」リンクで `/subsidies` へ | `/subsidies` | **1** | page_location `http://localhost:3000/subsidies`・page_title「蓄電池 補助金カレンダー \| 蓄電所ネット」・page_referrer `http://localhost:3000/projects` |
| 6 | ブラウザの戻る（1 回目） | `/projects#status-construction` | 1（増えない） | 画面は補助金カレンダーのまま（h1「補助金カレンダー」・題名も補助金） |
| 7 | ブラウザの戻る（2 回目） | `/projects` | **2** | page_location `http://localhost:3000/projects`・page_title「全国の蓄電所プロジェクト一覧（容量・事業者・稼働状況） \| 蓄電所ネット」・page_referrer `http://localhost:3000/subsidies` |

- 段 6 は、便の「気づき」に書かれている前からの Next.js の動き（ふつうの `<a href="#…">` を押した後に別のページへ行き、戻ると、URL は前のページの「#…」になるのに画面が変わらない）と同じ。画面が変わっていないので page_view を送らないのは正しい。もう 1 回戻ると画面が蓄電所一覧に戻り、1 回だけ数えた。

**通し 2（「#」を押さない形で、戻る・進むを確かめた）**

| 段 | 操作 | URL（操作の後） | page_view の数 | 送った中身 |
|---|---|---|---|---|
| 1 | `/projects` を開く（新しく読み込み） | `/projects` | 0 | — |
| 2 | 絞り込み 1（地域＝関東 全体） | `/projects?region=kanto` | 0 | — |
| 3 | 絞り込み 2（年＝2025） | `/projects?region=kanto&year=2025` | 0 | — |
| 4 | ヘッダーの「補助金」リンクで `/subsidies` へ | `/subsidies` | **1** | page_location `…/subsidies`・page_title「蓄電池 補助金カレンダー \| 蓄電所ネット」・page_referrer `…/projects` |
| 5 | ブラウザの戻る | `/projects?region=kanto&year=2025` | **2** | page_location `…/projects?region=kanto&year=2025`（「?」から後ろも含む）・page_title「全国の蓄電所プロジェクト一覧（容量・事業者・稼働状況） \| 蓄電所ネット」・page_referrer `…/subsidies` |
| 6 | ブラウザの進む | `/subsidies` | **3** | page_location `…/subsidies`・page_title 補助金カレンダー・page_referrer `…/projects?region=kanto&year=2025` |

- page_referrer は、前にパスが変わったとき（または最初の表示）の URL。段 4 の referrer が `…/projects`（絞り込みの「?」の前の、最初の表示の URL）になるのは部品の決まりどおり（「?」の変化では覚え直さない）。
- コンソールのエラー 0。

### 本番（素の URL）

- commit `5a8edbc`（コード＋本報告の (0)(1)(2) のローカル）を 18:13 JST に push → Vercel の commit status **success 18:20:44 JST**（2026-12-13T09:20:44Z）。`/build-info.json` は `{"dateJst":"2026-12-13","builtAt":"2026-12-13T18:16:38+09:00"}`。
- 本番の `/projects`（18:21:07 JST）: HTTP 200・`x-vercel-cache: PRERENDER`・`age: 0`・380,653 バイト。
  - 見える文（script と style を除いた本文）は、deploy の前（18:14 に素の URL で取った・380,494 バイト）と**まったく同じ**（23,153 字）＝画面の変化なし。ローカルの build の本文とも同じ。
  - **部品が入った**: 本番のページが読む JS のうち `/_next/static/chunks/app/layout-5b96dfc2754ba69f.js` に `page_referrer` の文字がある（1 本）。deploy の前のページが読んでいた JS には 0 本。
  - GA の ID: 本番の HTML の `gtag('config', …)` の ID は 1 種類で、deploy の前と同じ（値は表示していない）。ダミーの `G-TEST000000` は本番に 0（ダミーは手元の build だけ）。
- ブラウザでの操作は本番でしていない（便のとおり。本番の GA4 に確かめの操作を入れない）。IndexNow は送っていない（ページは変わらない）。

## (3) 申告・気づき

1. **build の環境変数の順**: 便の「シェルの環境変数で `NEXT_PUBLIC_GA_MEASUREMENT_ID=G-TEST000000` を付けて」は、`.env.local` を `set -a && . ./.env.local && set +a` で読み込む**後**に付けた。`.env.local` にも同じ名前の値があり、先に付けると読み込みで本物の値に戻るため。作った HTML の ID が `G-TEST000000` だけであることを確かめた。
2. **手元の `.next` はダミーの ID のまま**: この build の出力（`.next`）は GA の ID が `G-TEST000000`。本番には関係しない（Vercel は自分で build する）。次に手元で本物の ID の build が要るときは、ふつうに build し直す。
3. **戻るで画面が変わらない形（前からの Next.js の動き）を手元で再現した**: 通し 1 の段 6。「表へ移動」（ふつうの `<a href="#…">`）を押した後に別のページへ行き、戻ると、URL は `/projects#status-construction` になるのに画面は補助金カレンダーのまま（h1・題名とも）。部品はこのとき page_view を送らない（画面が変わっていないので正しい）。もう 1 回戻ると画面が蓄電所一覧に戻って 1 回数える。便の「気づき」と同じで、直すなら別の便。
4. **「表へ移動」は絞り込み中は隠れる**: 便の手順の順（絞り込み 2 回 → 「表へ移動」）では押せないので、「条件をクリア」（「?」の変化がもう 1 回・0 のまま）を挟んでから押した。
5. **page_referrer は「?」の変化で覚え直さない**: リンクで移ったときの referrer は、最初の表示の URL（`/projects`・絞り込みの「?」の前）。部品の決まり（前にパスが変わったとき、または最初の表示の URL）どおり。
6. 型の検査の数: 便の「誤りの組 67」に対し、こちらは 0 件（生成物のそろった木で数えた）。
7. GA4 の管理画面は触っていない。一時物はリポジトリの外（scratchpad の `ga1213`・`ga1213_build.log`・`ga1213_tsc.log`）に作り、消していない。リポジトリの中の既存の未追跡のファイルと、`src/data/substations/*.json`・`scripts/experimental/operators/alias-expansion-report.json` の変更は、触っていない・commit していない。

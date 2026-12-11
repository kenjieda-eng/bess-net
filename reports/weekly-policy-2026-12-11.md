# 週次政策 2026-12-11 実施分 — policy-events POST 2・PATCH 3 の報告（CC・`_QUEUE.md` 184 行）

## (0) 読んだ原稿

- 原稿: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\週次政策_policy-calendar投入_2026-12-11.md`（最終更新 2026-12-11 19:17・44,141 バイト・sha256 の先頭 16 桁 `a6b1bd9adaaf66c0`＝`_QUEUE.md` と一致）
- 値の正: 同フォルダの `週次政策_policy-calendar投入_2026-12-11.data.json`（最終更新 2026-12-11 19:17・20,841 バイト・sha256 の先頭 16 桁 **`51b7699715fbc6de`**＝原稿の値と一致）。リポに `reports/weekly-policy-2026-12-11.data.json` として写した（値は変えていない）。同じフォルダの `…_予備便の下書き.md／.data.json` は読んでいない（GO の行が指すのは本体の 2 本）。
- OneDrive の正本を読んだ（リポ直下の同名フォルダではない）。
- GO: `_QUEUE.md` 184 行（GO: ユウ 12/11 20:2x・EDAさん 20:17「O進めてください」）。184〜187 の 4 本の 1 本目。
- 実行開始: **2026-12-11 20:19 JST**・main の HEAD **`91ef973`**。他の GO 便は走らせていない（185〜187 は本便の後）。webhook は止めていない（書込 5 件＝20 件未満）。
- 道具: `scripts/post-policy-events-2026-12-11.ts`（新規・`scripts/post-policy-events-2026-12-04.ts` の写し）。既定 dry run・本実行は `--apply`。12/4 からの変更は 2 つ:
  1. 事前の重複確認を、原稿 §4 手順 1(b) のとおり**欄ごと**に見る（① sourceUrl に「2026_261209_ikenboshu」または title に「定款」と「2027/1/5」／② sourceUrl に「2026_261211_youryou_gyoumumanual」または title に「実効性テスト編」と「2029年度」）。
  2. **PATCH C は JSON に `set` が無い**（description の置換だけ）。12/4 の写しのままでは select の検査で `set` が undefined になり、最初の dry run が **microCMS を呼ぶ前に** TypeError で止まった（microCMS の呼び出し 0）。読み込みの直後に「無い `set` は空」とする 1 行を足して流し直した。
- 「…時点」の置き換え（`--asof`）の対象は無し（実行日が原稿と同じ 2026-12-11）。

## (1) 確かめと書込

1. **事前の重複確認**（#87・全件 GET）: policy-events **全 162 件（kind 未設定 114・業界 48）**＝原稿の値（12/4 便の後の 162 件）と同じ。
   - (a) POST の 2 slug は 0 件。
   - (b) ① sourceUrl に「2026_261209_ikenboshu」・title に「定款」＋「2027/1/5」の既存 0 件。② sourceUrl に「2026_261211_youryou_gyoumumanual」・title に「実効性テスト編」＋「2029年度」の既存 0 件。
   - (c) PATCH の 3 件: slug → id の解決結果は原稿の id と **3 件とも一致**（A `yyqxqxag2n8r`・B `1i6ifr77h75`・C `6i1u2sgun-k4`）。updatedAt・status・sourceUrl・description の文字数も **3 件とも期待値と一致**（中止 0）。
2. **select の実在**（#106）: eventType・status・category は 5 行とも v4 スキーマの選択肢に実在・配列（「パブコメ」「法改正」「容量市場」「進行中」「終了」）。kind・relatedTopics・eventTopics は []。endDate は①②。registrationDeadline は送っていない。
3. **sourceUrl の生死**（素の curl・ブラウザのふりをする UA なし・20:20:51〜20:21:01・2〜3 秒あけ）:
   - ① OCCTO `iken/2026_261209_ikenboshu_1.html`: HTTP 200。`<title>`「定款、業務規程及び送配電等業務指針の変更案に対する意見募集について（意見募集期間：2026年12月9日(水)～2027年1月5日(火)）｜電力広域的運営推進機関」・本文に件名 3 回。
   - ② OCCTO `iken/2026_261211_youryou_gyoumumanual_ikenboshu_1.html`: HTTP 200。`<title>`「「容量市場業務マニュアル 実効性テスト編（対象実需給年度：2029年度）」に関する意見募集(意見募集期間：2026年12月11日（金）～2026年12月24日（木））｜電力広域的運営推進機関」・本文に「実効性テスト編」10 回。
   - PATCH A の一次 OCCTO `iken/000798.html`: HTTP 200。`<title>` の頭に「＜募集終了＞」・本文に「当意見募集は終了しました。」・更新日「2026年12月08日」・「意見募集の結果」は「頂いたご意見につきましては、内容を確認し、後日結果を公表します。」のまま（＝結果は未公表）。
   - PATCH B の一次 e-Gov 860202606 の案件詳細: HTTP 200。「受付締切」・「2026年12月7日23時59分」・「すでに意見募集は終了しています」。（実行日が原稿と同じ 12/11 なので、結果公示案件タブの検索は原稿 §4 の置き換えの条件に当たらず、していない。）
4. **dry run**: POST 2・PATCH 3・中止 0・失敗 0。PATCH の置換後の字数は 3 件とも原稿の `_afterLen` と一致（A 1104→1245・B 639→708・C 1265→1278）。置換後の全文は 3 件とも JSON の `_afterDescription` と**文字どおり一致**。
5. **本実行**（20:21:46〜20:21:59 JST）:
   - **POST 2**: 2 件とも **全 13 field が送信値と一致**（#106）。① `vsgx_hixo`・② `1epgz34jgnpw`。
   - **PATCH 3**（A → C）: 3 件とも **送った欄が送信値と一致・他の欄の変化 0**（#106／#122）。status を「終了」にしたのは A・B（期待値「進行中」から）。
   - 後の件数: **全 164 件（kind 未設定 116・業界 48）**＝原稿の期待（162 → 164〔kind 未設定 116〕）と同じ。
6. **冪等の確かめ**（dry run で再実行・20:22:10）: POST 0・PATCH 0・**skip 5**・中止 0。
- 記録: `reports/weekly-policy-2026-12-11.dry.json`・`.apply.json`・`.rerun.json`。

## (2) 原稿からの変更点

**なし**（POST 2・PATCH 3 とも JSON のまま送った）。
- 「…時点」の日付: 実行日が原稿と同じ 2026-12-11 なので、PATCH A の「2026年12月11日時点で未公表」・PATCH B の「2026年12月11日時点で結果は未公示」はそのまま（置き換え 0）。
- POST の status: ①（endDate 2027-01-05）・②（endDate 2026-12-24）とも過ぎていないので JSON のまま「進行中」（「終了」への置き換え 0）。

## (3) 本番の確認

- webhook のビルド: 書込 5 件で `91ef973` に 5 本（20:22:03〜20:22:10 に開始）・公開 2 本（20:28:52 の 4PZh…・20:35:48 の 9S91…）・ほか 3 本は取り消し（Canceled from the Vercel Dashboard＝失敗ではない）。`/build-info.json` の builtAt **20:31:37**（最後の書込〔20:21:59〕の後）。デプロイを待つ間は本番を見に行かず、GitHub の commit の状態だけを 1 分ごとに見た。
- 素の URL（キャッシュよけの引数なし・#112）を curl で 1 回ずつ（20:37:06 `/build-info.json`・20:37:13 `/policy-calendar`）:

| ページ | HTTP・x-vercel-cache・age | 確かめたこと |
|---|---|---|
| `/build-info.json` | 200・PRERENDER・0 | builtAt 2026-12-11T20:31:37+09:00 |
| `/policy-calendar` | 200・**PRERENDER・age 0**（Date 20:37:18）・641,962 バイト | JSON-LD の **numberOfItems 106**（原稿の期待 104 → 106）。**①②の題名と description が 2/2** script の外の本文に（各 1 回）。**PATCH A〜C の置換後の文 3/3** と置換後の description の全文 3/3 が script の外の本文に（各 1 回） |

- 30 分後の確かめ（鉄則 #5）は原稿 §4 手順 8 のとおりユウに任せる（CC は待っていない）。
- この報告の commit は道具・データの写し・記録だけ（ページは変わらない）。

## IndexNow

`reports/weekly-policy-2026-12-11.indexnow-urls.txt` の 1 URL（`/policy-calendar`・中身が変わったページ）。dry run（1 件・本番の鍵のファイル 200 一致・鍵 `605d…`）→ `--apply`（20:37:31）→ **HTTP 200（受理）**。記録 `reports/weekly-policy-2026-12-11.indexnow.json`（鍵は記録に無い）。便に IndexNow の指示は無かったが、12/4 便と同じく `_QUEUE.md` の GO の流れ（本番の確認の後に IndexNow）に合わせて送った。

## (4) 申告・気づき

- 申告: 道具の写しで、最初の dry run が `set` の無い PATCH C で止まった（(0) の 2）。microCMS を呼ぶ前の停止で、書込・読み取りとも 0。1 行足して流し直した。
- 一時物は scratchpad（`C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\wp1211\`: `src\`〔一次 4 本〕・`dry.log`・`apply.log`・`rerun.log`・`prod\`・`chkprod.py`・`tsc.txt`）にだけ作った。消していない。
- `npx tsc --noEmit` は道具を足した木で exit 0・誤り 0 件。

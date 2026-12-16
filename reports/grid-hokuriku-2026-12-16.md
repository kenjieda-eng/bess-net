# CA 北陸 本実行便 — 北陸電力送配電の予想潮流を 11/13 の版に更新し、対象設備（上位系）を公表どおりに・8/16 に足した 3 件の external_id を直した（2026-12-16・CC・`_QUEUE.md` 200 行）

## (0) 絶対パス・読んだもの・時刻・HEAD

- 便: `C:\Users\kenji\OneDrive\デスクトップ\AI2026\蓄電所ネット\03_5月13日朝_実行\CA_北陸_本実行便_予想潮流を11月13日版に更新_対象設備の上位系を公表どおりに_external_idの3件を直す_裁定どおり_Claude_Code投入_2026-12-16起草_ユウ.md`
  - 9,522 バイト・12/16 12:27・sha256 `bbf61f0dd4afb24cff6d38da62a4d5f624e0229f975bc20b8380951d206e8d97`（先頭 16 桁は _QUEUE.md の記載と同じ）
- GO: `_QUEUE.md` 200 行（ユウ 12/16 18:3x・EDAさん 18:33「はいGOしてください」・3 本目）。199 行（BZ 北海道）が**停止・書込 0** で終わった（`reports/grid-hokkaido-2026-12-16.md`）19:12 の後、19:13 に着手。北陸と北海道は触るレコード・ファイルが別（共通は訂正履歴・再取込サマリ・N-1 の一覧で、北海道は何も足していない）。
- 報告: `C:\Users\kenji\Documents\GitHub\bess-net\reports\grid-hokuriku-2026-12-16.md`（本書）
- 計画: `scripts/experimental/hokuriku/update_plan_202611.json`・書込の記録: `reports/grid-hokuriku-2026-12-16.apply.json`・`.apply.jsonl`
- 解析: `scripts/experimental/hokuriku/parse_hokuriku_2612.py` に `--emit-plan`（裁定 1〜3 を当てた計画・dry run の件数と 1 つでも違えば作らない）と `--no-expect` を足した。読み方・突合の規則は dry run のまま。
- baseline: `scripts/experimental/hokuriku/baseline_live_2612b.json`（19:13 の GET）
- HEAD: 着手の時点 `38cc75b`（199 行の停止の報告の commit・origin/main と同じ）。

## (1) 版の確認（19:13:07〜19:13:20・素の curl・1 本ずつ・2 秒あけ・ブラウザのふりをする UA なし・書込の前）

- 公表のページ `U_154seiyaku.html`: HTTP 200・23,310 バイト・**11:55 の取得とバイト単位で同じ**。`<title>`「予想潮流等の情報公開　北陸電力送配電」。変圧器 CSV の href は `_202611_05` の 4 本だけ（それより新しい版なし）。
- CSV 4 本（kikan01・local01〜03）: どれも HTTP 200・**sha256 が dry run の取得物（`csv_2612/`）と 4 本とも同じ**。→ 版は 2026-11-13 のまま。便 §0-6 は使っていない。版の日付は全レコード 2026-11-13（#121）。

## (2) 計画と dry run の差

- baseline: 19:13:26 の GET 274 件・totalCount 一致・id の重複 0。**dry run の baseline（`baseline_live_2612.json`）とレコードの中身まで差 0**。凍結 0。
- 計画は `parse_hokuriku_2612.py --emit-plan --fetched-on 2026-12-16 --baseline …/baseline_live_2612b.json`（厳しい形）で作った。dry run の記録（`--out-json`・`--out-md`・`--n1-out`）は scratchpad に出し、12/16 の dry run の記録は上書きしていない。

**差は 0**（便 §2-2 の数・dry run の報告と同じ）:

| 項目 | 計画 | dry run・便 |
|---|---:|---:|
| PATCH（全件）・POST | **274**・0 | 274・0 |
| 値が変わるレコード（数値 6 欄・制約要因・N-1 可否） | **66** | 66 |
| 空き容量・予想潮流・運用容量・設備容量・台数・N-1 量 | 33・26・4・4・1・1 | 同じ |
| 制約要因・N-1 可否の変化 | 0・0 | 0・0 |
| 空き容量の減（ゼロ化）・増 | **25（0）・8** | 25（0）・8 |
| 取込後の空容量プラス（県別） | **197**（石川 83・富山 63・福井 46・基幹 5） | 同じ |
| N-1 可・現値維持（未算定 212・空欄 13） | 28・225 | 28・225 |
| 出力制御の可能性の変化 | 0（「有り」121 のまま） | 0 |
| 対象設備（上位系）を公表どおりに | **50**（空 → 値 3・値 → 別の値 47） | 50（公表だけ値 3・両方値で違う 47） |
| external_id | **3**（`rkd-toyama-tss0074`〜`0076`） | 3 |
| 画面に出る値が変わるレコード（数値・上位系設備） | **107**（66＋50−重なり 9） | — |

- 上位系設備は公表の文字のまま（strip だけ）で比べても 50 件で、NFKC・空白の除去の後の数と同じ（空白だけの違いは 0）。
- 送らない欄: 当該設備・備考（公表との差 0）・名称・電圧・県・予想潮流以外の文字の欄。全件に `last_updated` 2026-11-13・`fetched_at` 2026-12-16・`source_url`（その CSV の URL・`_202608_05` → `_202611_05`）。
- **計画の機械検査**（scratchpad の `check_plan.py`・パーサーを通さず CSV 4 本を cp932 で直接読み、計画を当てた後の external_id〔`rikuden_{系統}_{No.}`〕で行を引いて全値を照合）: **NG 0**。slug と No. の対応・名称・電圧・数値 6 欄・制約要因・N-1（「-」・空欄は before のまま）・出力制御・上位系設備・last_updated・fetched_at・source_url・before が baseline と同じ・送らない欄が patch に無い・集計（減 25・ゼロ化 0・増 8・県別のプラス・有り 121・N-1 可 28）。
  - 故障注入 17 通り（空き容量を 1 ずらす・上位系の文字を 1 字変える／op を落とす・予想潮流の op を落とす・external_id の 1 件を落とす・裁定の外の external_id・備考／当該設備／名称を patch に入れる・出力制御を空に・N-1 の反転・N-1「-」の行に可を送る・last_updated・source_url を旧版に・fetched_at・before・id）は**全部落ちた**。
- applier の dry run（19:15:19〜19:17:31）: dry 274・skip_changed 0・failed 0・GET 274・再送 0。

## (3) 上位系設備の件数・external_id の 3 件

- 上位系設備: 空 → 値 **3**（8/16 に足した 3 件＝`rkd-toyama-tss0074`〜`0076`。8/16 の新設のときに上位系設備を入れていなかった）・値 → 別の値 **47**（例 `rkd-kikan-hss0012`「H012,H104,H105,HSS003」→ 公表「H012,H026,H104,H105,HSS003」）・値 → 空 0。書込の後の「上位系設備あり」118 → **121** 件。
- external_id の 3 件: 書く前に、3 件とも 11/13 版の local01（富山県）の CSV の No. TSS074・TSS075・TSS076 の行で、名称（早月第一66/22kV・常願寺川第三・(名称非公開) rikuden_local01_TSS076）と電圧面が同じことを確かめた（パーサーと `check_plan.py` の両方）。`rkd-toyama-tss0074` → `rikuden_local01_TSS074`・`…0075` → `…TSS075`・`…0076` → `…TSS076`。slug・名称・県は変えていない。
  - 旧値は書く前に `scripts/experimental/_common/external_id_history.json` に退避した（22 → 25 件・changed_on 2026-12-16・source_version 2026-11-13・「No. の振り直しではない」と書いた）。画面に出ない欄なので訂正履歴には入れていない（便 §0-3）。

## (4) 書込と照合

```
本実行（19:17:40〜19:26:23・逐次 400ms・並列なし・reports/grid-hokuriku-2026-12-16.apply.json／.apply.jsonl）
[done] {"patched":274,"dry":0,"skip_done":0,"skip_changed":0,"failed":0,"posted":0,"post_dry":0,"post_skip":0}
[microCMS 呼び出し（HTTP 送信・再送込み）] GET 548・PATCH 274・再送 0
```

- PATCH は 1 件ごとに前後の GET で照合した（送った欄は送信値と一致・ほかの欄の変化 0）。直後の GET が旧値を返して取り直したもの 0。DELETE・PUT・POST は 0。この API に webhook は無い。
- **GET 全件照合**（19:26:31・`fetch_baseline.py` で 274 件を取り直し、scratchpad の `verify_after.py` で計画の最終の値と全欄を比べた）: **不一致 0**・計画の外 0。last_updated 2026-11-13 が 274 件・fetched_at 2026-12-16 が 274 件・source_url は 4 本とも `_202611_05`・external_id が slug の形のもの 0・N-1 可 28・「有り」121・空容量プラス 197。
- 書込の前に対象の詳細ページは開いていない（#127）。

## (5) N-1 の三値・訂正履歴・再取込サマリ

- **N-1**: `build_n1_status.py` の北陸の読み先を `csv_2608`・`_202608_05` から `csv_2612`・`_202611_05` に直して回し直した（19:26:43・microCMS GET 84）。直した行:
  - 冒頭の説明「北陸の公表 CSV（hokuriku/csv_2612・2026-11-13 版。2026-12-16 の CA 本実行まで csv_2608）」
  - §2 に `HK_DIR, HK_VER = "csv_2612", "202611_05"`・`HK_SOURCE = "sys_capa_*_tr_202611_05.csv（2026-11-13公表）・2026-12-16 取込"` を置き、ファイル名 4 本・読むフォルダ・`add()` の source をそれに向けた。`generated_from` の 1 行も 11/13 版に。
  - 結果: 件数 423（＋凍結 1）は前と同じ。**変わった entry は北陸の 225 件だけ**（as_of 2026-08-05 → **2026-11-13**・source を 11/13 版に・reason は未算定 212・空欄 13 のまま）。ほかの社の entry の変化 0。8/16 に足した 3 件も CSV から拾えている（「CSV にだけある」の 3 件＝前身の一覧に無いもの。前からそう）。
  - `verify:grid-fields` の軸 6「北陸|undetermined 225/225」・軸 5「as_of 不一致 0」。凍結のページの N-1 は `verify:grid-pages` で前と同じ（egz-okayama-s80004 undetermined ほか）。
- **訂正履歴** `src/data/corrections.json` に **`20261216-01`** を足した（626 → 627 件・既存は 1 字も変えていない）。
  - path `/grid/hokuriku`・kind 訂正・targetTitle「北陸電力送配電の系統空き容量（エリアページ）と各変電所のページ（題名は「〇〇の系統空き容量・蓄電池連系条件」）」。
  - before「各変電所のページの「対象設備（上位系）」を、公表の前の版の値で表示していた（47 件）。3 件は空欄（情報なし）で表示していた」・after「公表の文字のとおりに表示」（便 §0-4 の文・件数は書込の後の GET の実数＝47・3）。
  - basis は「予想潮流等の情報公開 北陸電力送配電」（北陸電力送配電株式会社・`https://www.rikuden.co.jp/nw_notification/U_154seiyaku.html`）。北陸の既存の訂正（`20261003-05` ほか）と同じ名前の書き方にそろえた。`<title>` は 19:13 に素の curl で「予想潮流等の情報公開　北陸電力送配電」。date は本番に出た日（(6)）。
- **`/tracker/grid` の再取込サマリ** `src/lib/grid-refresh-log.ts` の配列の先頭に 1 件（追記のみ・過去の行は変えていない）:
  - importedOn 2026-12-16・北陸・北陸電力送配電・publishedVersion「2026年11月13日更新版（変圧器 4 ファイル同一版）」・total 274・**decreased 25・zeroed 0・increased 8・changed 107**・added 0・removed 0（計画の実数。changed は数値の 66 件と上位系設備の 50 件の重なり 9 を引いた 107）。
  - topDecreases（減り幅の大きい順・同じ幅は slug の順）: 荒土 20→16・丸岡 15→13・松岡 18→16・友江 19→17・大野 16→14（福井県）。便 §2-6 の並びと同じ。
  - note「対象設備（上位系）を公表どおりにした（訂正履歴に記録）。N-1電制の未算定212件・空欄13件は現値維持。」・report はこの報告。

## build・push

- `npm run build`（19:27:51〜19:32:20）: **BUILD EXIT 0**・prebuild の verify は全部 ok（`verify:grid-pages` ok・`verify:grid-detail-static` ok〔詳細 8,358 件〕）。ログの WARN は 1 行で、`verify:corrections` の「20261216-01: internalRef の報告が無い reports/grid-hokuriku-2026-12-16.md」（この報告をまだ書いていなかったため）。報告を書いた後に `npm run verify:corrections` を回し直して **ok**（記録 627 件）。
- `verify:grid-fields`: **PASS**（軸 1 北陸 274 件・台数あり 274／軸 3 北陸の `area_dates` 2026-11-13〔1 種〕＝実データの最新版／軸 5 as_of 不一致 0／軸 6 北陸|undetermined 225/225）。`tsc --noEmit` 0・`verify:linkify` clean（15 ページ）。
- commit **`6cf5191`**（19:33 push）→ Vercel **success 19:42:17 JST**（`/build-info.json` の builtAt 2026-12-16T19:38:07+09:00）。生成物（`src/data/substations/*.json`）は commit していない。

## (6) 本番の確認（素の URL・クエリ無し・script を除き `<!-- -->` を剥がした初期 DOM・19:43:0x〜19:43:18）

| ページ | cache・age | 結果 |
|---|---|---|
| `/grid/hokuriku` | PRERENDER・0 | データ基準日「**公表 2026/11/13 時点（当サイト取込 2026/12/16）**」・サマリ **274 変電所／空容量プラス 197／N-1 電制適用可 28／平均空容量 13.5**・県別 **石川県 98（プラス 83）・富山県 76（63）・福井県 61（46）・基幹系統 39（5）** |
| `rkd-fukui-fss0024` 荒土（減） | MISS・0 | 空容量（当該設備）**16 MW**（前 20） |
| `rkd-toyama-tss0019` 五百石（増） | MISS・0 | 空容量（当該設備）**6 MW**（前 3） |
| `rkd-kikan-hss0012` 黒部（154/66kV）（上位系が変わった例） | MISS・0 | 対象設備（上位系）「**H012,H026,H104,H105,HSS003**」（公表の文字と同じ・前「H012,H104,H105,HSS003」） |
| `rkd-toyama-tss0074`〜`0076`（8/16 に足した 3 件） | MISS・0 | 3 件とも 200（URL は変えていない）・対象設備（上位系）が公表の文字と同じ（前は「情報なし」）・`tss0074` の公表日 2026/11/13・取込日 2026/12/16 |
| `/tracker/grid` | PRERENDER・0 | 「直近の再取込サマリ」の先頭が「北陸エリア（北陸電力送配電）2026年11月13日更新版（変圧器 4 ファイル同一版）／取込 2026-12-16／274件・減った 25 件（うちゼロ化 0 件）／増えた 8 件／値が変わった 107 件・減少の例: 荒土（福井県）20 → 16 MW ／丸岡 15 → 13 ／松岡 18 → 16 ／友江 19 → 17 …」 |
| `/corrections` | PRERENDER・0 | `20261216-01`（直す前／直した後の文・一次「予想潮流等の情報公開 北陸電力送配電」） |

- 変電所の詳細は 11/4 からビルド時の JSON で描くので、Data Cache の旧値の窓（#116・#127）は無い。1 回目から全部新しい値だった。書込の前に対象の詳細ページは開いていない（#127）。
- 30 分後の確かめはユウがする（便 §1）。CC は待たずに終えた。30 分の監視（microCMS の警告メール・Vercel のエラー率）は EDAさん・ユウの側で。

## (7) IndexNow の応答

- `npx tsx scripts/indexnow-submit.ts --urls reports/grid-hokuriku-2026-12-16.indexnow-urls.txt`: dry run → `--apply` を 1 回（19:43:3x JST・鍵 605d…・本番の鍵のファイル HTTP 200・中身一致）。
- ファイルの 110 行: 値か上位系設備が変わった slug 107・`/grid/hokuriku`・`/tracker/grid`・`/corrections`。道具が noindex（名称非公開）の 4 件を外し、送ったのは **106 件**。日付だけ・external_id だけ変わったものは入れていない（external_id を直した 3 件は上位系設備も変わったので入っている）。
- 応答: **1〜106 件目 HTTP 200（受理）**（`reports/grid-hokuriku-2026-12-16.indexnow.json`）。

## (8) 申告・一時物

- 停止条件: rm 系・push --force・.env の表示・microCMS の DELETE／PUT は、どれも 0。microCMS の書込は「変電所空き容量DB」の北陸 PATCH 274 だけ。
- `n1-status.json` は北陸の 225 件の as_of・source だけが変わった。そのまま commit に入れた。
- 資料名の台帳（`src/data/source-documents.json`）には足していない（訂正の一次の名前は北陸の既存の訂正と同じで、`verify:source-names` も ok）。
- 一時物（リポの外・消していない）: `C:\Users\kenji\AppData\Local\Temp\claude\76d4d28da6870112\c7db94e8-ce59-46b9-aa85-de5390184ac4\scratchpad\ca1216r\`（`page\`・`csv\`〔取り直した 4 本と応答ヘッダ〕・`csv.sha`・`work\`〔`dry_2612.*`・`n1_2612.json`＝`--emit-plan` が同時に出す dry run の記録・`check_plan.log`・`applier_dry.log`・`applier_apply.log`・`apply_start.txt`・`after.json`〔書込の後の GET〕・`verify_after.log`・`n1-status.before.json`・`n1_build.log`・`build.log`・`build_start.txt`〕・`prod\`〔取ったページと応答ヘッダ〕・`tools\`〔`check_plan.py`・`prod.py`〕・`_QUEUE.before.md`）。書込の後の照合には 199 行の scratchpad の `bz1216r\tools\verify_after.py` を使った。
- 作業前からある未コミットの差分（`src/data/substations/*.json`・`scripts/experimental/operators/alias-expansion-report.json`）は commit に入れていない。

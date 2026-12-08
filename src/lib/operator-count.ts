/**
 * src/lib/operator-count.ts — 事業者ナビの社数（静的に出す・入口の掃除と計測便・2026-10-17）
 *
 * /operators の本文と同じ数（getAllOperators() から非表示・301 元を除いた数）を、runtime の microCMS を足さずに出す。
 * 出どころは prebuild の build:operators-detail（scripts/precompute-operators-detail.ts）が作る
 * src/lib/generated/operators-category-index.json の件数（/operators/makers・/aggregators・/epc・/pref が既に使っている）。
 * 書式は実数のまま（「〜社超」などの丸めは作らない）。
 *
 * ★prebuild のスクリプトから読まれるモジュール（src/data/landing-page-configs.ts など）では import しない
 *   （生成物は prebuild の途中で作られる。生成物ゼロからの起動を壊さない）。ページと部品の側でだけ使う。
 */
import categoryIndex from '@/lib/generated/operators-category-index.json';

export const OPERATOR_COUNT: number = (categoryIndex as unknown[]).length;

/**
 * 件数を出す所で使う形（0 件＝生成物が空のときは null＝件数を出さない）。市場のページの直しの便（2026-12-08）:
 * それまで /global・/industry/top50・/anken・/events・/map/industry-chaos・/faq は、表示のたびに microCMS の件数
 * （getOperatorCountSafe＝totalCount − 除外の数）を読んでいて、ビルドの時の数（この値）を使うページと、
 * 事業者を足した直後などに一時的に違う数になりえた（12/8 の分析で 576 と 577 の食い違いの指摘があった。12/8 夜の本番では 13 ページとも 576）。件数はこの 1 か所から出す（#119）。
 * ★/operators だけは、一覧そのものを 10 分ごとに読み直すので、一覧と同じ時点の数（getOperatorCountSafe）のまま。
 */
export const OPERATOR_COUNT_OR_NULL: number | null = OPERATOR_COUNT > 0 ? OPERATOR_COUNT : null;

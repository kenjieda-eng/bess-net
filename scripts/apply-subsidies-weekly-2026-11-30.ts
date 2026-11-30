#!/usr/bin/env tsx
/**
 * scripts/apply-subsidies-weekly-2026-11-30.ts — 補助金 月曜定例 11-30 の subsidies PATCH 1 レコード（2 op）の applier
 *
 * 計画 JSON は reports/subsidies-weekly-2026-11-30.data.json の `plan`（月曜定例 11-30 に自走のユウが一次照合して起草した計画のコピー。
 * 市のページの更新日が 2026年10月2日のままのため、中身は変えていない）。
 * 長崎市「令和8年度 長崎市ゼロカーボンシティ推進事業費補助金」（nagasaki-city-bess-2026）の予算到達による受付終了（R8.10.1）を反映し、
 * 生の status を受付終了に、締切欄に市のページの終了の掲示を添える（deadline_iso は 2026-11-30 のまま）。
 * 中身は scripts/lib/microcms-applier.ts（共通）。既定は dry run。本実行は --apply を明示したときだけ（R32・#125）。
 *
 * 実行: set -a && . ./.env.local && set +a && npx tsx scripts/apply-subsidies-weekly-2026-11-30.ts [--apply] [--only=ep/slug,…] [--orders=1] [--plan=…] [--log=…]
 */
import { runApplier } from './lib/microcms-applier';
export {};

runApplier({ label: '補助金 月曜定例 11-30 applier', defaultPlanPath: 'reports/subsidies-weekly-2026-11-30.data.json' })
  .catch((e) => { console.error(e); process.exit(1); });

#!/usr/bin/env tsx
/**
 * scripts/apply-subsidies-monthly-2026-12-01.ts — 補助金 月次 12-01 の subsidies PATCH 3 レコード（6 op）の applier
 *
 * 計画 JSON は reports/subsidies-monthly-2026-12-01.data.json の `plan`（月次バッチ 12-01 に自走のユウが一次照合して起草した計画のコピー。中身は変えていない）。
 * 「公募中」と出ている補助金の一次の総点検で、受付が終わっていた 3 件（岐阜県 gifu-bess-2026・神奈川県 kanagawa-bess-2026・
 * 長崎県 nagasaki-bess-2026）の生の status を受付終了に、締切欄に一次の終了の掲示を添える（deadline_iso・is_rolling・no_schedule は不変）。
 * 中身は scripts/lib/microcms-applier.ts（共通）。既定は dry run。本実行は --apply を明示したときだけ（R32・#125）。
 *
 * 実行: set -a && . ./.env.local && set +a && npx tsx scripts/apply-subsidies-monthly-2026-12-01.ts [--apply] [--only=ep/slug,…] [--orders=1] [--plan=…] [--log=…]
 */
import { runApplier } from './lib/microcms-applier';
export {};

runApplier({ label: '補助金 月次 12-01 applier', defaultPlanPath: 'reports/subsidies-monthly-2026-12-01.data.json' })
  .catch((e) => { console.error(e); process.exit(1); });

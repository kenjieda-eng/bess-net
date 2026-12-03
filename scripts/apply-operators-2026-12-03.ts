#!/usr/bin/env tsx
/**
 * scripts/apply-operators-2026-12-03.ts — 12/3 の operators 便（_QUEUE.md 158 行「事業者ページの重複をまとめる オリックスREM」）の applier
 *
 * 計画 JSON: PATCH だけ。scripts/build-operators-2026-12-03.ts --part=S が書く（reports/operators-orem-patch-2026-12-03.json・既定）。中身は scripts/lib/microcms-applier.ts。
 * 既定は dry run。本実行は --apply を明示したときだけ（R32・#125）。webhook は止めない。
 *
 * 実行: set -a && . ./.env.local && set +a && npx tsx scripts/apply-operators-2026-12-03.ts [--plan=…] [--apply] [--only=projects/slug,…] [--log=…]
 */
import { runApplier } from './lib/microcms-applier';
export {};

runApplier({ label: 'operators 12-03 applier', defaultPlanPath: 'reports/operators-orem-patch-2026-12-03.json' })
  .catch((e) => { console.error(e); process.exit(1); });

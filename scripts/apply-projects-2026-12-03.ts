#!/usr/bin/env tsx
/**
 * scripts/apply-projects-2026-12-03.ts — 12/3 の projects 便（_QUEUE.md 157 行「時期が過ぎた行の直し 米原湖東・加西」）の applier
 *
 * 計画 JSON: PATCH だけ。scripts/build-projects-2026-12-03.ts --part=R が書く（reports/projects-overdue-patch-2026-12-03.json・既定）。中身は scripts/lib/microcms-applier.ts。
 * 既定は dry run。本実行は --apply を明示したときだけ（R32・#125）。webhook は止めない。
 *
 * 実行: set -a && . ./.env.local && set +a && npx tsx scripts/apply-projects-2026-12-03.ts [--plan=…] [--apply] [--only=projects/slug,…] [--log=…]
 */
import { runApplier } from './lib/microcms-applier';
export {};

runApplier({ label: 'projects 12-03 applier', defaultPlanPath: 'reports/projects-overdue-patch-2026-12-03.json' })
  .catch((e) => { console.error(e); process.exit(1); });

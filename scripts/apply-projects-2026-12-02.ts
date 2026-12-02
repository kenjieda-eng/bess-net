#!/usr/bin/env tsx
/**
 * scripts/apply-projects-2026-12-02.ts — 12/2 の projects 便（_QUEUE.md 154 行「TAOKE の 2 件の直しと新規 3 件」）の applier
 *
 * 計画 JSON: POST は scripts/build-projects-posts-2026-12-02.ts が書く（reports/projects-taoke-nc-posts-2026-12-02.json・既定）／
 * PATCH は scripts/build-projects-2026-12-02.ts --part=N が書く（reports/projects-taoke-nc-patch-2026-12-02.json＝--plan= で渡す）。中身は scripts/lib/microcms-applier.ts。
 * 既定は dry run。本実行は --apply を明示したときだけ（R32・#125）。webhook は止めない。
 *
 * 実行: set -a && . ./.env.local && set +a && npx tsx scripts/apply-projects-2026-12-02.ts [--plan=…] [--apply] [--only=projects/slug,…] [--log=…]
 */
import { runApplier } from './lib/microcms-applier';
export {};

runApplier({ label: 'projects 12-02 applier', defaultPlanPath: 'reports/projects-taoke-nc-posts-2026-12-02.json' })
  .catch((e) => { console.error(e); process.exit(1); });

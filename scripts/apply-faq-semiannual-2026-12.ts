#!/usr/bin/env tsx
/**
 * scripts/apply-faq-semiannual-2026-12.ts — よくある質問（microCMS faq）の新しい 4 問を POST する（半期更新・2026-12）
 *
 * 計画は scripts/faq/semiannual-2026-12-post.json の `plan`（posts 4・patches 0）。中身は scripts/lib/microcms-applier.ts
 * （slug が既存なら skip・POST のあとに GET して全 field を照合）。PATCH・PUT・DELETE は無い。
 * 既定は dry run。本実行は --apply を明示したときだけ（CLAUDE.md #125）。
 *
 * 実行: set -a && . ./.env.local && set +a && npx tsx scripts/apply-faq-semiannual-2026-12.ts [--orders=1] [--apply] [--log=…]
 */
import { runApplier } from './lib/microcms-applier';
export {};

runApplier({ label: 'よくある質問 半期更新 2026-12', defaultPlanPath: 'scripts/faq/semiannual-2026-12-post.json' })
  .catch((e) => { console.error(e instanceof Error ? e.message : String(e)); process.exit(1); });

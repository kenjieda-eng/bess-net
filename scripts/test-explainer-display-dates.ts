#!/usr/bin/env tsx
/**
 * scripts/test-explainer-display-dates.ts — 更新日の便（2026-12-20）の試験
 *
 * 1. src/data/explainer-category-only-revisions.json の形: 46 件・slug の重なり 0・日時は ISO の形・
 *    前の日時（show*）は書き換えの日時（cms*）より前・書き換えの日時は 2026-12-19。
 * 2. 関数: microCMS の値が書き換えのときの値なら前の日時・違えば（本文を直した後）microCMS の値・
 *    知らない slug と null・undefined はそのまま。
 * 実行: npx tsx scripts/test-explainer-display-dates.ts（失敗があれば exit 1）
 */
import { CATEGORY_ONLY_REVISIONS, explainerShownRevisedAt, explainerShownUpdatedAt } from '../src/lib/explainer-display-dates';
export {};

let pass = 0;
let fail = 0;
const ok = (cond: boolean, name: string) => {
  if (cond) pass++;
  else { fail++; console.error(`  NG ${name}`); }
};
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

// 1. 形
const items = CATEGORY_ONLY_REVISIONS;
ok(items.length === 46, `件数 46（実際 ${items.length}）`);
ok(new Set(items.map((r) => r.slug)).size === items.length, 'slug の重なり 0');
for (const r of items) {
  ok(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.slug), `${r.slug}: slug の書き方`);
  for (const k of ['cmsRevisedAt', 'cmsUpdatedAt', 'showRevisedAt', 'showUpdatedAt'] as const) ok(ISO.test(r[k]), `${r.slug}: ${k} が ISO の形`);
  ok(r.cmsRevisedAt.startsWith('2026-12-19T') && r.cmsUpdatedAt.startsWith('2026-12-19T'), `${r.slug}: 書き換えの日時が 2026-12-19`);
  ok(r.showRevisedAt < r.cmsRevisedAt && r.showUpdatedAt < r.cmsUpdatedAt, `${r.slug}: 前の日時が書き換えより前`);
}
ok(items.some((r) => r.slug === 'lcoe-and-bess-economics') && items.some((r) => r.slug === 'lcoe-and-power-mix'), 'LCOE の 2 本が入っている');

// 2. 関数
const r = items[0];
ok(explainerShownRevisedAt(r.slug, r.cmsRevisedAt) === r.showRevisedAt, '書き換えのときの revisedAt → 前の日時');
ok(explainerShownUpdatedAt(r.slug, r.cmsUpdatedAt) === r.showUpdatedAt, '書き換えのときの updatedAt → 前の日時');
ok(explainerShownRevisedAt(r.slug, '2027-01-08T01:00:00.000Z') === '2027-01-08T01:00:00.000Z', '本文を直した後の revisedAt → そのまま');
ok(explainerShownUpdatedAt(r.slug, '2027-01-08T01:00:00.000Z') === '2027-01-08T01:00:00.000Z', '本文を直した後の updatedAt → そのまま');
ok(explainerShownRevisedAt('balancing-market-indicators', '2026-12-19T08:15:10.996Z') === '2026-12-19T08:15:10.996Z', '表に無い slug → そのまま');
ok(explainerShownRevisedAt(r.slug, null) === null && explainerShownRevisedAt(r.slug, undefined) === undefined, 'null・undefined → そのまま');

console.log(`[test-explainer-display-dates] ${fail === 0 ? 'ok' : 'NG'}   ${pass} 件通った${fail ? `・${fail} 件失敗` : ''}`);
if (fail > 0) process.exit(1);

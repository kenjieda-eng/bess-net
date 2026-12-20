#!/usr/bin/env tsx
/**
 * scripts/test-explainer-supervision.ts — 監修の便（2026-12-20）の試験
 * 1. src/data/explainer-supervision.json の形: 監修者の名前・肩書き・紹介ページ。items は slug の書き方・確認日 YYYY-MM-DD・重なり 0。
 * 2. 関数: items に無い slug は null・確認日の書き方・JSON-LD の Person。
 * 実行: npx tsx scripts/test-explainer-supervision.ts（失敗があれば exit 1）
 */
import { SUPERVISOR, SUPERVISION_ITEMS, jaDate, supervisionOf, supervisorJsonLd } from '../src/lib/explainer-supervision';
export {};

let pass = 0;
let fail = 0;
const ok = (cond: boolean, name: string) => {
  if (cond) pass++;
  else { fail++; console.error(`  NG ${name}`); }
};

ok(SUPERVISOR.name === '江田健二', '監修者の名前');
ok(SUPERVISOR.roles.length === 2 && SUPERVISOR.roles.every((r) => r.trim().length > 0), '肩書き 2 つ');
ok(SUPERVISOR.profilePath === '/about/supervisor', '紹介ページの道');
ok(Array.isArray(SUPERVISION_ITEMS), 'items は配列');
ok(new Set(SUPERVISION_ITEMS.map((i) => i.slug)).size === SUPERVISION_ITEMS.length, 'items の slug の重なり 0');
for (const i of SUPERVISION_ITEMS) {
  ok(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(i.slug), `${i.slug}: slug の書き方`);
  ok(/^\d{4}-\d{2}-\d{2}$/.test(i.checkedOn) && i.checkedOn >= '2026-12-20', `${i.slug}: 確認日 YYYY-MM-DD（2026-12-20 以降）`);
  ok(supervisionOf(i.slug)?.checkedOn === i.checkedOn, `${i.slug}: supervisionOf が確認日を返す`);
}
ok(supervisionOf('no-such-explainer-slug') === null, '表に無い slug は null');
ok(jaDate('2027-01-08') === '2027年1月8日', 'jaDate');
const p = supervisorJsonLd();
ok(p['@type'] === 'Person' && p.name === '江田健二' && p.url.endsWith('/about/supervisor'), 'JSON-LD の Person');

console.log(`[test-explainer-supervision] ${fail === 0 ? 'ok' : 'NG'}   ${pass} 件通った${fail ? `・${fail} 件失敗` : ''}（監修した記事 ${SUPERVISION_ITEMS.length} 本）`);
if (fail > 0) process.exit(1);

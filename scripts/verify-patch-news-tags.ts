#!/usr/bin/env tsx
/**
 * scripts/verify-patch-news-tags.ts — patch-news-tags.ts の試験（microCMS には行かない・にせの fetch で動かす）
 *   npx tsx scripts/verify-patch-news-tags.ts
 */
import { checkItems, plan, removedTags, run, type Current, type Item } from './patch-news-tags';

let ok = 0;
let ng = 0;
function t(name: string, cond: boolean, detail = '') {
  if (cond) ok++;
  else {
    ng++;
    console.error(`  NG ${name}${detail ? ` — ${detail}` : ''}`);
  }
}
const E = 'A,特別高圧,B,C';
const T = 'A,B,C';
const item: Item = { slug: 'x-1', expected: E, to: T };

// removedTags
t('外したタグを返す', JSON.stringify(removedTags(E, T)) === JSON.stringify(['特別高圧']));
t('2 つ外す', JSON.stringify(removedTags('A,B,C,D', 'A,D')) === JSON.stringify(['B', 'C']));
t('同じなら null', removedTags(E, E) === null);
t('足すのは null', removedTags('A,B', 'A,B,C') === null);
t('書き換えは null', removedTags('A,B', 'A,X') === null);
t('順番を変えるのは null', removedTags('A,B,C', 'C,A') === null);
// checkItems
t('正しい形は問題 0', checkItems([item]).length === 0, checkItems([item]).join(' / '));
t('items が空', checkItems([]).length === 1);
t('slug の形', checkItems([{ ...item, slug: 'X_1' }]).some((p) => p.includes('slug')));
t('同じ slug が 2 回', checkItems([item, item]).some((p) => p.includes('2 回ある')));
t('空のタグ', checkItems([{ ...item, to: 'A,,C' }]).some((p) => p.includes('空のタグ')));
t('前後の空白', checkItems([{ ...item, to: 'A, B,C' }]).some((p) => p.includes('空白')));
t('足している', checkItems([{ ...item, to: 'A,B,C,D' }]).some((p) => p.includes('除いただけ')));
t('同じ（外していない）', checkItems([{ ...item, to: E }]).some((p) => p.includes('除いただけ')));
t('baseRevisedAt の形', checkItems([{ ...item, baseRevisedAt: '2026-12-27' }]).some((p) => p.includes('baseRevisedAt')));
t('21 件は不可', checkItems(Array.from({ length: 21 }, (_, i) => ({ ...item, slug: `x-${i}` }))).some((p) => p.includes('20 件まで')));
// plan
const cur = (tags: string | null, revisedAt = '2026-12-25T11:16:40.000Z'): Current => ({ id: 'id1', slug: 'x-1', revisedAt, tags });
const p1 = plan(cur(E), item);
t('expected と同じなら patch', p1.kind === 'patch' && p1.fields.tags === T && Object.keys(p1.fields).length === 1);
t('もう to なら skip', plan(cur(T), item).kind === 'skip');
t('どちらとも違えば hold', plan(cur('A,特別高圧,B,C,D'), item).kind === 'hold');
t('tags が空なら hold', plan(cur(null), item).kind === 'hold');
t('revisedAt が違えば hold', plan(cur(E), { ...item, baseRevisedAt: '2026-12-26T00:00:00.000Z' }).kind === 'hold');
t('revisedAt が同じなら patch', plan(cur(E), { ...item, baseRevisedAt: '2026-12-25T11:16:40.000Z' }).kind === 'patch');

// run（にせの fetch）
type Call = { url: string; method: string; body?: string };
function fake(store: Record<string, Current[]>, calls: Call[]) {
  return async (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => {
    const method = init?.method ?? 'GET';
    calls.push({ url, method, body: init?.body });
    if (method === 'PATCH') {
      const id = url.split('/').pop() as string;
      for (const list of Object.values(store)) for (const c of list) if (c.id === id) Object.assign(c, JSON.parse(init?.body ?? '{}'), { revisedAt: '2026-12-27T03:00:00.000Z' });
      return { ok: true, status: 200, json: async () => ({ id }) };
    }
    const m = /slug%5Bequals%5D([a-z0-9-]+)/.exec(url);
    if (m) return { ok: true, status: 200, json: async () => ({ contents: store[m[1]] ?? [] }) };
    const id = url.split('/').pop()?.split('?')[0] as string;
    const hit = Object.values(store).flat().find((c) => c.id === id);
    return { ok: !!hit, status: hit ? 200 : 404, json: async () => hit };
  };
}
async function main() {
  const cms = { base: 'https://example.invalid/api/v1/news', apiKey: 'k' };
  // dry run は書かない
  let calls: Call[] = [];
  let store: Record<string, Current[]> = { 'x-1': [cur(E)] };
  let r = await run([item], { ...cms, apply: false }, fake(store, calls), () => {});
  t('dry run: 書いた 0', r.wrote === 0 && r.held === 0 && r.skipped === 0);
  t('dry run: PATCH を呼ばない', calls.every((c) => c.method === 'GET'));
  t('dry run: 値はそのまま', store['x-1'][0].tags === E);
  // apply は tags だけ送る
  calls = [];
  r = await run([item], { ...cms, apply: true }, fake(store, calls), () => {});
  const patch = calls.filter((c) => c.method === 'PATCH');
  t('apply: 書いた 1', r.wrote === 1);
  t('apply: PATCH は 1 回', patch.length === 1 && patch[0].url.endsWith('/id1'));
  t('apply: 送るのは tags だけ', patch.length === 1 && JSON.stringify(Object.keys(JSON.parse(patch[0].body ?? '{}'))) === '["tags"]' && JSON.parse(patch[0].body ?? '{}').tags === T);
  t('apply: 値が変わった', store['x-1'][0].tags === T);
  t('apply: DELETE・PUT・POST を呼ばない', calls.every((c) => c.method === 'GET' || c.method === 'PATCH'));
  // もう 1 回は skip
  calls = [];
  r = await run([item], { ...cms, apply: true }, fake(store, calls), () => {});
  t('2 回目: skip 1・PATCH 0', r.skipped === 1 && r.wrote === 0 && calls.every((c) => c.method === 'GET'));
  // 値が違えば HOLD で書かない
  calls = [];
  store = { 'x-1': [cur('A,特別高圧,B,C,新しいタグ')] };
  r = await run([item], { ...cms, apply: true }, fake(store, calls), () => {});
  t('値が違う: HOLD 1・PATCH 0', r.held === 1 && calls.every((c) => c.method === 'GET'));
  // 見つからない・2 件は HOLD
  calls = [];
  r = await run([item], { ...cms, apply: true }, fake({}, calls), () => {});
  t('見つからない: HOLD', r.held === 1);
  r = await run([item], { ...cms, apply: true }, fake({ 'x-1': [cur(E), { ...cur(E), id: 'id2' }] }, calls), () => {});
  t('2 件: HOLD', r.held === 1 && calls.every((c) => c.method === 'GET'));
  console.log(ng === 0 ? `[verify:patch-news-tags] ok   ${ok} 件の試験がすべて通った` : `[verify:patch-news-tags] NG ${ng} 件（通った ${ok} 件）`);
  if (ng) process.exit(1);
}
main();

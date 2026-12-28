#!/usr/bin/env tsx
/**
 * scripts/verify-patch-text-replace.ts — patch-text-replace.ts の試験（microCMS には行かない・にせの fetch で動かす）
 *   npx tsx scripts/verify-patch-text-replace.ts
 */
import { ALLOWED, checkItems, count, plan, run, type Current, type Item } from './patch-text-replace';

let ok = 0;
let ng = 0;
function t(name: string, cond: boolean, detail = '') {
  if (cond) ok++;
  else {
    ng++;
    console.error(`  NG ${name}${detail ? ` — ${detail}` : ''}`);
  }
}
const FROM = '/explainer/old-one';
const TO = '/explainer/new-one';
const BODY = `<p>前の文。<a href="${FROM}">解説</a>の後の文。</p><p>別の段落。</p>`;
const item: Item = { api: 'news', slug: 'x-1', field: 'body', from: `href="${FROM}"`, to: `href="${TO}"`, count: 1 };

// count
t('count: 1 回', count(BODY, FROM) === 1);
t('count: 無ければ 0', count(BODY, '/explainer/none') === 0);
t('count: 空の語は 0', count(BODY, '') === 0);
// ALLOWED
t('書いてよい欄は news.body と projects.name・body だけ', JSON.stringify(ALLOWED) === JSON.stringify({ news: ['body'], projects: ['name', 'body'] }));
// checkItems
t('正しい形は問題 0', checkItems([item]).length === 0, checkItems([item]).join(' / '));
t('items が空', checkItems([]).length === 1);
t('知らない api', checkItems([{ ...item, api: 'explainer' as never }]).some((p) => p.includes('news か projects')));
t('許していない欄（news.title）', checkItems([{ ...item, field: 'title' }]).some((p) => p.includes('書いてよい欄')));
t('許していない欄（projects.outputMw）', checkItems([{ ...item, api: 'projects', field: 'outputMw' }]).some((p) => p.includes('書いてよい欄')));
t('projects.name は可', checkItems([{ ...item, api: 'projects', field: 'name', from: '古い名前', to: '新しい名前' }]).length === 0);
t('slug の形', checkItems([{ ...item, slug: 'X_1' }]).some((p) => p.includes('slug')));
t('同じ from が 2 回', checkItems([item, item]).some((p) => p.includes('2 回ある')));
t('同じ記事の別の from は可', checkItems([item, { ...item, from: 'href="/a"', to: 'href="/b"' }]).length === 0);
t('from が空', checkItems([{ ...item, from: '' }]).some((p) => p.includes('空')));
t('from と to が同じ', checkItems([{ ...item, to: item.from }]).some((p) => p.includes('同じ')));
t('to の中に from', checkItems([{ ...item, from: '/explainer/old', to: '/explainer/old-one' }]).some((p) => p.includes('入っている')));
t('前後の空白', checkItems([{ ...item, to: ` ${item.to}` }]).some((p) => p.includes('空白')));
t('count 0 は不可', checkItems([{ ...item, count: 0 }]).some((p) => p.includes('count')));
t('count 6 は不可', checkItems([{ ...item, count: 6 }]).some((p) => p.includes('count')));
t('baseRevisedAt の形', checkItems([{ ...item, baseRevisedAt: '2026-12-28' }]).some((p) => p.includes('baseRevisedAt')));
t('21 件は不可', checkItems(Array.from({ length: 21 }, (_, i) => ({ ...item, slug: `x-${i}` }))).some((p) => p.includes('20 件まで')));
// plan
const cur = (body: unknown, revisedAt = '2026-12-25T11:16:40.000Z'): Current => ({ id: 'id1', slug: 'x-1', revisedAt, body });
const p1 = plan(cur(BODY), item);
t('from が count 回なら patch', p1.kind === 'patch' && p1.value === BODY.replace(FROM, TO));
t('patch の値は、from のところだけが違う', p1.kind === 'patch' && p1.value.length === BODY.length && p1.value.replace(TO, FROM) === BODY);
t('もう直っていれば skip', plan(cur(BODY.replace(FROM, TO)), item).kind === 'skip');
t('from が 2 回あれば hold', plan(cur(BODY + BODY), item).kind === 'hold');
t('from も to も無ければ hold', plan(cur('<p>別の文</p>'), item).kind === 'hold');
t('欄が空なら hold', plan(cur(null), item).kind === 'hold');
t('revisedAt が違えば hold', plan(cur(BODY), { ...item, baseRevisedAt: '2026-12-26T00:00:00.000Z' }).kind === 'hold');
t('revisedAt が同じなら patch', plan(cur(BODY), { ...item, baseRevisedAt: '2026-12-25T11:16:40.000Z' }).kind === 'patch');
t('count 2 で 2 回なら patch（2 か所とも替わる）', (() => {
  const p = plan(cur(BODY + BODY), { ...item, count: 2 });
  return p.kind === 'patch' && count(p.value, FROM) === 0 && count(p.value, TO) === 2;
})());

// run（にせの fetch）
type Call = { url: string; method: string; body?: string };
function fake(store: Record<string, Current[]>, calls: Call[], mangle = false) {
  return async (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => {
    const method = init?.method ?? 'GET';
    calls.push({ url, method, body: init?.body });
    if (method === 'PATCH') {
      const id = url.split('/').pop() as string;
      const sent = JSON.parse(init?.body ?? '{}') as Record<string, string>;
      for (const list of Object.values(store)) for (const c of list) if (c.id === id) {
        for (const [k, v] of Object.entries(sent)) c[k] = mangle ? `${v} ` : v;
        c.revisedAt = '2026-12-28T10:00:00.000Z';
      }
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
  const cms = { base: 'https://example.invalid/api/v1', apiKey: 'k' };
  // dry run は書かない
  let calls: Call[] = [];
  let store: Record<string, Current[]> = { 'x-1': [cur(BODY)] };
  let r = await run([item], { ...cms, apply: false }, fake(store, calls), () => {});
  t('dry run: 書いた 0', r.wrote === 0 && r.held === 0 && r.skipped === 0);
  t('dry run: PATCH を呼ばない', calls.every((c) => c.method === 'GET'));
  t('dry run: 値はそのまま', store['x-1'][0].body === BODY);
  t('GET は api の道を使う', calls[0].url.startsWith('https://example.invalid/api/v1/news?') && calls[0].url.includes('fields=id,slug,revisedAt,body'));
  // apply は field だけ送る
  calls = [];
  r = await run([item], { ...cms, apply: true }, fake(store, calls), () => {});
  const patch = calls.filter((c) => c.method === 'PATCH');
  t('apply: 書いた 1', r.wrote === 1);
  t('apply: PATCH は 1 回', patch.length === 1 && patch[0].url === 'https://example.invalid/api/v1/news/id1');
  t('apply: 送るのは body だけ', patch.length === 1 && JSON.stringify(Object.keys(JSON.parse(patch[0].body ?? '{}'))) === '["body"]');
  t('apply: 値が変わった', store['x-1'][0].body === BODY.replace(FROM, TO));
  t('apply: DELETE・PUT・POST を呼ばない', calls.every((c) => c.method === 'GET' || c.method === 'PATCH'));
  // もう 1 回は skip
  calls = [];
  r = await run([item], { ...cms, apply: true }, fake(store, calls), () => {});
  t('2 回目: skip 1・PATCH 0', r.skipped === 1 && r.wrote === 0 && calls.every((c) => c.method === 'GET'));
  // projects.name
  calls = [];
  const pItem: Item = { api: 'projects', slug: 'p-1', field: 'name', from: '古い名前（会社）', to: '新しい名前（会社）', count: 1 };
  store = { 'p-1': [{ id: 'pid', slug: 'p-1', revisedAt: '2026-11-24T00:00:00.000Z', name: '古い名前（会社）' }] };
  r = await run([pItem], { ...cms, apply: true }, fake(store, calls), () => {});
  const pp = calls.filter((c) => c.method === 'PATCH');
  t('projects.name: 書いた 1・道は projects', r.wrote === 1 && pp.length === 1 && pp[0].url === 'https://example.invalid/api/v1/projects/pid');
  t('projects.name: 送るのは name だけ', pp.length === 1 && pp[0].body === JSON.stringify({ name: '新しい名前（会社）' }));
  // 回数が違えば HOLD で書かない
  calls = [];
  store = { 'x-1': [cur(BODY + BODY)] };
  r = await run([item], { ...cms, apply: true }, fake(store, calls), () => {});
  t('回数が違う: HOLD 1・PATCH 0', r.held === 1 && calls.every((c) => c.method === 'GET'));
  // 見つからない・2 件は HOLD
  calls = [];
  r = await run([item], { ...cms, apply: true }, fake({}, calls), () => {});
  t('見つからない: HOLD', r.held === 1);
  r = await run([item], { ...cms, apply: true }, fake({ 'x-1': [cur(BODY), { ...cur(BODY), id: 'id2' }] }, calls), () => {});
  t('2 件: HOLD', r.held === 1 && calls.every((c) => c.method === 'GET'));
  // 読み戻しが送った値と違えば止まる
  let threw = false;
  try {
    await run([item], { ...cms, apply: true }, fake({ 'x-1': [cur(BODY)] }, [], true), () => {});
  } catch (e) {
    threw = String(e).includes('読み戻しが合わない');
  }
  t('読み戻しが違えば止まる', threw);
  console.log(ng === 0 ? `[verify:patch-text-replace] ok   ${ok} 件の試験がすべて通った` : `[verify:patch-text-replace] NG ${ng} 件（通った ${ok} 件）`);
  if (ng) process.exit(1);
}
main();

#!/usr/bin/env tsx
/**
 * scripts/patch-text-replace.ts — microCMS の 1 件の 1 欄の中の、決まった文字列だけを置き換える（小さな直し・2026-12-28）
 *
 * なぜ: 転送にした古い URL へのリンクが本文に残っている、蓄電所一覧の行の名前を発表の呼び名に合わせる、
 * といった「欄の中の 1 か所だけ」の直しを、ほかの文字に触らずに行う。
 *
 * 使い方（値はシェルに読み込むだけで表示しない）:
 *   npx tsx scripts/patch-text-replace.ts <json> --check-only   … 形の検査だけ（env 不要）
 *   set -a && . ./.env.local && set +a
 *   npx tsx scripts/patch-text-replace.ts <json>                … 既定は dry run（何がどう変わるかを出す）
 *   npx tsx scripts/patch-text-replace.ts <json> --apply        … PATCH → 読み戻し
 *
 * JSON の形: { items: [ { api, slug, field, from, to, count, baseRevisedAt? } ] }
 *   api＝news か projects／field＝その API で許した欄（news: body／projects: name・body）／count＝今の値の中に from が出る回数
 *
 * 約束:
 *   - 送るのは field の 1 欄だけ（今の値の中の from を全部 to に替えたもの）。ほかの欄は送らない。
 *   - 今の値に from がちょうど count 回あること。違えば HOLD（その 1 件は書かない・exit 1）。
 *     ただし from が 0 回で、to が count 回以上あれば「もう直っている」と見て飛ばす（冪等）。
 *   - to の中に from が入っていてはいけない（直した後に from が残ると、直ったかどうかを見分けられない）。
 *   - baseRevisedAt を書いたときは、今の revisedAt と違えば HOLD。
 *   - 読み戻しで、欄の値が「送った値」とちょうど同じであること。
 *   - 既定は dry run。DELETE・PUT・POST はしない。1 回 20 件まで。
 */
import * as fs from 'node:fs';

export type Api = 'news' | 'projects';
export type Item = { api: Api; slug: string; field: string; from: string; to: string; count: number; baseRevisedAt?: string };
export type Current = { id: string; slug: string; revisedAt?: string } & Record<string, unknown>;
export type Plan = { kind: 'patch'; value: string } | { kind: 'skip'; reason: string } | { kind: 'hold'; reason: string };

/** API ごとに、この道具で書いてよい欄 */
export const ALLOWED: Record<Api, string[]> = { news: ['body'], projects: ['name', 'body'] };
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function count(text: string, needle: string): number {
  return needle ? text.split(needle).length - 1 : 0;
}

export function checkItems(list: Item[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  if (!Array.isArray(list) || list.length === 0) problems.push('items が空');
  if (Array.isArray(list) && list.length > 20) problems.push(`${list.length} 件（1 回 20 件まで）`);
  for (const d of Array.isArray(list) ? list : []) {
    const id = `${d.api}/${d.slug}/${d.field}`;
    if (!(d.api in ALLOWED)) problems.push(`${id}: api は news か projects`);
    else if (!ALLOWED[d.api].includes(d.field)) problems.push(`${id}: この api で書いてよい欄は ${ALLOWED[d.api].join('・')}`);
    if (!SLUG_RE.test(d.slug ?? '')) problems.push(`${id}: slug の書き方が違う`);
    const key = `${id}\u0000${d.from}`;
    if (seen.has(key)) problems.push(`${id}: 同じ from が 2 回ある`);
    seen.add(key);
    if (typeof d.from !== 'string' || d.from === '' || typeof d.to !== 'string' || d.to === '') problems.push(`${id}: from か to が空`);
    else {
      if (d.from === d.to) problems.push(`${id}: from と to が同じ`);
      else if (d.to.includes(d.from)) problems.push(`${id}: to の中に from が入っている`);
      if (d.from !== d.from.trim() || d.to !== d.to.trim()) problems.push(`${id}: from か to の前後に空白がある`);
    }
    if (!Number.isInteger(d.count) || d.count < 1 || d.count > 5) problems.push(`${id}: count は 1〜5 の整数`);
    if (d.baseRevisedAt !== undefined && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(d.baseRevisedAt)) problems.push(`${id}: baseRevisedAt の形が違う`);
  }
  return problems;
}

/** 今の値から、何を送るかを決める（書かない場合は理由） */
export function plan(cur: Current, item: Item): Plan {
  const raw = cur[item.field];
  if (item.baseRevisedAt && cur.revisedAt && cur.revisedAt !== item.baseRevisedAt) {
    return { kind: 'hold', reason: `revisedAt が違う（今 ${cur.revisedAt}・便 ${item.baseRevisedAt}）` };
  }
  if (typeof raw !== 'string') return { kind: 'hold', reason: `${item.field} が文字ではない（空か、形が違う）` };
  const n = count(raw, item.from);
  if (n === 0 && count(raw, item.to) >= item.count) return { kind: 'skip', reason: 'もう直っている' };
  if (n !== item.count) return { kind: 'hold', reason: `from が ${n} 回（便は ${item.count} 回）` };
  return { kind: 'patch', value: raw.split(item.from).join(item.to) };
}

type FetchImpl = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

export async function run(
  list: Item[],
  cms: { base: string; apiKey: string; apply: boolean },
  fetchImpl: FetchImpl,
  log: (s: string) => void,
): Promise<{ wrote: number; skipped: number; held: number }> {
  let wrote = 0;
  let skipped = 0;
  let held = 0;
  const headers = { 'X-MICROCMS-API-KEY': cms.apiKey };
  for (const d of list) {
    const id = `${d.api}/${d.slug}（${d.field}）`;
    const ep = `${cms.base}/${d.api}`;
    const fields = `id,slug,revisedAt,${d.field}`;
    const r = await fetchImpl(`${ep}?filters=${encodeURIComponent(`slug[equals]${d.slug}`)}&fields=${fields}&limit=2`, { headers });
    if (!r.ok) throw new Error(`GET ${id} → HTTP ${r.status}`);
    const found = ((await r.json()) as { contents: Current[] }).contents;
    if (found.length !== 1) {
      log(`  HOLD ${id}: ${found.length} 件見つかった（1 件のはず）。書かない`);
      held++;
      continue;
    }
    const cur = found[0];
    const p = plan(cur, d);
    if (p.kind === 'hold') {
      log(`  HOLD ${id}: ${p.reason}。書かない`);
      held++;
      continue;
    }
    if (p.kind === 'skip') {
      log(`  skip ${id}: ${p.reason}`);
      skipped++;
      continue;
    }
    const before = cur[d.field] as string;
    log(`  ${id}（id ${cur.id}・revisedAt ${cur.revisedAt ?? '—'}）: ${d.count} か所を置き換える（欄の長さ ${before.length} → ${p.value.length} 字）`);
    log(`    前: ${d.from}`);
    log(`    後: ${d.to}`);
    if (!cms.apply) continue;
    const w = await fetchImpl(`${ep}/${cur.id}`, { method: 'PATCH', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ [d.field]: p.value }) });
    if (!w.ok) throw new Error(`PATCH ${id} → HTTP ${w.status}`);
    const back = await fetchImpl(`${ep}/${cur.id}?fields=${fields}`, { headers });
    if (!back.ok) throw new Error(`読み戻し ${id} → HTTP ${back.status}`);
    const now = (await back.json()) as Current;
    if (now[d.field] !== p.value) throw new Error(`読み戻しが合わない ${id}（送った値と違う。from の残り ${count(String(now[d.field] ?? ''), d.from)} 回）`);
    log(`    書いた・読み戻し ok（revisedAt ${now.revisedAt ?? '—'}）`);
    wrote++;
  }
  return { wrote, skipped, held };
}

async function main() {
  const args = process.argv.slice(2);
  const files = args.filter((a) => !a.startsWith('--'));
  const unknown = args.filter((a) => a.startsWith('--') && !['--check-only', '--apply'].includes(a));
  if (files.length !== 1 || unknown.length || (args.includes('--apply') && args.includes('--check-only'))) {
    console.error('使い方: npx tsx scripts/patch-text-replace.ts <json> [--check-only | --apply]（既定は dry run）');
    process.exit(1);
  }
  const list = (JSON.parse(fs.readFileSync(files[0], 'utf8')) as { items: Item[] }).items ?? [];
  const problems = checkItems(list);
  console.log(`[patch-text-replace] ${list.length} 件`);
  if (problems.length) {
    for (const p of problems) console.error(`  NG ${p}`);
    process.exit(1);
  }
  console.log('  ok 形の検査');
  if (args.includes('--check-only')) return;
  const domain = process.env.MICROCMS_SERVICE_DOMAIN;
  const apiKey = process.env.MICROCMS_API_KEY;
  if (!domain || !apiKey) {
    console.error('  NG MICROCMS_SERVICE_DOMAIN と MICROCMS_API_KEY が要る（.env.local をシェルに読み込む。値は表示しない）');
    process.exit(1);
  }
  const apply = args.includes('--apply');
  const r = await run(list, { base: `https://${domain}.microcms.io/api/v1`, apiKey, apply }, fetch as unknown as FetchImpl, (s) => console.log(s));
  console.log(`  計: 書いた ${r.wrote}・skip ${r.skipped}・HOLD ${r.held}${apply ? '' : '（dry run。本実行は --apply）'}`);
  if (r.held) process.exit(1);
}
if (/(^|[\\/])patch-text-replace\.ts$/.test(process.argv[1] ?? '')) {
  main().catch((e) => {
    console.error(`  NG ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
  });
}

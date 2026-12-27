#!/usr/bin/env tsx
/**
 * scripts/patch-news-tags.ts — ニュース（microCMS news）の tags から、付けすぎたタグを外す（小さな直し・2026-12-27）
 *
 * なぜ: 区分のタグ（「特別高圧」「高圧」「低圧」）は、当事者の発表にその語があるときだけ付ける決まり。
 * 出力からの推しはかりで付いたタグ（`hexa-tokyogas-miyazaki-offtake-2026-12` の「特別高圧」）を外す。
 *
 * 使い方（値はシェルに読み込むだけで表示しない）:
 *   npx tsx scripts/patch-news-tags.ts <json> --check-only   … 形の検査だけ（env 不要）
 *   set -a && . ./.env.local && set +a
 *   npx tsx scripts/patch-news-tags.ts <json>                … 既定は dry run（何がどう変わるかを出す）
 *   npx tsx scripts/patch-news-tags.ts <json> --apply        … PATCH → 読み戻し
 *
 * JSON の形: { items: [ { slug, expected, to, baseRevisedAt? } ] }（expected＝今の tags の全文・to＝外した後の tags の全文。どちらも「,」区切り）
 *
 * 約束:
 *   - 送るのは tags だけ。ほかの欄は送らない。
 *   - この道具は「外す」だけ: to は、expected からタグをいくつか除いたもの（順番は同じ・足さない・書き換えない）。
 *   - 今の tags が expected とちょうど同じであること。違えば HOLD（その記事は書かない・exit 1）。
 *     ただし今の tags がもう to なら「もう直っている」と見て飛ばす（冪等）。
 *   - baseRevisedAt を書いたときは、今の revisedAt と違えば HOLD。
 *   - 既定は dry run。DELETE・PUT・POST はしない。1 回 20 件まで。
 */
import * as fs from 'node:fs';

export type Item = { slug: string; expected: string; to: string; baseRevisedAt?: string };
export type Current = { id: string; slug: string; revisedAt?: string; tags?: string | null };
export type Plan = { kind: 'patch'; fields: { tags: string }; removed: string[] } | { kind: 'skip'; reason: string } | { kind: 'hold'; reason: string };

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const split = (s: string) => s.split(',');

/** to が、expected からタグを除いただけのもの（順番は同じ）なら、除いたタグを返す。そうでなければ null */
export function removedTags(expected: string, to: string): string[] | null {
  const a = split(expected);
  const b = split(to);
  const removed: string[] = [];
  let j = 0;
  for (const t of a) {
    if (j < b.length && b[j] === t) j++;
    else removed.push(t);
  }
  return j === b.length && removed.length > 0 ? removed : null;
}

export function checkItems(list: Item[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  if (!Array.isArray(list) || list.length === 0) problems.push('items が空');
  if (Array.isArray(list) && list.length > 20) problems.push(`${list.length} 件（1 回 20 件まで）`);
  for (const d of Array.isArray(list) ? list : []) {
    if (!SLUG_RE.test(d.slug ?? '')) problems.push(`slug の書き方が違う: ${d.slug}`);
    if (seen.has(d.slug)) problems.push(`${d.slug}: 2 回ある`);
    seen.add(d.slug);
    for (const [k, v] of [['expected', d.expected], ['to', d.to]] as const) {
      if (typeof v !== 'string' || v === '') problems.push(`${d.slug}: ${k} が空`);
      else if (split(v).some((t) => t === '' || t !== t.trim())) problems.push(`${d.slug}: ${k} に空のタグか、前後に空白のあるタグがある`);
      else if (new Set(split(v)).size !== split(v).length) problems.push(`${d.slug}: ${k} に同じタグが 2 回ある`);
    }
    if (typeof d.expected === 'string' && typeof d.to === 'string' && d.expected && d.to && removedTags(d.expected, d.to) === null) {
      problems.push(`${d.slug}: to が「expected からタグを除いただけ」になっていない（足す・書き換える・順番を変えるは不可）`);
    }
    if (d.baseRevisedAt !== undefined && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(d.baseRevisedAt)) problems.push(`${d.slug}: baseRevisedAt の形が違う`);
  }
  return problems;
}

/** 今の値から、何を送るかを決める（書かない場合は理由） */
export function plan(cur: Current, item: Item): Plan {
  const tags = cur.tags ?? '';
  if (item.baseRevisedAt && cur.revisedAt && cur.revisedAt !== item.baseRevisedAt) {
    return { kind: 'hold', reason: `revisedAt が違う（今 ${cur.revisedAt}・便 ${item.baseRevisedAt}）` };
  }
  if (tags === item.to) return { kind: 'skip', reason: 'もう直っている' };
  if (tags !== item.expected) return { kind: 'hold', reason: `tags が expected と違う（今の値: ${tags.slice(0, 120)}）` };
  return { kind: 'patch', fields: { tags: item.to }, removed: removedTags(item.expected, item.to) ?? [] };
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
    const q = `${cms.base}?filters=${encodeURIComponent(`slug[equals]${d.slug}`)}&fields=id,slug,revisedAt,tags&limit=2`;
    const r = await fetchImpl(q, { headers });
    if (!r.ok) throw new Error(`GET ${d.slug} → HTTP ${r.status}`);
    const found = ((await r.json()) as { contents: Current[] }).contents;
    if (found.length !== 1) {
      log(`  HOLD ${d.slug}: ${found.length} 件見つかった（1 件のはず）。書かない`);
      held++;
      continue;
    }
    const cur = found[0];
    const p = plan(cur, d);
    if (p.kind === 'hold') {
      log(`  HOLD ${d.slug}: ${p.reason}。書かない`);
      held++;
      continue;
    }
    if (p.kind === 'skip') {
      log(`  skip ${d.slug}: ${p.reason}`);
      skipped++;
      continue;
    }
    log(`  ${d.slug}（id ${cur.id}・revisedAt ${cur.revisedAt ?? '—'}）: tags から ${p.removed.map((t) => `「${t}」`).join('・')} を外す`);
    log(`    前: ${d.expected}`);
    log(`    後: ${d.to}`);
    if (!cms.apply) continue;
    const w = await fetchImpl(`${cms.base}/${cur.id}`, { method: 'PATCH', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(p.fields) });
    if (!w.ok) throw new Error(`PATCH ${d.slug} → HTTP ${w.status}`);
    const back = await fetchImpl(`${cms.base}/${cur.id}?fields=id,slug,revisedAt,tags`, { headers });
    if (!back.ok) throw new Error(`読み戻し ${d.slug} → HTTP ${back.status}`);
    const now = (await back.json()) as Current;
    if (now.tags !== d.to) throw new Error(`読み戻しが合わない ${d.slug}（tags）`);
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
    console.error('使い方: npx tsx scripts/patch-news-tags.ts <json> [--check-only | --apply]（既定は dry run）');
    process.exit(1);
  }
  const list = (JSON.parse(fs.readFileSync(files[0], 'utf8')) as { items: Item[] }).items ?? [];
  const problems = checkItems(list);
  console.log(`[patch-news-tags] ${list.length} 件`);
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
  const r = await run(list, { base: `https://${domain}.microcms.io/api/v1/news`, apiKey, apply }, fetch as unknown as FetchImpl, (s) => console.log(s));
  console.log(`  計: 書いた ${r.wrote}・skip ${r.skipped}・HOLD ${r.held}${apply ? '' : '（dry run。本実行は --apply）'}`);
  if (r.held) process.exit(1);
}
if (/(^|[\\/])patch-news-tags\.ts$/.test(process.argv[1] ?? '')) {
  main().catch((e) => {
    console.error(`  NG ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
  });
}

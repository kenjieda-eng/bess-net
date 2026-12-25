#!/usr/bin/env tsx
/**
 * scripts/patch-news-source-url.ts — ニュース（microCMS news）の出典の URL を差し替える（小さな直し・2026-12-25）
 *
 * なぜ: 適時開示（TDnet）の PDF は約 1 か月で消える。出典が TDnet の PDF の記事は、後でリンクが切れる
 *（`birdman-sakaiminato-bess-unten-2026-07` の出典が 2026-12-25 に 404）。東証の上場会社情報サービス（www2.jpx.co.jp）に
 * 同じ PDF が同じ番号で残っているので、そちらに替える。
 *
 * 使い方（値はシェルに読み込むだけで表示しない）:
 *   npx tsx scripts/patch-news-source-url.ts <json> --check-only   … 形の検査だけ（env 不要）
 *   set -a && . ./.env.local && set +a
 *   npx tsx scripts/patch-news-source-url.ts <json>                … 既定は dry run（何がどう変わるかを出す）
 *   npx tsx scripts/patch-news-source-url.ts <json> --apply        … PATCH → 読み戻し
 *
 * JSON の形: { items: [ { slug, from, to, baseRevisedAt? } ] }
 *
 * 約束:
 *   - 送るのは sourceUrl と body だけ（body は、中の from を全部 to に替えたもの。from が body に無ければ body は送らない）。ほかの欄は送らない。
 *   - 今の sourceUrl が from とちょうど同じであること。違えば HOLD（その記事は書かない・exit 1）。
 *     ただし sourceUrl がもう to で、body に from が無ければ「もう直っている」と見て飛ばす（冪等）。
 *   - baseRevisedAt を書いたときは、今の revisedAt と違えば HOLD。
 *   - 既定は dry run。DELETE・PUT・POST はしない。1 回 20 件まで。
 *   - to が開けること（200）は、この道具は見ない。流す前に素の curl で確かめる（便に書く）。
 */
import * as fs from 'node:fs';

export type Item = { slug: string; from: string; to: string; baseRevisedAt?: string };
export type Current = { id: string; slug: string; revisedAt?: string; sourceUrl?: string | null; body?: string | null };
export type Plan =
  | { kind: 'patch'; fields: { sourceUrl: string; body?: string }; bodyCount: number }
  | { kind: 'skip'; reason: string }
  | { kind: 'hold'; reason: string };

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const URL_RE = /^https?:\/\/[^\s"'<>]+$/;

export function checkItems(list: Item[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  if (!Array.isArray(list) || list.length === 0) problems.push('items が空');
  if (Array.isArray(list) && list.length > 20) problems.push(`${list.length} 件（1 回 20 件まで）`);
  for (const d of Array.isArray(list) ? list : []) {
    if (!SLUG_RE.test(d.slug ?? '')) problems.push(`slug の書き方が違う: ${d.slug}`);
    if (seen.has(d.slug)) problems.push(`${d.slug}: 2 回ある`);
    seen.add(d.slug);
    if (!URL_RE.test(d.from ?? '')) problems.push(`${d.slug}: from が URL でない`);
    if (!URL_RE.test(d.to ?? '')) problems.push(`${d.slug}: to が URL でない`);
    if (d.from === d.to) problems.push(`${d.slug}: from と to が同じ`);
    if (d.baseRevisedAt !== undefined && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(d.baseRevisedAt)) problems.push(`${d.slug}: baseRevisedAt の形が違う`);
  }
  return problems;
}

const count = (s: string, t: string) => (t ? s.split(t).length - 1 : 0);

/** 今の値から、何を送るかを決める（書かない場合は理由） */
export function plan(cur: Current, item: Item): Plan {
  const body = cur.body ?? '';
  const src = cur.sourceUrl ?? '';
  const inBody = count(body, item.from);
  if (item.baseRevisedAt && cur.revisedAt && cur.revisedAt !== item.baseRevisedAt) {
    return { kind: 'hold', reason: `revisedAt が違う（今 ${cur.revisedAt}・便 ${item.baseRevisedAt}）` };
  }
  if (src === item.to && inBody === 0) return { kind: 'skip', reason: 'もう直っている' };
  if (src !== item.from && src !== item.to) return { kind: 'hold', reason: `sourceUrl が from と違う（今の値の先頭 60 字: ${src.slice(0, 60)}）` };
  const fields: { sourceUrl: string; body?: string } = { sourceUrl: item.to };
  if (inBody > 0) fields.body = body.split(item.from).join(item.to);
  return { kind: 'patch', fields, bodyCount: inBody };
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
    const q = `${cms.base}?filters=${encodeURIComponent(`slug[equals]${d.slug}`)}&fields=id,slug,revisedAt,sourceUrl,body&limit=2`;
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
    log(`  ${d.slug}（id ${cur.id}・revisedAt ${cur.revisedAt ?? '—'}）: sourceUrl を替える・本文の中の ${p.bodyCount} か所を替える`);
    log(`    前: ${d.from}`);
    log(`    後: ${d.to}`);
    if (!cms.apply) continue;
    const w = await fetchImpl(`${cms.base}/${cur.id}`, { method: 'PATCH', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(p.fields) });
    if (!w.ok) throw new Error(`PATCH ${d.slug} → HTTP ${w.status}`);
    const back = await fetchImpl(`${cms.base}/${cur.id}?fields=id,slug,revisedAt,sourceUrl,body`, { headers });
    if (!back.ok) throw new Error(`読み戻し ${d.slug} → HTTP ${back.status}`);
    const now = (await back.json()) as Current;
    const okSrc = now.sourceUrl === d.to;
    const okBody = count(now.body ?? '', d.from) === 0 && (p.fields.body === undefined || now.body === p.fields.body);
    if (!okSrc || !okBody) throw new Error(`読み戻しが合わない ${d.slug}（sourceUrl ${okSrc ? 'ok' : 'NG'}・body ${okBody ? 'ok' : 'NG'}）`);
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
    console.error('使い方: npx tsx scripts/patch-news-source-url.ts <json> [--check-only | --apply]（既定は dry run）');
    process.exit(1);
  }
  const list = (JSON.parse(fs.readFileSync(files[0], 'utf8')) as { items: Item[] }).items ?? [];
  const problems = checkItems(list);
  console.log(`[patch-news-source-url] ${list.length} 件`);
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
if (/(^|[\\/])patch-news-source-url\.ts$/.test(process.argv[1] ?? '')) {
  main().catch((e) => {
    console.error(`  NG ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
  });
}

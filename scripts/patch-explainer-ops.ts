#!/usr/bin/env tsx
/**
 * scripts/patch-explainer-ops.ts — 解説（microCMS explainer）の中の「この文を、この文に」を直す（間違いの直しの便・2026-12-24）
 *
 * 記事を丸ごと書き直すとき → scripts/patch-explainer-content.ts。1〜数か所の文だけを直すとき → この道具。
 * 本文を JSON に写さず、流すときに microCMS の今の値を取り、その中の文だけを置き換えるので、ほかの所は変わらない。
 *
 * 使い方（値はシェルに読み込むだけで表示しない）:
 *   npx tsx scripts/patch-explainer-ops.ts <json> --check-only   … 形の検査だけ（env 不要）
 *   set -a && . ./.env.local && set +a
 *   npx tsx scripts/patch-explainer-ops.ts <json>                … 既定は dry run（どの文がどう変わるかを出す）
 *   npx tsx scripts/patch-explainer-ops.ts <json> --apply        … PATCH → 読み戻し（中身は patch-explainer-content.ts と同じ runPatch）
 *
 * JSON の形: { items: [ { slug, baseRevisedAt, ops: [ { field: 'body'|'lead'|'title'|'sources'|'relatedTerms', from, to } | { field: 'sources', append } ] } ] }
 *   append は出典欄だけ: 最後に 1 行足す（同じ行がもう在れば飛ばす）。
 *
 * 約束:
 *   - from は今の値の中にちょうど 1 回だけ在ること。0 回・2 回以上なら HOLD（その記事は書かない・exit 1）。
 *     ただし from が 0 回で to が 1 回以上在れば「もう直っている」と見て、その op は飛ばす（冪等）。to が空（文を消す）のときは、from が 0 回なら飛ばす。
 *     to が from を含む op（文を足す）は、直した後も from が残るので、to がもう在れば飛ばす（2 度足さない）。
 *   - 今の revisedAt が baseRevisedAt と違えば HOLD（runPatch が見る）。既定は dry run。DELETE・PUT・POST はしない。1 回 20 件まで。
 *   - to に script・style 属性を入れない。内部リンクの行き先は src/app に在ること。
 */
import * as fs from 'node:fs';
import { FIELDS, SLUG_RE, realIo, routeExists, runPatch, type Cms, type Field, type Fields, type Io, type PatchDraft } from './lib/explainer-content-tools';

export type Op = { field: Field; from: string; to: string; append?: undefined } | { field: 'sources'; append: string; from?: undefined; to?: undefined };
export type OpsItem = { slug: string; baseRevisedAt: string; ops: Op[]; _note?: string };

export function checkOps(list: OpsItem[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  if (list.length === 0) problems.push('items が空');
  if (list.length > 20) problems.push(`${list.length} 件（1 回 20 件まで）`);
  for (const d of list) {
    if (!SLUG_RE.test(d.slug ?? '')) problems.push(`slug の書き方が違う: ${d.slug}`);
    if (seen.has(d.slug)) problems.push(`${d.slug}: 2 回ある`);
    seen.add(d.slug);
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(d.baseRevisedAt ?? '')) problems.push(`${d.slug}: baseRevisedAt が無いか形が違う`);
    if (!Array.isArray(d.ops) || d.ops.length === 0) problems.push(`${d.slug}: ops が空`);
    for (const [i, o] of (d.ops ?? []).entries()) {
      const at = `${d.slug} op${i + 1}`;
      if (!(FIELDS as readonly string[]).includes(o.field)) problems.push(`${at}: 送れない欄 ${o.field}`);
      if (o.append !== undefined) {
        if (o.field !== 'sources') problems.push(`${at}: append は sources だけ`);
        if (o.from !== undefined || o.to !== undefined) problems.push(`${at}: append と from／to は一緒に書かない`);
        if (typeof o.append !== 'string' || !/https?:\/\/\S+$/.test(o.append) || /[\n<]/.test(o.append)) problems.push(`${at}: append は「発行元「資料名」 URL」の 1 行`);
        continue;
      }
      if (typeof o.from !== 'string' || o.from.trim().length < 6) problems.push(`${at}: from が短い（6 字以上）`);
      if (typeof o.to !== 'string') problems.push(`${at}: to が無い`);
      else {
        if (o.from === o.to) problems.push(`${at}: from と to が同じ`);
        if (/<script/i.test(o.to) || /\sstyle\s*=/i.test(o.to)) problems.push(`${at}: to に script か style がある`);
        for (const m of o.to.matchAll(/href="([^"]+)"/g)) {
          if (/^https?:\/\//.test(m[1])) continue;
          if (!m[1].startsWith('/') || !routeExists(m[1].split('#')[0].split('?')[0])) problems.push(`${at}: リンクの行き先が src/app に無い: ${m[1]}`);
        }
      }
    }
  }
  return problems;
}

const count = (s: string, t: string) => (t ? s.split(t).length - 1 : 0);
/** 今の値に ops を当てる。held があれば、その記事は書かない */
export function applyOps(cur: Fields, ops: Op[]): { next: Fields; held: string[]; done: number; applied: number } {
  const next: Fields = {};
  const held: string[] = [];
  let done = 0;
  let applied = 0;
  for (const [i, o] of ops.entries()) {
    const v = next[o.field] ?? cur[o.field] ?? '';
    if (o.append !== undefined) {
      if (v.includes(o.append)) done++;
      else {
        next[o.field] = v.trim() ? `${v.trimEnd()}\n${o.append}` : o.append;
        applied++;
      }
      continue;
    }
    const n = count(v, o.from);
    if (o.to.includes(o.from) && count(v, o.to) >= 1) done++;
    else if (n === 1) {
      next[o.field] = v.replace(o.from, () => o.to);
      applied++;
    } else if (n === 0 && (o.to === '' || count(v, o.to) >= 1)) done++;
    else held.push(`op${i + 1}（${o.field}）: from が ${n} 回「${o.from.slice(0, 40)}」`);
  }
  return { next, held, done, applied };
}

export async function runOps(list: OpsItem[], cms: Cms, io: Io): Promise<{ wrote: number; skipped: number; held: number }> {
  const drafts: PatchDraft[] = [];
  let held = 0;
  let skipped = 0;
  for (const d of list) {
    const q = `${cms.base}?filters=${encodeURIComponent(`slug[equals]${d.slug}`)}&fields=id,revisedAt,${FIELDS.join(',')}&limit=1`;
    const r = await io.fetchImpl(q, { headers: { 'X-MICROCMS-API-KEY': cms.apiKey } });
    if (!r.ok) throw new Error(`GET ${d.slug} → HTTP ${r.status}`);
    const cur = ((await r.json()) as { contents: Fields[] }).contents[0];
    if (!cur) {
      io.err(`  HOLD ${d.slug}: 見つからない`);
      held++;
      continue;
    }
    const a = applyOps(cur, d.ops);
    if (a.held.length) {
      io.err(`  HOLD ${d.slug}: ${a.held.join(' ／ ')}。書かない`);
      held++;
      continue;
    }
    if (a.applied === 0) {
      io.log(`  skip ${d.slug}: もう直っている（op ${a.done}）`);
      skipped++;
      continue;
    }
    io.log(`  ${d.slug}: 直す文 ${a.applied}${a.done ? `・もう直っている ${a.done}` : ''}`);
    drafts.push({ slug: d.slug, baseRevisedAt: d.baseRevisedAt, ...a.next });
  }
  const r = await runPatch(drafts, { ...cms, explain: !cms.apply }, io);
  return { wrote: r.wrote, skipped: skipped + r.skipped, held: held + r.held };
}

async function main() {
  const args = process.argv.slice(2);
  const files = args.filter((a) => !a.startsWith('--'));
  const unknown = args.filter((a) => a.startsWith('--') && !['--check-only', '--apply'].includes(a));
  if (files.length !== 1 || unknown.length || (args.includes('--apply') && args.includes('--check-only'))) {
    console.error('使い方: npx tsx scripts/patch-explainer-ops.ts <json> [--check-only | --apply]（既定は dry run）');
    process.exit(1);
  }
  const list = (JSON.parse(fs.readFileSync(files[0], 'utf8')) as { items: OpsItem[] }).items ?? [];
  const problems = checkOps(list);
  console.log(`[patch-explainer-ops] ${list.length} 件・op ${list.reduce((s, d) => s + (d.ops?.length ?? 0), 0)}`);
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
  const r = await runOps(list, { base: `https://${domain}.microcms.io/api/v1/explainer`, apiKey, apply: args.includes('--apply') }, realIo());
  console.log(`  計: 書いた ${r.wrote}・skip ${r.skipped}・HOLD ${r.held}${args.includes('--apply') ? '' : '（dry run。本実行は --apply）'}`);
  if (r.held) process.exit(1);
}
if (/(^|[\\/])patch-explainer-ops\.ts$/.test(process.argv[1] ?? '')) {
  main().catch((e) => {
    console.error(`  NG ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
  });
}

#!/usr/bin/env tsx
/**
 * scripts/patch-faq-glossary.ts — よくある質問（microCMS faq）と用語集（glossary）を、JSON にある欄だけ PATCH する（よくある質問の直しの便・2026-12-24）
 *
 * 使い方（値はシェルに読み込むだけで表示しない）:
 *   npx tsx scripts/patch-faq-glossary.ts <json> --check-only   … 形の検査だけ（env 不要）
 *   set -a && . ./.env.local && set +a
 *   npx tsx scripts/patch-faq-glossary.ts <json>                … 既定は dry run（GET で今の値を見て、変える予定を出す）
 *   npx tsx scripts/patch-faq-glossary.ts <json> --apply        … PATCH（違う欄だけ）→ 読み戻し
 *
 * JSON の形: { items: [
 *   { slug: 'faq-…', baseRevisedAt, question?, answer?, sourceUrl? },
 *   { endpoint: 'glossary', slug, baseRevisedAt または mustInclude, shortDef?, detail? } ] }
 *   用語集のページには revisedAt が出ないので、mustInclude（今の detail に在るはずの文）で、下書きの元と同じかを見てもよい。
 *
 * 約束（scripts/patch-explainer-content.ts と同じ）:
 *   - 既定は dry run。本実行は --apply を明示したときだけ（CLAUDE.md #125）。DELETE・PUT・POST はしない。
 *   - 送るのは上の欄のうち、今の値と違う欄だけ。slug・category・関連の欄は送らない。
 *   - 今の revisedAt が baseRevisedAt と違えば HOLD（下書きの後に誰かが直した。書かずに exit 1）。今の値が目標どおりなら skip（冪等）。
 *   - faq の answer は文字の欄（タグは入れない）。改行と行末の空白だけそろえて比べる。glossary の detail はリッチエディタなので、解説の本文と同じ比べ方（bodySig）。
 *   - 1 回 20 件まで。PATCH と PATCH の間は 1 秒。読み戻しは 2 秒待ってから、違えば 3 秒おきに 5 回まで。
 *   - API キーは表示しない（エラー文にも出さない）。
 */
import * as fs from 'node:fs';
import { bodySig, plainText, realIo, routeExists, SLUG_RE, type Io } from './lib/explainer-content-tools';

export const FIELDS_OF = { faq: ['question', 'answer', 'sourceUrl'], glossary: ['shortDef', 'detail'] } as const;
export type Endpoint = keyof typeof FIELDS_OF;
export type RecField = (typeof FIELDS_OF)[Endpoint][number];
export type RecPatch = Partial<Record<RecField, string>> & { endpoint?: Endpoint; slug: string; baseRevisedAt?: string; mustInclude?: string; _note?: string };
type Cur = Partial<Record<RecField, string>> & { id: string; revisedAt: string };
const epOf = (d: RecPatch): Endpoint => d.endpoint ?? 'faq';
const fieldsOf = (d: RecPatch) => (FIELDS_OF[epOf(d)] ?? []) as readonly RecField[];
const same = (k: RecField, a: string | undefined, b: string | undefined) => (k === 'detail' ? bodySig(a ?? '') === bodySig(b ?? '') : plainText(a) === plainText(b));

export function checkRecPatches(list: RecPatch[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  if (list.length === 0) problems.push('items が空');
  if (list.length > 20) problems.push(`${list.length} 件（1 回 20 件まで）`);
  for (const d of list) {
    const ep = epOf(d);
    const F = fieldsOf(d);
    if (!(ep in FIELDS_OF)) problems.push(`${d.slug}: endpoint ${ep} は使えない`);
    if (!SLUG_RE.test(d.slug ?? '') || (ep === 'faq' && !d.slug.startsWith('faq-'))) problems.push(`slug の書き方が違う: ${d.slug}`);
    if (seen.has(`${ep}/${d.slug}`)) problems.push(`${d.slug}: 2 回ある`);
    seen.add(`${ep}/${d.slug}`);
    const okBase = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(d.baseRevisedAt ?? '');
    if (d.baseRevisedAt !== undefined ? !okBase : !(ep === 'glossary' && (d.mustInclude ?? '').length >= 10)) {
      problems.push(`${d.slug}: baseRevisedAt が無いか形が違う（用語集は mustInclude〔10 字以上〕でもよい）`);
    }
    for (const k of Object.keys(d)) if (!['endpoint', 'slug', 'baseRevisedAt', 'mustInclude', '_note', ...F].includes(k)) problems.push(`${d.slug}: 送れない欄 ${k}`);
    if (!F.some((k) => typeof d[k] === 'string')) problems.push(`${d.slug}: 変える欄が無い`);
    for (const k of F) if (d[k] !== undefined && (typeof d[k] !== 'string' || !d[k]!.trim())) problems.push(`${d.slug}: ${k} が空`);
    if (d.detail !== undefined) {
      if (/<script/i.test(d.detail) || /\sstyle\s*=/i.test(d.detail)) problems.push(`${d.slug}: detail に script か style がある`);
      for (const m of d.detail.matchAll(/href="([^"]+)"/g)) {
        if (/^https?:\/\//.test(m[1])) continue;
        if (!m[1].startsWith('/') || !routeExists(m[1].split('#')[0].split('?')[0])) problems.push(`${d.slug}: リンクの行き先が src/app に無い: ${m[1]}`);
      }
    }
    if (d.answer !== undefined && /[<>]/.test(d.answer)) problems.push(`${d.slug}: answer にタグか不等号がある（文字だけの欄）`);
    if (d.sourceUrl !== undefined && !/^https?:\/\/\S+$/.test(d.sourceUrl)) problems.push(`${d.slug}: sourceUrl の形`);
  }
  return problems;
}

/** cms.base は https://<domain>.microcms.io/api/v1（endpoint は 1 件ずつ付ける） */
export async function runRecPatch(list: RecPatch[], cms: { base: string; apiKey: string; apply: boolean }, io: Io): Promise<{ wrote: number; skipped: number; held: number }> {
  let wrote = 0;
  let skipped = 0;
  let held = 0;
  const get = async (d: RecPatch): Promise<Cur | null> => {
    const q = `${cms.base}/${epOf(d)}?filters=${encodeURIComponent(`slug[equals]${d.slug}`)}&fields=id,revisedAt,${fieldsOf(d).join(',')}&limit=1`;
    const r = await io.fetchImpl(q, { headers: { 'X-MICROCMS-API-KEY': cms.apiKey } });
    if (!r.ok) throw new Error(`GET ${d.slug} → HTTP ${r.status}`);
    return ((await r.json()) as { contents: Cur[] }).contents[0] ?? null;
  };
  const diffOf = (d: RecPatch, cur: Cur) => fieldsOf(d).filter((k) => d[k] !== undefined && !same(k, d[k], cur[k]));
  for (const d of list) {
    const cur = await get(d);
    if (!cur) {
      io.err(`  HOLD ${d.slug}: 見つからない`);
      held++;
      continue;
    }
    const diff = diffOf(d, cur);
    if (diff.length === 0) {
      io.log(`  skip ${d.slug}: もう目標どおり`);
      skipped++;
      continue;
    }
    const moved = d.baseRevisedAt !== undefined ? cur.revisedAt !== d.baseRevisedAt : !fieldsOf(d).some((k) => (cur[k] ?? '').includes(d.mustInclude!));
    if (moved) {
      io.err(`  HOLD ${d.slug}: 下書きの後に直されている（今 ${cur.revisedAt}・下書き ${d.baseRevisedAt ?? `「${d.mustInclude}」が無い`}）。書かない`);
      held++;
      continue;
    }
    const plan = diff.map((k) => `${k} ${(cur[k] ?? '').length}→${d[k]!.length} 字`).join('・');
    if (!cms.apply) {
      io.log(`  dry-run ${d.slug}: ${plan}`);
      continue;
    }
    if (wrote > 0) await io.sleep(1000);
    const payload: Partial<Record<RecField, string>> = {};
    for (const k of diff) payload[k] = d[k];
    const res = await io.fetchImpl(`${cms.base}/${epOf(d)}/${cur.id}`, {
      method: 'PATCH',
      headers: { 'X-MICROCMS-API-KEY': cms.apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`PATCH ${d.slug} → HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
    wrote++;
    await io.sleep(2000);
    let left: RecField[] = diff;
    for (let i = 0; i < 6 && left.length; i++) {
      if (i > 0) await io.sleep(3000);
      const back = await get(d);
      left = back ? diffOf(d, back) : diff;
    }
    if (left.length) throw new Error(`PATCH ${d.slug} のあと、読み戻しが目標と違う（${left.join('・')}）。ここで止める`);
    io.log(`  ok PATCH ${d.slug}: ${plan}（読み戻しで確認）`);
  }
  io.log(`  計: 書いた ${wrote}・skip ${skipped}・HOLD ${held}${cms.apply ? '' : '（dry run。本実行は --apply）'}`);
  return { wrote, skipped, held };
}

async function main() {
  const args = process.argv.slice(2);
  const files = args.filter((a) => !a.startsWith('--'));
  const unknown = args.filter((a) => a.startsWith('--') && !['--check-only', '--apply'].includes(a));
  if (files.length !== 1 || unknown.length || (args.includes('--apply') && args.includes('--check-only'))) {
    console.error('使い方: npx tsx scripts/patch-faq-glossary.ts <json> [--check-only | --apply]（既定は dry run）');
    process.exit(1);
  }
  const list = (JSON.parse(fs.readFileSync(files[0], 'utf8')) as { items: RecPatch[] }).items ?? [];
  const problems = checkRecPatches(list);
  console.log(`[patch-faq-glossary] ${list.length} 件`);
  if (problems.length) {
    for (const p of problems) console.error(`  NG ${p}`);
    process.exit(1);
  }
  console.log('  ok 形の検査');
  if (args.includes('--check-only')) return;
  const domain = process.env.MICROCMS_SERVICE_DOMAIN;
  const apiKey = process.env.MICROCMS_API_KEY;
  if (!domain || !apiKey) {
    console.error('  NG MICROCMS_SERVICE_DOMAIN・MICROCMS_API_KEY が無い（.env.local をシェルに読み込む）');
    process.exit(1);
  }
  const r = await runRecPatch(list, { base: `https://${domain}.microcms.io/api/v1`, apiKey, apply: args.includes('--apply') }, realIo());
  if (r.held) process.exit(1);
}
if (/(^|[\\/])patch-faq-glossary\.ts$/.test(process.argv[1] ?? '')) {
  main().catch((e) => {
    console.error(`  NG ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
  });
}

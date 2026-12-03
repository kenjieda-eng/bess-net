#!/usr/bin/env tsx
/**
 * scripts/build-kamigumi-2026-12-03.ts — 12/3 の上組の整理便（_QUEUE.md 159 行）の書込計画を作る（読むだけ）
 *
 * 計画: reports/projects-plan-2026-12-03-T_ユウ.json（sha256 先頭 16 桁 b7256ed3b7956d83）＝OneDrive の正本の写し。
 * やること（microCMS は GET だけ・書込 0）:
 *   1. posts（projects の POST 2）: slug が microCMS に無いことを確かめ、applier の形に書く（既にあれば書かない）。
 *   2. patches（operators kamigumi の PATCH）:
 *      - bessRelation: GET が計画の old と同じなら、生の置換（old → new）。
 *      - body: 見出し「蓄電所事業」（h3）の直後の <p> 1 つだけを計画の new に置き換える。その <p> のタグを除いた文字が
 *        空白を除いて計画の old_text と同じでなければ書かない。old は GET の <p> の生の文字列（見出し・「会社概要」の段落はそのまま）。
 *      - keep（slug・name・description）が GET と同じか照らす。expect_final は最終状態の digest。
 *   merges（301）はコード（src/lib/projects-301.ts）で、ここでは扱わない。
 * 出力: reports/projects-kamigumi-posts-2026-12-03.json・reports/projects-kamigumi-patch-2026-12-03.json（scripts/apply-projects-2026-12-03.ts --plan= で渡す）。
 *
 * 実行: set -a && . ./.env.local && set +a && npx tsx scripts/build-kamigumi-2026-12-03.ts
 */
import * as fs from 'node:fs';
import { digest } from './lib/microcms-applier';
export {};

const DOMAIN = process.env.MICROCMS_SERVICE_DOMAIN ?? 'bess-net';
const KEY = process.env.MICROCMS_API_KEY;
if (!KEY) { console.error('MICROCMS_API_KEY 未設定'); process.exit(1); }
const PLAN_IN = 'reports/projects-plan-2026-12-03-T_ユウ.json';
const OUT_POSTS = 'reports/projects-kamigumi-posts-2026-12-03.json';
const OUT_PATCH = 'reports/projects-kamigumi-patch-2026-12-03.json';
const SELECTS: Record<string, string[]> = { status: ['稼働中', '建設中', '計画中'], marketParticipation: ['JEPX', '需給調整市場', '容量市場', '長期脱炭素'] };

type Op = { field: string; old?: unknown; new: unknown; old_text?: string; how?: string };
const plan = JSON.parse(fs.readFileSync(PLAN_IN, 'utf8')) as {
  posts: { key: string; slug: string; payload: Record<string, unknown> }[];
  patches: { key: string; ep?: string; slug: string; ops: Op[]; keep: Record<string, unknown> }[];
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let gets = 0;
async function getBySlug(ep: string, slug: string): Promise<{ totalCount: number; contents: Record<string, unknown>[] }> {
  gets++;
  const r = await fetch(`https://${DOMAIN}.microcms.io/api/v1/${ep}?filters=slug[equals]${encodeURIComponent(slug)}&limit=2&depth=0`, { headers: { 'X-MICROCMS-API-KEY': KEY! } });
  if (!r.ok) throw new Error(`GET ${ep} → HTTP ${r.status}`);
  await sleep(300);
  return r.json() as Promise<{ totalCount: number; contents: Record<string, unknown>[] }>;
}
const isEmpty = (v: unknown) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);
const same = (a: unknown, b: unknown) => (isEmpty(a) && isEmpty(b)) || JSON.stringify(a) === JSON.stringify(b);

async function main(): Promise<void> {
  const problems: string[] = [];
  // ---- posts
  const posts: Record<string, unknown>[] = [];
  for (const p of plan.posts) {
    if (p.payload.slug !== p.slug) { problems.push(`${p.key}: payload.slug が slug と違う`); continue; }
    for (const [f, opts] of Object.entries(SELECTS)) {
      const v = p.payload[f];
      if (Array.isArray(v) && v.some((x) => !opts.includes(String(x)))) problems.push(`${p.key}: ${f} ${JSON.stringify(v)} が選択肢に無い`);
    }
    const j = await getBySlug('projects', p.slug);
    if (j.totalCount !== 0) { problems.push(`${p.key} ${p.slug}: 既にある（${j.totalCount} 件）→ 書かない`); continue; }
    posts.push({ ep: 'projects', slug: p.slug, row_id: p.key, order: posts.length + 1, payload: p.payload });
  }
  fs.writeFileSync(OUT_POSTS, JSON.stringify({
    note: `上組の整理便（_QUEUE.md 159 行）。ユウの計画（${PLAN_IN}）の posts を、書込直前の GET で slug の空きを確かめて applier の形にしたもの。scripts/apply-projects-2026-12-03.ts --plan= が読む。既定 dry run・本実行は --apply。`,
    generated: new Date().toISOString(), checks: { problems: [...problems] }, plan: { posts, patches: [] },
  }, null, 1));
  console.log(`[計画] POST ${posts.length} → ${OUT_POSTS}`);

  // ---- patches（operators）
  const patches: Record<string, unknown>[] = [];
  const keepCheck: Record<string, unknown>[] = [];
  for (const q of plan.patches) {
    const ep = q.ep ?? 'operators';
    const j = await getBySlug(ep, q.slug);
    if (j.totalCount !== 1) { problems.push(`${q.key} ${q.slug}: slug の件数 ${j.totalCount} → 書かない`); continue; }
    const rec = j.contents[0] as Record<string, unknown> & { id: string; updatedAt: string };
    const ops: Record<string, unknown>[] = [];
    const finalVals: Record<string, unknown> = {};
    for (const op of q.ops) {
      const cur = rec[op.field];
      if (op.field === 'body') {
        const body = String(cur ?? '');
        const m = /<h3[^>]*>\s*蓄電所事業\s*<\/h3>\s*(<p>[\s\S]*?<\/p>)/.exec(body);
        const pText = m ? m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, '') : null;
        if (!m || pText !== String(op.old_text).replace(/\s+/g, '')) { problems.push(`${q.key} body: 「蓄電所事業」の直後の <p> が old_text と違う → 書かない`); continue; }
        if (body.split(m[1]).length !== 2) { problems.push(`${q.key} body: 置き換える <p> が本文に 1 回だけでない → 書かない`); continue; }
        ops.push({ field: 'body', old: m[1], new: String(op.new), row_ids: [q.key], note: '「蓄電所事業」の直後の <p> 1 つだけの置換（old は GET の生の文字列）' });
        finalVals.body = body.replace(m[1], String(op.new));
        continue;
      }
      if (!same(cur, op.old)) { problems.push(`${q.key} ${op.field}: GET ${JSON.stringify(cur ?? null)} が計画の old と違う → 書かない`); continue; }
      ops.push({ field: op.field, old: String(cur), new: String(op.new), row_ids: [q.key], note: '' });
      finalVals[op.field] = op.new;
    }
    for (const [f, v] of Object.entries(q.keep ?? {})) keepCheck.push({ key: q.key, field: f, keep: v, get: rec[f] ?? null, ok: same(rec[f], v) });
    if (!ops.length) continue;
    const expect_final = Object.fromEntries(Object.entries(finalVals).map(([k, v]) => [k, digest(v)]));
    patches.push({ ep, slug: q.slug, row_id: q.key, order: patches.length + 1, id: rec.id, updatedAt: rec.updatedAt, ops, expect_final });
  }
  console.log(`[keep] ${keepCheck.filter((x) => x.ok).length}/${keepCheck.length} 一致${keepCheck.some((x) => !x.ok) ? `・違い ${JSON.stringify(keepCheck.filter((x) => !x.ok))}` : ''}`);
  fs.writeFileSync(OUT_PATCH, JSON.stringify({
    note: `上組の整理便（_QUEUE.md 159 行）。ユウの計画（${PLAN_IN}）の patches（operators kamigumi）を、書込直前の GET で確かめて applier の形にしたもの。scripts/apply-projects-2026-12-03.ts --plan= が読む。既定 dry run・本実行は --apply。`,
    generated: new Date().toISOString(), checks: { problems, keep: keepCheck }, plan: { posts: [], patches },
  }, null, 1));
  console.log(`[計画] PATCH ${patches.length}（op ${patches.reduce((s, p) => s + (p.ops as unknown[]).length, 0)}）→ ${OUT_PATCH}`);
  console.log(`[problems] ${problems.length}${problems.length ? `: ${problems.join(' ／ ')}` : ''}`);
  console.log(`[microCMS] GET ${gets}`);
}
main().catch((e) => { console.error(String(e).replace(KEY!, '***')); process.exit(1); });

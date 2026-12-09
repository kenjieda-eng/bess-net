#!/usr/bin/env tsx
/**
 * scripts/build-projects-2026-12-09.ts — 12/9 の projects 便（_QUEUE.md 177 行「下厚崎の運転開始の書き方をそろえる」）の書込計画を作る（読むだけ）。scripts/build-projects-2026-12-06.ts の写し（計画と出力の名前だけ変えた）
 *
 * 計画: reports/projects-plan-2026-12-09-Y_ユウ.json（sha256 先頭 16 桁 21e0b8aeec3b680b）＝OneDrive の正本の写し。
 * やること（microCMS は GET だけ・書込 0）:
 *   1. posts（POST 6）: slug が microCMS に無いこと・select の値が選択肢にあることを確かめ、applier の形に書く（既にあれば書かない）。
 *   2. patches（PATCH 1・pacifico-nasushiobara-bess の cod 1 欄）:
 *      - 本文以外の欄（cod）: GET が計画の old と同じなら書く（文字列の欄は文字列の op・空の欄は JSON 値モード old "null"）。
 *      - body: 計画の old_text（1 文）が本文の中にちょうど 1 回出るときだけ、その文を new に置き換える生の置換（0 回・2 回以上なら書かない）。
 *        ほかの文・リンクは変えない（old は old_text そのもの）。
 *      - keep が GET と同じか照らす。expect_final は最終状態の digest。
 * 出力: reports/projects-shimoatsuzaki-posts-2026-12-09.json（POST 0）・reports/projects-shimoatsuzaki-patch-2026-12-09.json（scripts/apply-projects-2026-12-03.ts --plan= で渡す）。
 *
 * 実行: set -a && . ./.env.local && set +a && npx tsx scripts/build-projects-2026-12-09.ts
 */
import * as fs from 'node:fs';
import { digest } from './lib/microcms-applier';
export {};

const DOMAIN = process.env.MICROCMS_SERVICE_DOMAIN ?? 'bess-net';
const KEY = process.env.MICROCMS_API_KEY;
if (!KEY) { console.error('MICROCMS_API_KEY 未設定'); process.exit(1); }
const PLAN_IN = 'reports/projects-plan-2026-12-09-Y_ユウ.json';
const OUT_POSTS = 'reports/projects-shimoatsuzaki-posts-2026-12-09.json';
const OUT_PATCH = 'reports/projects-shimoatsuzaki-patch-2026-12-09.json';
const SELECTS: Record<string, string[]> = { status: ['稼働中', '建設中', '計画中'], marketParticipation: ['JEPX', '需給調整市場', '容量市場', '長期脱炭素'] };

type Op = { field: string; old?: unknown; new: unknown; old_text?: string; how?: string };
const plan = JSON.parse(fs.readFileSync(PLAN_IN, 'utf8')) as {
  posts: { key: string; slug: string; payload: Record<string, unknown> }[];
  patches: { key: string; slug: string; ops: Op[]; keep: Record<string, unknown> }[];
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let gets = 0;
async function getBySlug(slug: string): Promise<{ totalCount: number; contents: Record<string, unknown>[] }> {
  gets++;
  const r = await fetch(`https://${DOMAIN}.microcms.io/api/v1/projects?filters=slug[equals]${encodeURIComponent(slug)}&limit=2&depth=0`, { headers: { 'X-MICROCMS-API-KEY': KEY! } });
  if (!r.ok) throw new Error(`GET projects → HTTP ${r.status}`);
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
    const bad = Object.entries(SELECTS).flatMap(([f, opts]) => {
      const v = p.payload[f];
      return Array.isArray(v) && v.some((x) => !opts.includes(String(x))) ? [`${p.key}: ${f} ${JSON.stringify(v)} が選択肢に無い`] : [];
    });
    if (bad.length) { problems.push(...bad); continue; }
    const j = await getBySlug(p.slug);
    if (j.totalCount !== 0) { problems.push(`${p.key} ${p.slug}: 既にある（${j.totalCount} 件）→ 書かない`); continue; }
    posts.push({ ep: 'projects', slug: p.slug, row_id: p.key, order: posts.length + 1, payload: p.payload });
  }
  fs.writeFileSync(OUT_POSTS, JSON.stringify({
    note: `下厚崎の運転開始の書き方をそろえる便（_QUEUE.md 177 行）。ユウの計画（${PLAN_IN}）の posts を、書込直前の GET で slug の空きを確かめて applier の形にしたもの。scripts/apply-projects-2026-12-03.ts --plan= が読む。既定 dry run・本実行は --apply。`,
    generated: new Date().toISOString(), checks: { problems: [...problems] }, plan: { posts, patches: [] },
  }, null, 1));
  console.log(`[計画] POST ${posts.length} → ${OUT_POSTS}`);

  // ---- patches
  const patches: Record<string, unknown>[] = [];
  const oldCheck: Record<string, unknown>[] = [];
  const keepCheck: Record<string, unknown>[] = [];
  for (const q of plan.patches) {
    const j = await getBySlug(q.slug);
    if (j.totalCount !== 1) { problems.push(`${q.key} ${q.slug}: slug の件数 ${j.totalCount} → 書かない`); continue; }
    const rec = j.contents[0] as Record<string, unknown> & { id: string; updatedAt: string };
    const ops: Record<string, unknown>[] = [];
    const finalVals: Record<string, unknown> = {};
    for (const op of q.ops) {
      const cur = rec[op.field];
      if (op.field === 'body') {
        const body = String(cur ?? '');
        const n = op.old_text ? body.split(op.old_text).length - 1 : 0;
        oldCheck.push({ key: q.key, field: 'body', check: 'old_text の出現回数', n, ok: n === 1 });
        if (n !== 1) { problems.push(`${q.key} body: old_text が ${n} 回（ちょうど 1 回でない）→ 書かない`); continue; }
        ops.push({ field: 'body', old: op.old_text, new: String(op.new), row_ids: [q.key], note: '本文の 1 文だけの置換（old は計画の old_text）' });
        finalVals.body = body.replace(String(op.old_text), String(op.new));
        continue;
      }
      const ok = same(cur, op.old);
      oldCheck.push({ key: q.key, field: op.field, plan_old: op.old ?? null, get: cur ?? null, ok });
      if (!ok) { problems.push(`${q.key} ${op.field}: GET ${JSON.stringify(cur ?? null)} が計画の old と違う → 書かない`); continue; }
      if (typeof cur === 'string' && cur !== '' && typeof op.new === 'string') ops.push({ field: op.field, old: cur, new: op.new, row_ids: [q.key], note: '' });
      else ops.push({ field: op.field, old: JSON.stringify(isEmpty(cur) ? null : cur), new: JSON.stringify(op.new), row_ids: [q.key], note: '配列・JSON 値モード。' });
      finalVals[op.field] = op.new;
    }
    for (const [f, v] of Object.entries(q.keep ?? {})) keepCheck.push({ key: q.key, field: f, keep: v, get: rec[f] ?? null, ok: same(rec[f], v) });
    if (!ops.length) continue;
    const expect_final = Object.fromEntries(Object.entries(finalVals).map(([k, v]) => [k, digest(v)]));
    patches.push({ ep: 'projects', slug: q.slug, row_id: q.key, order: patches.length + 1, id: rec.id, updatedAt: rec.updatedAt, ops, expect_final });
  }
  console.log(`[old] ${oldCheck.filter((x) => x.ok).length}/${oldCheck.length} 一致${oldCheck.some((x) => !x.ok) ? `・★不一致 ${JSON.stringify(oldCheck.filter((x) => !x.ok))}` : ''}`);
  console.log(`[keep] ${keepCheck.filter((x) => x.ok).length}/${keepCheck.length} 一致${keepCheck.some((x) => !x.ok) ? `・違い ${JSON.stringify(keepCheck.filter((x) => !x.ok))}` : ''}`);
  fs.writeFileSync(OUT_PATCH, JSON.stringify({
    note: `下厚崎の運転開始の書き方をそろえる便（_QUEUE.md 177 行）。ユウの計画（${PLAN_IN}）の patches を、書込直前の GET で確かめて applier の形にしたもの。scripts/apply-projects-2026-12-03.ts --plan= が読む。既定 dry run・本実行は --apply。`,
    generated: new Date().toISOString(), checks: { problems, old: oldCheck, keep: keepCheck }, plan: { posts: [], patches },
  }, null, 1));
  console.log(`[計画] PATCH ${patches.length}（op ${patches.reduce((s, p) => s + (p.ops as unknown[]).length, 0)}）→ ${OUT_PATCH}`);
  console.log(`[problems] ${problems.length}${problems.length ? `: ${problems.join(' ／ ')}` : ''}`);
  console.log(`[microCMS] GET ${gets}`);
}
main().catch((e) => { console.error(String(e).replace(KEY!, '***')); process.exit(1); });

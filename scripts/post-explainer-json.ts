#!/usr/bin/env tsx
/**
 * scripts/post-explainer-json.ts — 解説（microCMS explainer）1 本を JSON ファイルから POST する（指標の読み方便・2026-12-19）
 *
 * 使い方（値はシェルに読み込むだけで表示しない）:
 *   npx tsx scripts/post-explainer-json.ts <json> --check-only   … 形の検査だけ（env 不要・microCMS に触れない）
 *   set -a && . ./.env.local && set +a
 *   npx tsx scripts/post-explainer-json.ts <json>                … 既定は dry run: 形の検査＋同じ slug の有無（GET 1 回）。書かない
 *   npx tsx scripts/post-explainer-json.ts <json> --apply        … POST 1 回（同じ slug があれば何もしない）
 *
 * 約束:
 *   - 既定は dry run。本実行は --apply を明示したときだけ（CLAUDE.md #125。直し便 2026-12-19 で既定を POST から改めた）。
 *     --dry-run は付けても付けなくても同じ（dry run）。
 *   - POST のみ。PUT・PATCH・DELETE はしない。同じ slug が既にあれば書かずに終わる（二重投稿しない・もう一度流すと skip）。
 *   - 形の検査: slug の書き方・必須欄・category がサイトのカテゴリの表（src/lib/explainer-utils.ts の CATEGORY_GROUP_MAP）にあること
 *     （microCMS の選択肢に無い値は保存のときに黙って捨てられ、空の category になる・#106。2026-12-19 の「市場統計」で実際に起きかけた）・
 *     本文の内部リンクの行き先（src/app にあるルートか）・本文に script／style 属性が無いこと。
 *     「低圧投資」（src/lib/lv-invest.ts の LV_INVEST_CATEGORY）は microCMS の選択肢にある実在の値なので通す
 *     （/lv/invest 専用で /explainer の一覧には出さない＝CATEGORY_GROUP_MAP には無い。カテゴリ振り分け便・2026-12-19）。
 *     そのときは「LV_INVEST_ARTICLES にも足すこと」と注意を出す（このスクリプトは POST だけ）。
 *   - API キーは表示しない（エラー文にも出さない）。
 * JSON の形: { slug, title, category: string[], lead, body, sources, relatedTerms }（既存の explainer と同じ欄）
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { CATEGORY_GROUP_MAP } from '../src/lib/explainer-utils';
import { LV_INVEST_CATEGORY } from '../src/lib/lv-invest';
export {};

type Draft = { slug: string; title: string; category: string[]; lead: string; body: string; sources: string; relatedTerms: string };

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
const CHECK_ONLY = args.includes('--check-only');
const APPLY = args.includes('--apply');
if (!file) {
  console.error('使い方: npx tsx scripts/post-explainer-json.ts <json> [--check-only | --apply]（既定は dry run）');
  process.exit(1);
}
if (APPLY && (CHECK_ONLY || args.includes('--dry-run'))) {
  console.error('--apply と --check-only／--dry-run は一緒に付けない');
  process.exit(1);
}

const d = JSON.parse(fs.readFileSync(file, 'utf8')) as Draft;
const problems: string[] = [];
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(d.slug ?? '')) problems.push(`slug の書き方が違う: ${d.slug}`);
for (const k of ['title', 'lead', 'body', 'sources', 'relatedTerms'] as const) {
  if (typeof d[k] !== 'string' || !d[k].trim()) problems.push(`${k} が空`);
}
if (!Array.isArray(d.category) || d.category.length === 0 || d.category.some((c) => typeof c !== 'string' || !c.trim())) {
  problems.push('category が空（文字列の配列にする）');
} else {
  for (const c of d.category) {
    if (c === LV_INVEST_CATEGORY) {
      console.warn(`  注意 category「${c}」は /lv/invest のガイドの記事。src/lib/lv-invest.ts の LV_INVEST_ARTICLES にも足すこと（このスクリプトは POST だけ）`);
      continue;
    }
    if (!(c in CATEGORY_GROUP_MAP)) {
      problems.push(`category「${c}」がサイトのカテゴリの表に無い（使える値: ${[...Object.keys(CATEGORY_GROUP_MAP), LV_INVEST_CATEGORY].join('・')}。microCMS の選択肢に無い値は黙って捨てられる）`);
    }
  }
}
if (/<script/i.test(d.body ?? '')) problems.push('本文に script がある');
if (/\sstyle\s*=/i.test(d.body ?? '')) problems.push('本文に style 属性がある（見た目はサイトの CSS に任せる）');

// 本文の内部リンク: src/app にページがあるか（[slug] などの動的セグメントは何にでも合う）
const APP = path.join(process.cwd(), 'src', 'app');
function routeExists(p: string): boolean {
  const segs = p.split('/').filter(Boolean);
  let dir = APP;
  for (const seg of segs) {
    const exact = path.join(dir, seg);
    if (fs.existsSync(exact) && fs.statSync(exact).isDirectory()) { dir = exact; continue; }
    const dyn = fs.existsSync(dir) ? fs.readdirSync(dir).find((n) => /^\[.+\]$/.test(n)) : undefined;
    if (!dyn) return false;
    dir = path.join(dir, dyn);
  }
  return fs.existsSync(path.join(dir, 'page.tsx'));
}
const links = [...(d.body ?? '').matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
for (const href of links) {
  if (/^https?:\/\//.test(href)) continue;
  if (!href.startsWith('/')) { problems.push(`内部リンクが / で始まらない: ${href}`); continue; }
  const p = href.split('#')[0].split('?')[0];
  if (!routeExists(p)) problems.push(`内部リンクの行き先が src/app に無い: ${href}`);
}

const textLen = (d.body ?? '').replace(/<[^>]+>/g, '').length;
console.log(`[post-explainer-json] ${file}`);
console.log(`  slug: ${d.slug} ／ 題 ${d.title?.length ?? 0} 字 ／ 導入 ${d.lead?.length ?? 0} 字 ／ 本文 ${textLen} 字（タグ除く）／ 内部リンク ${links.length} 本 ／ category: ${(d.category ?? []).join(', ')}`);
if (problems.length) {
  for (const p of problems) console.error(`  NG ${p}`);
  process.exit(1);
}
console.log('  ok 形の検査');
if (CHECK_ONLY) process.exit(0);

const SERVICE_DOMAIN = process.env.MICROCMS_SERVICE_DOMAIN;
const API_KEY = process.env.MICROCMS_API_KEY;
if (!SERVICE_DOMAIN || !API_KEY) {
  console.error('  MICROCMS_SERVICE_DOMAIN と MICROCMS_API_KEY が要る（.env.local をシェルに読み込む。値は表示しない）');
  process.exit(1);
}
const BASE = `https://${SERVICE_DOMAIN}.microcms.io/api/v1/explainer`;

async function main() {
  const q = `${BASE}?filters=${encodeURIComponent(`slug[equals]${d.slug}`)}&fields=id&limit=1`;
  const r = await fetch(q, { headers: { 'X-MICROCMS-API-KEY': API_KEY! } });
  if (!r.ok) throw new Error(`GET（同じ slug の確認）→ HTTP ${r.status}`);
  const found = ((await r.json()) as { contents: { id: string }[] }).contents[0];
  if (found) {
    console.log(`  skip 同じ slug が既にある（id=${found.id}）。何も書かずに終わる`);
    return;
  }
  if (!APPLY) {
    console.log('  dry-run 同じ slug は無い。POST は未実行（本実行は --apply）');
    return;
  }
  const payload: Draft = { slug: d.slug, title: d.title, category: d.category, lead: d.lead, body: d.body, sources: d.sources, relatedTerms: d.relatedTerms };
  const res = await fetch(BASE, {
    method: 'POST',
    headers: { 'X-MICROCMS-API-KEY': API_KEY!, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`POST → HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const out = (await res.json()) as { id: string };
  console.log(`  ok POST ${d.slug}（id=${out.id}）`);
}

main().catch((e) => {
  console.error(`  FATAL ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
});

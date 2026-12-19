#!/usr/bin/env tsx
/**
 * scripts/patch-explainer-category.ts — 解説（microCMS explainer）の category 欄だけを PATCH で直す（直し便・2026-12-19）
 *
 * なぜ: 2026年6月に「市場統計」で POST した LCOE の解説 2 本は、microCMS の選択肢に無い値だったため保存のときに
 * category が捨てられ、空のまま（解説の一覧では「その他」に入る・#106）。category の欄だけを選択肢にある値にする。
 *
 * 使い方（値はシェルに読み込むだけで表示しない）:
 *   npx tsx scripts/patch-explainer-category.ts <json> --check-only   … 形の検査だけ（env 不要・microCMS に触れない）
 *   set -a && . ./.env.local && set +a
 *   npx tsx scripts/patch-explainer-category.ts <json>                … 既定は dry run: GET で今の値を見て、変える予定を出すだけ
 *   npx tsx scripts/patch-explainer-category.ts <json> --apply        … PATCH（category の欄だけ）→ GET で読み戻し
 *   21 件以上の JSON の本実行は --apply --webhook-off（EDAさんが microCMS の webhook を OFF にしたのを確かめてから付ける）
 *
 * 約束:
 *   - 既定は dry run。本実行は --apply を明示したときだけ（CLAUDE.md #125）。
 *   - PATCH で送るのは category の欄だけ（ほかの欄は送らない＝差分限定）。DELETE・PUT・POST はしない。
 *   - 今の category が空のものだけ直す。空でなく目標と違うものは書かずに止めて報告（人が決めた値を上書きしない）。
 *   - 目標と同じなら skip（冪等。もう一度流すと全件 skip になる）。
 *   - category はサイトのカテゴリの表（src/lib/explainer-utils.ts の CATEGORY_GROUP_MAP）にある値だけ（「低圧投資」は通さない:
 *     記事が /explainer から /lv/invest へ移るので、この道具で付ける値ではない）。
 *   - 読み戻し: PATCH の直後の GET は古い値を返すことがある（2026-12-19 の 1 件目で実際に起きた・14 秒後には新しい値）。
 *     2 秒待ってから読み、違えば 3 秒おきに 5 回まで読み直す（最長 約 17 秒）。それでも違えば止める
 *     （選択肢に無い値が黙って捨てられた＝#106 のときもここで止まる。JSON の 1 件目を新しい値にしておくと、最初の 1 件で気づける）。
 *   - 21 件以上の本実行は --webhook-off が要る（20 件を超える一括 PATCH は webhook を OFF にしてから・運用の約束）。
 *   - API キーは表示しない（エラー文にも出さない）。
 * JSON の形: [{ "slug": "...", "category": ["基礎"] }]
 */
import * as fs from 'node:fs';
import { CATEGORY_GROUP_MAP } from '../src/lib/explainer-utils';
export {};

type Fix = { slug: string; category: string[] };

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
const CHECK_ONLY = args.includes('--check-only');
const APPLY = args.includes('--apply');
const WEBHOOK_OFF = args.includes('--webhook-off');
if (!file) {
  console.error('使い方: npx tsx scripts/patch-explainer-category.ts <json> [--check-only | --apply]（既定は dry run）');
  process.exit(1);
}
if (APPLY && (CHECK_ONLY || args.includes('--dry-run'))) {
  console.error('--apply と --check-only／--dry-run は一緒に付けない');
  process.exit(1);
}

const fixes = JSON.parse(fs.readFileSync(file, 'utf8')) as Fix[];
const problems: string[] = [];
if (!Array.isArray(fixes) || fixes.length === 0) problems.push('JSON が空（[{ slug, category }] の配列にする）');
if (Array.isArray(fixes) && fixes.length > 20 && APPLY && !WEBHOOK_OFF) {
  problems.push(`${fixes.length} 件。20 件を超える PATCH は、microCMS の webhook を OFF にしてから --webhook-off を付けて流す`);
}
const seen = new Set<string>();
for (const f of Array.isArray(fixes) ? fixes : []) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(f.slug ?? '')) problems.push(`slug の書き方が違う: ${f.slug}`);
  if (seen.has(f.slug)) problems.push(`slug が 2 回ある: ${f.slug}`);
  seen.add(f.slug);
  if (!Array.isArray(f.category) || f.category.length === 0) problems.push(`${f.slug}: category が空`);
  for (const c of f.category ?? []) {
    if (!(c in CATEGORY_GROUP_MAP)) problems.push(`${f.slug}: category「${c}」がサイトのカテゴリの表に無い（使える値: ${Object.keys(CATEGORY_GROUP_MAP).join('・')}）`);
  }
}
console.log(`[patch-explainer-category] ${file}（${Array.isArray(fixes) ? fixes.length : 0} 件）`);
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
const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
const asList = (c: unknown): string[] => (Array.isArray(c) ? (c as string[]) : typeof c === 'string' && c ? [c] : []);

async function getBySlug(slug: string): Promise<{ id: string; title: string; category: string[] } | null> {
  const q = `${BASE}?filters=${encodeURIComponent(`slug[equals]${slug}`)}&fields=id,title,category&limit=1`;
  const r = await fetch(q, { headers: { 'X-MICROCMS-API-KEY': API_KEY! } });
  if (!r.ok) throw new Error(`GET ${slug} → HTTP ${r.status}`);
  const c = ((await r.json()) as { contents: { id: string; title: string; category: unknown }[] }).contents[0];
  return c ? { id: c.id, title: c.title, category: asList(c.category) } : null;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** PATCH の後の読み戻し: 2 秒待ってから読み、違えば 3 秒おきに 5 回まで読み直す。 */
async function readBack(slug: string, target: string[]): Promise<{ cat: string[]; tries: number }> {
  await sleep(2000);
  let last: string[] = [];
  for (let i = 1; i <= 6; i++) {
    const got = await getBySlug(slug);
    last = got ? got.category : [];
    if (same(last, target)) return { cat: last, tries: i };
    if (i < 6) await sleep(3000);
  }
  return { cat: last, tries: 6 };
}

async function main() {
  let wrote = 0;
  let skipped = 0;
  let held = 0;
  for (const f of fixes) {
    const cur = await getBySlug(f.slug);
    if (!cur) { console.error(`  NG ${f.slug}: 見つからない`); held++; continue; }
    const before = cur.category.length ? cur.category.join(',') : '（空）';
    if (same(cur.category, f.category)) { console.log(`  skip ${f.slug}: もう「${f.category.join(',')}」`); skipped++; continue; }
    if (cur.category.length > 0) { console.error(`  HOLD ${f.slug}: 今の category が空でない（${before}）。書かない`); held++; continue; }
    if (!APPLY) { console.log(`  dry-run ${f.slug}（${cur.title}）: ${before} → ${f.category.join(',')}`); continue; }
    const res = await fetch(`${BASE}/${cur.id}`, {
      method: 'PATCH',
      headers: { 'X-MICROCMS-API-KEY': API_KEY!, 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: f.category }),
    });
    if (!res.ok) throw new Error(`PATCH ${f.slug} → HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const rb = await readBack(f.slug, f.category);
    if (!same(rb.cat, f.category)) {
      throw new Error(`読み戻しが目標と違う（約 17 秒読み直しても）: ${f.slug} → ${rb.cat.join(',') || '（空）'}。選択肢に無い値なら microCMS が黙って捨てている（#106）`);
    }
    console.log(`  ok PATCH ${f.slug}: ${before} → ${rb.cat.join(',')}（読み戻し一致${rb.tries > 1 ? `・${rb.tries} 回目` : ''}）`);
    wrote++;
  }
  console.log(`  計: 書いた ${wrote}・skip ${skipped}・止めた ${held}${APPLY ? '' : '（dry run。本実行は --apply）'}`);
  if (held > 0) process.exit(1);
}

main().catch((e) => {
  console.error(`  FATAL ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
});

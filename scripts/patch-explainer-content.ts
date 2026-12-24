#!/usr/bin/env tsx
/**
 * scripts/patch-explainer-content.ts — 解説（microCMS explainer）の中身を、週の便でまとめて PATCH する（道具の便・2026-12-20）
 *
 * 12/20 の決め: 既存の解説 173 本を 2027 年 1〜3 月で直す（週 14〜15 本）。1 本 1 つの JSON を、週ごとにまとめて流す。
 *
 * 使い方（値はシェルに読み込むだけで表示しない）:
 *   npx tsx scripts/patch-explainer-content.ts <json> [<json> ...] --check-only   … 形の検査だけ（env 不要）
 *   set -a && . ./.env.local && set +a
 *   npx tsx scripts/patch-explainer-content.ts <json> [...]                     … 既定は dry run（GET で今の値を見て、変える予定を出す）
 *   npx tsx scripts/patch-explainer-content.ts <json> [...] --apply             … PATCH（JSON にある欄だけ）→ 読み戻し
 *   21 件以上の本実行は --apply --webhook-off（EDAさんが microCMS の webhook を OFF にしたのを確かめてから）
 *   --explain: 違う欄ごとに「何が違うか」（文の何字目から・リンクの増減・見出し・表・箇条の数）を出す。dry run で中身を確かめるとき
 *
 * JSON の形: { slug, baseRevisedAt, tier, title?, lead?, body?, sources?, relatedTerms? }
 *   baseRevisedAt: 下書きを作ったときの microCMS の revisedAt。今の値と違えば、その間に誰かが直したので書かない（HOLD）。
 *
 * 約束:
 *   - 既定は dry run。本実行は --apply を明示したときだけ（CLAUDE.md #125）。DELETE・PUT・POST はしない。
 *   - 送るのは JSON にある欄だけ（title・lead・body・sources・relatedTerms）。slug・category は送らない（category は patch-explainer-category.ts）。
 *   - 今の値が目標と同じなら skip（冪等）。本文は microCMS のリッチエディタが保存のときに形を変える（見出しの id・表の tbody／colspan／セルの p・&amp;）ので、
 *     「文（タグと空白を除く）・リンクの行き先・見出しの並び・表の数・箇条の数」で比べる。リンクを足しただけの直しも「違う」と分かる。
 *   - 今の revisedAt が baseRevisedAt と違えば HOLD（書かずに止めて exit 1）。12/19 にカテゴリだけを書き換えた 46 本は、ページに出る更新日が元でも通す（本文は同じ）。
 *   - 読み戻し: 2 秒待ってから読み、違えば 3 秒おきに 5 回まで読み直す（最長 約 17 秒）。それでも違えば止める。
 *   - 書く前に、合格の線の検査（check-explainer-quality.ts）を通しておく（この道具は線を見ない）。
 *   - 本文の script／style 属性・内部リンクの行き先（src/app にあるか）も見る。PATCH と PATCH の間は 1 秒あける。
 *   - API キーは表示しない（エラー文にも出さない）。
 * 中身（形の検査・比べ方・PATCH・読み戻し）は scripts/lib/explainer-content-tools.ts。試験は scripts/test-explainer-content-tools.ts。
 */
import * as fs from 'node:fs';
import { checkPatchDrafts, realIo, runPatch, type PatchDraft } from './lib/explainer-content-tools';
export {};

const args = process.argv.slice(2);
const files = args.filter((a) => !a.startsWith('--'));
const CHECK_ONLY = args.includes('--check-only');
const APPLY = args.includes('--apply');
const WEBHOOK_OFF = args.includes('--webhook-off');
const EXPLAIN = args.includes('--explain');
if (files.length === 0) {
  console.error('使い方: npx tsx scripts/patch-explainer-content.ts <json> [...] [--check-only | --apply [--webhook-off]] [--explain]（既定は dry run）');
  process.exit(1);
}
if (APPLY && (CHECK_ONLY || args.includes('--dry-run'))) {
  console.error('--apply と --check-only／--dry-run は一緒に付けない');
  process.exit(1);
}

const list: { file: string; d: PatchDraft }[] = [];
const readNg: string[] = [];
for (const f of files) {
  try {
    list.push({ file: f, d: JSON.parse(fs.readFileSync(f, 'utf8')) as PatchDraft });
  } catch (e) {
    readNg.push(`${f}: JSON として読めない: ${e instanceof Error ? e.message : String(e)}`);
  }
}
const problems = [...readNg, ...checkPatchDrafts(list, { apply: APPLY, webhookOff: WEBHOOK_OFF })];
console.log(`[patch-explainer-content] ${files.length} 件`);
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

runPatch(list.map((x) => x.d), { base: `https://${SERVICE_DOMAIN}.microcms.io/api/v1/explainer`, apiKey: API_KEY, apply: APPLY, explain: EXPLAIN }, realIo())
  .then((r) => {
    if (r.held > 0) process.exit(1);
  })
  .catch((e) => {
    console.error(`  FATAL ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
  });

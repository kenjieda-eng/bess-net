#!/usr/bin/env tsx
/**
 * scripts/post-explainer-json.ts — 解説（microCMS explainer）を JSON ファイルから POST する（指標の読み方便・2026-12-19。
 *   道具の便・2026-12-20 で複数ファイルに対応: 週ごとの新しい記事 2〜3 本を 1 回で流す）
 *
 * 使い方（値はシェルに読み込むだけで表示しない）:
 *   npx tsx scripts/post-explainer-json.ts <json...> --check-only   … 形の検査だけ（env 不要・microCMS に触れない）
 *   set -a && . ./.env.local && set +a
 *   npx tsx scripts/post-explainer-json.ts <json...>                … 既定は dry run: 形の検査＋同じ slug の有無（1 本 GET 1 回）。書かない
 *   npx tsx scripts/post-explainer-json.ts <json...> --apply        … 1 本 POST 1 回（同じ slug があれば何もしない）
 *   <json...> は 1 つでも複数でもよい。1 つでも形の検査で NG なら、microCMS には何も聞かず何も書かない（全部か 0 か）。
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
 *   - 複数のときの約束（道具の便・2026-12-20）: ファイルの間で slug が重なれば NG。POST と POST の間は 1 秒あける。
 *     POST のあと category を読み戻し（2 秒後から 3 秒おき 6 回まで）、空なら FATAL で止める（#106 の黙って捨てられる事故の見張り）。
 *     21 本以上を --apply するときは --webhook-off（EDAさんが webhook を OFF にした合図）が要る（一括 PATCH と同じ決まり）。
 *     途中で止まっても、もう一度流せば書けた分は skip になる。
 *   - API キーは表示しない（エラー文にも出さない）。
 * JSON の形: { slug, title, category: string[], lead, body, sources, relatedTerms }（既存の explainer と同じ欄）
 * 中身（形の検査・POST・読み戻し）は scripts/lib/explainer-content-tools.ts。試験は scripts/test-explainer-content-tools.ts。
 */
import * as fs from 'node:fs';
import { checkPostDraft, realIo, runPost, type PostDraft } from './lib/explainer-content-tools';
export {};

const args = process.argv.slice(2);
const files = args.filter((a) => !a.startsWith('--'));
const CHECK_ONLY = args.includes('--check-only');
const APPLY = args.includes('--apply');
const WEBHOOK_OFF = args.includes('--webhook-off');
if (files.length === 0) {
  console.error('使い方: npx tsx scripts/post-explainer-json.ts <json...> [--check-only | --apply [--webhook-off]]（既定は dry run）');
  process.exit(1);
}
if (APPLY && (CHECK_ONLY || args.includes('--dry-run'))) {
  console.error('--apply と --check-only／--dry-run は一緒に付けない');
  process.exit(1);
}
if (APPLY && files.length > 20 && !WEBHOOK_OFF) {
  console.error(`${files.length} 本を一度に POST するときは、EDAさんが webhook を OFF にしてから --webhook-off を付ける（20 本まではそのまま）`);
  process.exit(1);
}

const drafts: PostDraft[] = [];
let shapeNg = 0;
for (const file of files) {
  let d: PostDraft;
  try {
    d = JSON.parse(fs.readFileSync(file, 'utf8')) as PostDraft;
  } catch (e) {
    console.log(`[post-explainer-json] ${file}`);
    console.error(`  NG JSON として読めない: ${e instanceof Error ? e.message : String(e)}`);
    shapeNg++;
    continue;
  }
  const { problems, notes, summary } = checkPostDraft(d);
  for (const n of notes) console.warn(`  注意 ${n}`);
  console.log(`[post-explainer-json] ${file}`);
  console.log(`  ${summary}`);
  if (problems.length) {
    shapeNg++;
    for (const p of problems) console.error(`  NG ${p}`);
    continue;
  }
  console.log('  ok 形の検査');
  drafts.push(d);
}
const count = new Map<string, number>();
for (const d of drafts) count.set(d.slug, (count.get(d.slug) ?? 0) + 1);
const dup = [...count].filter(([, n]) => n > 1).map(([s]) => s);
if (dup.length) {
  shapeNg++;
  console.error(`  NG ファイルの間で slug が重なる: ${dup.join('・')}`);
}
if (shapeNg > 0) {
  console.error(`  形の検査で NG ${shapeNg} 件。microCMS には何も聞かず、何も書かない`);
  process.exit(1);
}
if (CHECK_ONLY) {
  if (files.length > 1) console.log(`  計: 形の検査 ok ${drafts.length} 本（--check-only）`);
  process.exit(0);
}

const SERVICE_DOMAIN = process.env.MICROCMS_SERVICE_DOMAIN;
const API_KEY = process.env.MICROCMS_API_KEY;
if (!SERVICE_DOMAIN || !API_KEY) {
  console.error('  MICROCMS_SERVICE_DOMAIN と MICROCMS_API_KEY が要る（.env.local をシェルに読み込む。値は表示しない）');
  process.exit(1);
}

runPost(drafts, { base: `https://${SERVICE_DOMAIN}.microcms.io/api/v1/explainer`, apiKey: API_KEY, apply: APPLY }, realIo()).catch((e) => {
  console.error(`  FATAL ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
});

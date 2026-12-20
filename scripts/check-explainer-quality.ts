#!/usr/bin/env tsx
/**
 * scripts/check-explainer-quality.ts — 解説の「合格の線」を機械で見る（道具の便・2026-12-20）
 *
 * 12/20 のチーム議論（解説記事のアクセスと直しと毎月10本の作り方）で決めた線を、1 本ずつ確かめる。microCMS には触れない。
 *
 * 使い方:
 *   npx tsx scripts/check-explainer-quality.ts <json> [<json> ...] [--overlap-with <txt>]
 *     --overlap-with: 本文と 15 字以上重なる所が無いかを見る相手の文（契約レポートの書き出し等。リポジトリの外に置く）
 *
 * JSON の形:
 *   新しい記事（POST 用）: { slug, title, category, lead, body, sources, relatedTerms }          → 枠は new
 *   直し（PATCH 用）    : { slug, baseRevisedAt, tier: "A"|"B"|"C", title?, lead?, body?, sources?, relatedTerms? }
 *
 * 合格の線（NG は exit 1。WARN は止めない。中身は scripts/lib/explainer-content-tools.ts の checkQuality・試験は scripts/test-explainer-content-tools.ts）:
 *   本文の字数（タグを除く）  new・A 2,500 以上（4,500 を超えたら WARN）／B 1,800 以上／C 1,500 以上
 *   見出し（h2）              new・A 4 以上／B・C 3 以上
 *   表                        new・A 表 1 つ以上／B・C 表か箇条 1 つ以上
 *   よくある質問              h2「よくある質問」の下に h3 の問いが 3〜6
 *   内部リンク                new・A・B 3 本以上／C 2 本以上。行き先は src/app にあるルート
 *   出典の URL                new・A 2 件以上／B・C 1 件以上（出典欄を送るとき）
 *   題名                      45 字まで（33 字を超えたら WARN）
 *   導入                      170 字まで。最初の 1 文が 90 字を超えたら WARN（定義か結論を短く）
 *   禁止                      script・style 属性（NG）／「仲介」（WARN: RAUL の役割を仲介と呼ばない決まり。文脈を確かめる）
 *   EPRX の数字               「円/ΔkW・30分」があれば WARN（運営元からのご案内を並べない記事。next-step-explainers に入れない）
 *   直しで本文を送らないとき   WARN（今の本文のまま。本文の線はこの検査では見ていない）
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { checkQuality, type QualityDraft } from './lib/explainer-content-tools';
export {};

const args = process.argv.slice(2);
const oi = args.indexOf('--overlap-with');
const overlapFile = oi >= 0 ? args[oi + 1] : null;
const files = args.filter((a, i) => !a.startsWith('--') && !(oi >= 0 && i === oi + 1));
if (files.length === 0) {
  console.error('使い方: npx tsx scripts/check-explainer-quality.ts <json> [<json> ...] [--overlap-with <txt>]');
  process.exit(1);
}

const overlapWith = overlapFile ? fs.readFileSync(overlapFile, 'utf8') : null;
let anyNg = false;
for (const file of files) {
  let d: QualityDraft;
  try {
    d = JSON.parse(fs.readFileSync(file, 'utf8')) as QualityDraft;
  } catch (e) {
    console.log(`[check-explainer-quality] ${path.basename(file)}`);
    console.log(`  NG   JSON として読めない: ${e instanceof Error ? e.message : String(e)}`);
    anyNg = true;
    continue;
  }
  const { tier, ng, warn, summary } = checkQuality(d, { overlapWith });
  console.log(`[check-explainer-quality] ${path.basename(file)}（${d.slug}・枠 ${tier}）${summary ? `: ${summary}` : ''}`);
  for (const w of warn) console.log(`  WARN ${w}`);
  for (const n of ng) console.log(`  NG   ${n}`);
  if (ng.length === 0) console.log('  ok   合格の線');
  if (ng.length) anyNg = true;
}
if (anyNg) process.exit(1);

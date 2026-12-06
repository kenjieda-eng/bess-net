#!/usr/bin/env tsx
/**
 * scripts/verify-kikan-location.ts — 基幹系統の変電所の県（src/data/kikan-location-map.json）の検査（アクセス議論 §11 案 C・2026-12-05・prebuild）
 *
 * 1. 表の各項目: 県が 47 都道府県のどれか・根拠の一言・出典（https の URL・題名・発表者・日付・一次の言葉）がある。
 * 2. 一覧の静的データ（prebuild の build:substations の出力＝src/lib/generated/grid-area-lists.json）で:
 *    - 表の各項目の external_id の行が 1 行以上あり、行の名前が表の名前と同じ（No. の付け替えで別の変電所に県が付くのを止める）。
 *    - その行の県が表の県と同じで、設備区分は「基幹系統」のまま（normalizeSubstationPlace の 1 か所で導出・#119）。
 *    - 基幹系統で県のある行は、関西の対応表か、この表のどちらかで県が決まっている（ほかの道で県が付いていない）。
 * 3. ブラウザの部品（'use client'）が kikan-location を import していない（表をブラウザに送らない）。
 *
 * microCMS へのアクセスなし・ネットに出ない。問題があれば exit 1。
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { kikanLocationEntries } from '../src/lib/kikan-location';
import { kansaiPrefectureOf } from '../src/lib/kansai-prefecture';
import { REAL_PREFECTURES, KIKAN_FACILITY_CLASS } from '../src/lib/grid-prefecture';
export {};

const TAG = '[verify:kikan-location]';
const problems: string[] = [];
const entries = kikanLocationEntries();

// 1
for (const [k, e] of Object.entries(entries)) {
  if (k !== k.normalize('NFKC').trim()) problems.push(`${k}: 鍵が NFKC でない（引けない）`);
  if (!REAL_PREFECTURES.has(e.p)) problems.push(`${k}: 県が 47 都道府県の外「${e.p}」`);
  if (!e.name || !e.label) problems.push(`${k}: 名前か根拠の一言が空`);
  if (!/^https:\/\//.test(e.src?.url ?? '')) problems.push(`${k}: 出典の URL が https でない`);
  if (!e.src?.title || !e.src?.publisher || !e.src?.date || !e.src?.quote) problems.push(`${k}: 出典の題名・発表者・日付・一次の言葉のどれかが空`);
  if (e.place && !e.place.startsWith(e.p)) problems.push(`${k}: 所在地「${e.place}」が県「${e.p}」で始まらない`);
}

// 2
type Row = { slug: string; name: string; external_id: string | null; prefecture: string | null; facility_class: string | null };
const lists = JSON.parse(fs.readFileSync('src/lib/generated/grid-area-lists.json', 'utf8')) as { by_area: Record<string, Row[]> };
const rows = Object.values(lists.by_area).flat();
if (rows.length < 7000) problems.push(`一覧の行が ${rows.length} 件（少なすぎる）`);
const key = (r: Row) => (r.external_id ?? '').normalize('NFKC').trim();
let hit = 0;
for (const [k, e] of Object.entries(entries)) {
  const rs = rows.filter((r) => key(r) === k);
  if (!rs.length) problems.push(`${k}（${e.name}）: 一覧に行が無い`);
  for (const r of rs) {
    hit++;
    if (r.name !== e.name) problems.push(`${r.slug}: 行の名前「${r.name}」・表の名前「${e.name}」（No. の付け替えの疑い）`);
    if (r.prefecture !== e.p) problems.push(`${r.slug}: 一覧の県 ${r.prefecture}・表 ${e.p}`);
    if (r.facility_class !== KIKAN_FACILITY_CLASS) problems.push(`${r.slug}: 設備区分が ${r.facility_class}（基幹系統のはず）`);
  }
}
for (const r of rows) {
  if (r.facility_class !== KIKAN_FACILITY_CLASS || !r.prefecture) continue;
  if (kansaiPrefectureOf(r.external_id)) continue;
  if (entries[key(r)]) continue;
  problems.push(`${r.slug}: 基幹系統なのに、関西の対応表にもこの表にも無い道で県（${r.prefecture}）が付いている`);
}

// 3
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? walk(path.join(d, x.name)) : /\.(tsx?|jsx?)$/.test(x.name) ? [path.join(d, x.name)] : []));
for (const f of [...walk('src/components'), ...walk('src/app')]) {
  const t = fs.readFileSync(f, 'utf8');
  if (/^['"]use client['"]/m.test(t) && /from ['"][^'"]*kikan-location['"]/.test(t)) problems.push(`${f}: ブラウザの部品が kikan-location を import している`);
}

console.log(`${TAG} 表 ${Object.keys(entries).length} 項目・一覧で当たった行 ${hit} 件`);
if (problems.length) {
  console.error(`${TAG} NG ${problems.length}`);
  for (const p of problems.slice(0, 30)) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`${TAG} ok   県は 47 都道府県・出典あり・一覧の行の名前と県が表と同じ（1 回だけ導出）・ほかの道で基幹系統に県が付いていない・ブラウザの部品は表を読まない`);

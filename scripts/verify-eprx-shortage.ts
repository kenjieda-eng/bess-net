#!/usr/bin/env tsx
/**
 * scripts/verify-eprx-shortage.ts — 月次の不足率（手転記）の検査（指標の読み方便・2026-12-19）
 *
 * src/data/eprx-monthly-shortage.json（EPRX 年報の各商品の不足率の表の転記）を、/tracker/imbalance が月次の表に出す。
 * 同じページの年次の不足率は EIC カタログ（src/data/eic/balancing-shortage-*.json）から出しているので、
 * 年報の表の「年間」とカタログの年次がずれると、読者には同じページで辻褄の合わない組が出る。**機械が気づく形**を持たせる。
 *
 *   軸1（形）: 6 商品 × 2 年度（ページが出す年度＝BALANCING_FY_DATE のキー）× 12 か月がそろう・値は 0〜100 の数・
 *        出典（PDF の URL・ページ・見出し・sha256）が書いてある。→ 欠けたら exit 1（手転記の側の誤り）。
 *   軸2（突き合わせ）: 表の「年間」＝カタログの年次の値（小数 1 位）。→ ずれは警告（exit 0）。--strict のときは exit 1。
 *        カタログが無い（生成前）ときも警告。カタログの改訂でビルドを止めないため（verify:eprx-monthly と同じ考え方）。
 *
 * 実行: npm run verify:eprx-shortage（prebuild でも走る）。便の確かめでは --strict を付ける。
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { BALANCING_FY_DATE } from '../src/lib/balancing-fallback';
export {};

const ROOT = process.cwd();
const DATA = path.join(ROOT, 'src', 'data', 'eprx-monthly-shortage.json');
const EIC_DIR = path.join(ROOT, 'src', 'data', 'eic');
const STRICT = process.argv.includes('--strict');
const PRODUCTS = ['primary', 'secondary-1', 'secondary-2', 'tertiary-1', 'tertiary-2', 'composite'] as const;
const MONTHS = ['4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月', '1月', '2月', '3月'] as const;
const FY_KEYS = Object.keys(BALANCING_FY_DATE) as (keyof typeof BALANCING_FY_DATE)[];

type Year = { months: Record<string, number>; annual: number };
type Product = { product_ja: string; catalog_series: string; pdf_page: number; page_heading: string; note: string | null; years: Record<string, Year> };
type Data = { _meta: Record<string, string>; pdf: { published_url: string; sha256: string; source_page: string }; products: Record<string, Product> };

const problems: string[] = [];
const warnings: string[] = [];
const isPct = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100;

const data = JSON.parse(fs.readFileSync(DATA, 'utf8')) as Data;
if (!/^https:\/\/www\.eprx\.or\.jp\//.test(data.pdf?.published_url ?? '')) problems.push('pdf.published_url が EPRX の URL でない');
if (!/^[0-9a-f]{64}$/.test(data.pdf?.sha256 ?? '')) problems.push('pdf.sha256 が無い');
for (const key of Object.keys(data.products)) {
  if (!(PRODUCTS as readonly string[]).includes(key)) problems.push(`知らない商品 ${key}`);
}
let cells = 0;
for (const key of PRODUCTS) {
  const p = data.products[key];
  if (!p) { problems.push(`商品 ${key} が無い`); continue; }
  if (!(p.pdf_page > 0) || !p.page_heading?.includes('取引実績')) problems.push(`${key}: 出典のページ・見出しが無い`);
  if (p.catalog_series !== `balancing-shortage-${key}`) problems.push(`${key}: catalog_series が ${p.catalog_series}`);
  for (const fy of FY_KEYS) {
    const y = p.years?.[fy];
    if (!y) { problems.push(`${key}: ${fy} が無い`); continue; }
    for (const m of MONTHS) {
      if (!isPct(y.months?.[m])) problems.push(`${key} ${fy} ${m}: 0〜100 の数でない（${String(y.months?.[m])}）`);
      else cells++;
    }
    if (Object.keys(y.months ?? {}).length !== MONTHS.length) problems.push(`${key} ${fy}: 月の数が ${Object.keys(y.months ?? {}).length}`);
    if (!isPct(y.annual)) problems.push(`${key} ${fy}: 年間が 0〜100 の数でない`);
    // 軸2: カタログの年次
    const cat = path.join(EIC_DIR, `balancing-shortage-${key}.json`);
    if (!fs.existsSync(cat)) { warnings.push(`カタログが無い: balancing-shortage-${key}.json（生成前なら正常）`); continue; }
    const pts = (JSON.parse(fs.readFileSync(cat, 'utf8')) as { points?: { date: string; value: number | null }[] }).points ?? [];
    const pt = pts.find((x) => x.date.startsWith(BALANCING_FY_DATE[fy]));
    if (!pt || pt.value === null) warnings.push(`${key} ${fy}: カタログに年次の点が無い`);
    else if (Math.round(pt.value * 10) !== Math.round(y.annual * 10)) warnings.push(`${key} ${fy}: 年間 ${y.annual} ≠ カタログ ${pt.value}`);
  }
}

for (const w of warnings) console.warn(`[verify:eprx-shortage] WARN ${w}`);
for (const p of problems) console.error(`[verify:eprx-shortage] NG   ${p}`);
if (problems.length > 0 || (STRICT && warnings.length > 0)) process.exit(1);
console.log(`[verify:eprx-shortage] ok   ${PRODUCTS.length} 商品 × ${FY_KEYS.length} 年度 × 12 か月（${cells} セル）${warnings.length ? `・警告 ${warnings.length}` : '・年間＝カタログの年次'}`);

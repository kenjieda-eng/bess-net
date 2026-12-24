#!/usr/bin/env tsx
/**
 * scripts/test-article-tables.ts — 記事の本文の表を箱で包む関数（src/lib/article-tables.ts）の試験（2026-12-24）
 * 実行: npx tsx scripts/test-article-tables.ts（失敗があれば exit 1）
 */
import * as fs from 'node:fs';
import { wrapArticleTables } from '../src/lib/article-tables';
export {};

let pass = 0;
let fail = 0;
const ok = (c: boolean, name: string) => {
  if (c) pass++;
  else {
    fail++;
    console.error(`  NG ${name}`);
  }
};
const cell = (t: string, n: number, s = 'x') => Array.from({ length: n }, () => `<${t} colspan="1" rowspan="1"><p>${s}</p></${t}>`).join('');
const table = (n: number) => `<table><tbody><tr>${cell('th', n)}</tr><tr>${cell('td', n)}</tr></tbody></table>`;

ok(wrapArticleTables('') === '', '空の本文');
ok(wrapArticleTables('<p>表という字だけ</p>') === '<p>表という字だけ</p>', '表の無い本文は変えない');
ok(wrapArticleTables(table(3)) === `<div class="article-table" data-cols="3">${table(3)}</div>`, '3 列: 箱と列の数だけ');
ok(wrapArticleTables(table(4)) === `<div class="article-table" data-cols="4" tabindex="0" role="region" aria-label="表（横に動かせます）">${table(4)}</div>`, '4 列: キーボードでも横に動かせる');
ok(wrapArticleTables(table(9)).includes('data-cols="6"'), '7 列以上は 6 と同じ扱い');
const two = `<h2>a</h2>${table(2)}<p>間の文</p>${table(5)}<p>終わり</p>`;
const out = wrapArticleTables(two);
ok((out.match(/class="article-table"/g) ?? []).length === 2 && out.includes('</div><p>間の文</p><div'), '表が 2 つなら 1 つずつ包む');
ok(out.replace(/<div class="article-table"[^>]*>|<\/div>/g, '') === two, '箱のほかは 1 文字も変えない');
ok(wrapArticleTables('<table class="x"><thead><tr><th>a</th><th>b</th></tr></thead></table>').startsWith('<div class="article-table" data-cols="2"><table class="x">'), '属性のある表');

// 本文を出す 7 種類のページが、この関数を通していること・CSS の決まりが在ること
for (const p of ['explainer/[slug]', 'lv/invest/[slug]', 'news/[slug]', 'info/[slug]', 'projects/[slug]', 'subsidies/[slug]', 'glossary/[slug]']) {
  const s = fs.readFileSync(`src/app/${p}/page.tsx`, 'utf8');
  ok(/className="article-body"[\s\S]{0,260}?__html: wrapArticleTables\(/.test(s), `${p}: 本文を wrapArticleTables に通す`);
}
const css = fs.readFileSync('src/app/globals.css', 'utf8');
for (const sel of ['.article-table {', '.article-table th,', ".article-table[data-cols='4'] table {", ".article-table[data-cols='6'] table {"]) ok(css.includes(sel), `globals.css に ${sel}`);

console.log(`[test-article-tables] ${pass} 件 ok・${fail} 件 NG`);
if (fail) process.exit(1);

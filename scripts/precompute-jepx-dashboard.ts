#!/usr/bin/env tsx
/**
 * scripts/precompute-jepx-dashboard.ts — /market/jepx の「直近 30 日の動きと、値差の試算」のデータを作る（2026-12-07・模擬データの置き換えの便）
 *
 * prebuild で precompute-eic-data の後に走る（build:jepx-dashboard）。
 * src/data/eic の JEPX 日次 50 系列（平均・高い 8 コマの平均・安い 8 コマの平均・4 時間ぶんの値差・2 時間ぶんの値差 × 10 か所）から、
 * src/lib/jepx-dashboard.ts の関数で、直近 30 日ぶんの日ごとの値と、そろった直近 12 か月の月ごとの平均を取り出して
 * src/lib/generated/jepx-dashboard.json に書く。ページはこの小さな生成物だけを読み、ブラウザの部品へ props で渡す
 * （50 系列・約 13MB をページに入れない）。microCMS・ネットには出ない。
 *
 * ★系列が読めないときも止めない（WARN を出し、読めた分だけで作る。1 本も読めなければ日数 0 の生成物＝画面は「読み込めませんでした」）。
 *   このページは URL が消えるわけではないので、ビルドは通す（週次メモの build:market-weekly とは違う）。
 *
 * 実行: npm run build:jepx-dashboard（手動: npx tsx scripts/precompute-jepx-dashboard.ts）
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { buildJepxDashData, dashSeriesIds, type DashSeriesLike } from '../src/lib/jepx-dashboard';
import { jepxNoticeLines } from '../src/lib/eic-license';
import { todayJst } from '../src/lib/eic-date';
export {};

const TAG = '[jepx-dashboard]';
const EIC = path.join(process.cwd(), 'src', 'data', 'eic');
const OUT = path.join(process.cwd(), 'src', 'lib', 'generated', 'jepx-dashboard.json');

type SeriesFile = DashSeriesLike & { meta?: { license_notice?: string } };

const series: SeriesFile[] = [];
const bad: string[] = [];
for (const id of dashSeriesIds()) {
  try {
    const s = JSON.parse(fs.readFileSync(path.join(EIC, `${id}.json`), 'utf8')) as SeriesFile;
    if (s.id !== id || !Array.isArray(s.points) || s.points.length === 0) bad.push(id);
    else series.push(s);
  } catch {
    bad.push(id);
  }
}
if (bad.length > 0) console.warn(`${TAG} ★WARN JEPX の系列 ${bad.length} 本が読めない（${bad.slice(0, 5).join(', ')}${bad.length > 5 ? '…' : ''}）。読めた ${series.length} 本だけで作る`);

const runDate = todayJst();
// 出所の行は、平均の系列（システム）の license_notice を逐語で（空なら src/lib/eic-license.ts の既定の文）
const noticeLines = jepxNoticeLines(series.find((s) => s.id === 'jepx-spot-system')?.meta?.license_notice);
const out = buildJepxDashData(series, runDate, noticeLines);

fs.mkdirSync(path.dirname(OUT), { recursive: true }); // 新規クローンには出力フォルダ自体が無い
fs.writeFileSync(OUT, JSON.stringify(out) + '\n');
console.log(
  `${TAG} 日 ${out.days.length} 日（${out.days[0] ?? '—'}〜${out.days[out.days.length - 1] ?? '—'}）・月 ${out.months.length} か月（${out.months[0] ?? '—'}〜${out.months[out.months.length - 1] ?? '—'}）・集計した日 ${runDate} → ${path.relative(process.cwd(), OUT)}（${fs.statSync(OUT).size.toLocaleString('en-US')} bytes）`,
);

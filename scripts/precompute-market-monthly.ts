#!/usr/bin/env tsx
/**
 * scripts/precompute-market-monthly.ts — 蓄電所マーケット月報の号を作る（2026-12-06 のチーム議論 §0 結論 3・月報の便）
 *
 * prebuild で build:market-weekly・build:jepx-dashboard の後に走る（build:market-monthly）。
 * 週次メモと同じ JEPX 日次 40 系列（src/data/eic・平均・4 時間ぶんの値差・2 時間ぶんの値差・安い 8 コマの平均 × 10 か所）を読み、
 * src/lib/market-monthly.ts の関数で号を作って src/lib/generated/market-monthly.json に書く。
 * ページ（/market/monthly・/market/monthly/[month]）とサイトマップは、この小さな生成物だけを読む。microCMS・ネットには出ない。
 *
 * ★40 系列のどれかが無い・読めない・点が 0 のときは exit 1（ビルドを止める）。週次メモ（precompute-market-weekly）と同じ理由:
 *   止めないと、号が 0 本のままデプロイされ、出ていた号の URL が次のビルドまで 404 になる。
 * ★データが遅れているだけ（新しい月の日がそろわない）のときは止めない。その月の号がまだ出ないだけ。
 *
 * 実行: npm run build:market-monthly（手動: npx tsx scripts/precompute-market-monthly.ts）
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { toJepxDaily, weeklySeriesIds, type SeriesLike } from '../src/lib/market-weekly';
import { MONTHLY_FIRST, buildMonth, listMonths, monthSentences, type MarketMonthlyFile, type MonthlyNote } from '../src/lib/market-monthly';
import { jepxNoticeLines } from '../src/lib/eic-license';
import { todayJst } from '../src/lib/eic-date';
export {};

const TAG = '[market-monthly]';
const EIC = path.join(process.cwd(), 'src', 'data', 'eic');
const OUT = path.join(process.cwd(), 'src', 'lib', 'generated', 'market-monthly.json');
const NOTES = path.join(process.cwd(), 'src', 'data', 'market-monthly-notes.json');

type SeriesFile = SeriesLike & { meta?: { license_notice?: string } };

const series: SeriesFile[] = [];
const bad: string[] = [];
for (const id of weeklySeriesIds()) {
  const p = path.join(EIC, `${id}.json`);
  try {
    const s = JSON.parse(fs.readFileSync(p, 'utf8')) as SeriesFile;
    if (s.id !== id || !Array.isArray(s.points) || s.points.length === 0) bad.push(`${id}（中身が空か、id が違う）`);
    else series.push(s);
  } catch {
    bad.push(`${id}（ファイルが無いか、読めない）`);
  }
}
if (bad.length > 0) {
  console.error(`${TAG} FAIL: JEPX の系列 ${bad.length} 本が使えない（precompute-eic-data の取得の失敗の疑い）。号を 0 本にしないため、ビルドを止める`);
  for (const b of bad.slice(0, 10)) console.error(`  - ${b}`);
  process.exit(1);
}

const runDate = todayJst();
const data = toJepxDaily(series);
const months = listMonths(data, MONTHLY_FIRST, runDate);

const notesFile = JSON.parse(fs.readFileSync(NOTES, 'utf8')) as { months?: Record<string, MonthlyNote> };
const notes = notesFile.months ?? {};

// 出所の行は、平均の系列（システム）の license_notice を逐語で（空なら src/lib/eic-license.ts の既定の文）
const spotSystem = series.find((s) => s.id === 'jepx-spot-system');
const noticeLines = jepxNoticeLines(spotSystem?.meta?.license_notice);

const out: MarketMonthlyFile = { run_date: runDate, notice_lines: noticeLines, months, issues: {} };
for (const m of months) {
  const report = buildMonth(data, m);
  if (!report) {
    console.error(`${TAG} FAIL: 号 ${m} が作れない（一覧にあるのに、月の全部の日がそろっていない）`);
    process.exit(1);
  }
  out.issues[m] = { report, sentences: monthSentences(report), note: notes[m] ?? null };
}
const orphan = Object.keys(notes).filter((m) => !months.includes(m));
if (orphan.length > 0) console.warn(`${TAG} ★WARN 号が無い月の読みもの: ${orphan.join('・')}（その月の号が出るまで、画面には出ない）`);

fs.mkdirSync(path.dirname(OUT), { recursive: true }); // 新規クローンには出力フォルダ自体が無い
fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
const dates = Object.keys(data.spot.system).sort();
console.log(
  `${TAG} 号 ${months.length} 本（最新 ${months[0] ?? 'なし'}）・月の読みもの ${months.filter((m) => notes[m]).length} 本・集計した日 ${runDate}・平均の系列は ${dates[dates.length - 1]} の受渡分まで → ${path.relative(process.cwd(), OUT)}（${fs.statSync(OUT).size.toLocaleString('en-US')} bytes）`,
);

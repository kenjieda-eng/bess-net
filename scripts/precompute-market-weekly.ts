#!/usr/bin/env tsx
/**
 * scripts/precompute-market-weekly.ts — JEPX 週次マーケットメモの号を作る（2026-12-06 のチーム議論・週次メモの便）
 *
 * prebuild で precompute-eic-data の後に走る（build:market-weekly）。
 * src/data/eic の JEPX 日次 40 系列（平均・4 時間ぶんの値差・2 時間ぶんの値差・安い 8 コマの平均 × 10 か所）を読み、
 * src/lib/market-weekly.ts の関数で号を作って src/lib/generated/market-weekly.json に書く。
 * ページ（/market/weekly・/market/weekly/[week]）とサイトマップは、この小さな生成物だけを読む
 * （40 系列・約 10MB をページの束に入れない）。microCMS・ネットには出ない。
 *
 * ★40 系列のどれかが無い・読めない・点が 0 のときは exit 1（ビルドを止める）。
 *   止めないと、号が 0 本のままデプロイされ、出ていた号の URL が次のビルドまで 404 になる。
 *   止めれば本番は前のデプロイのまま残り、毎朝の再ビルドの予備の回がやり直す。
 * ★データが遅れているだけ（新しい週の 7 日がそろわない）のときは止めない。その週の号がまだ出ないだけ。
 *
 * 実行: npm run build:market-weekly（手動: npx tsx scripts/precompute-market-weekly.ts）
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  WEEKLY_FIRST_MONDAY,
  buildWeek,
  listWeeks,
  toJepxDaily,
  weekSentences,
  weeklySeriesIds,
  type MarketWeeklyFile,
  type SeriesLike,
  type WeeklyNote,
} from '../src/lib/market-weekly';
import { jepxNoticeLines } from '../src/lib/eic-license';
import { todayJst } from '../src/lib/eic-date';
export {};

const TAG = '[market-weekly]';
const EIC = path.join(process.cwd(), 'src', 'data', 'eic');
const OUT = path.join(process.cwd(), 'src', 'lib', 'generated', 'market-weekly.json');
const NOTES = path.join(process.cwd(), 'src', 'data', 'market-weekly-notes.json');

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
const weeks = listWeeks(data, WEEKLY_FIRST_MONDAY, runDate);

const notesFile = JSON.parse(fs.readFileSync(NOTES, 'utf8')) as { weeks?: Record<string, WeeklyNote> };
const notes = notesFile.weeks ?? {};

// 出所の行は、平均の系列（システム）の license_notice を逐語で（空なら src/lib/eic-license.ts の既定の文）
const spotSystem = series.find((s) => s.id === 'jepx-spot-system');
const noticeLines = jepxNoticeLines(spotSystem?.meta?.license_notice);
const otherNotices = new Set(series.map((s) => (s.meta?.license_notice ?? '').trim()));
if (otherNotices.size > 1) console.warn(`${TAG} ★WARN 40 系列の license_notice が ${otherNotices.size} 通りある（画面にはシステムプライスの系列の文を出す）`);

const out: MarketWeeklyFile = { run_date: runDate, notice_lines: noticeLines, weeks, issues: {} };
for (const m of weeks) {
  const report = buildWeek(data, m);
  if (!report) {
    console.error(`${TAG} FAIL: 号 ${m} が作れない（一覧にあるのに 7 日そろっていない）`);
    process.exit(1);
  }
  out.issues[m] = { report, sentences: weekSentences(report), note: notes[m] ?? null };
}

fs.mkdirSync(path.dirname(OUT), { recursive: true }); // 新規クローンには出力フォルダ自体が無い
fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
const dates = Object.keys(data.spot.system).sort();
console.log(
  `${TAG} 号 ${weeks.length} 本（最新 ${weeks[0] ?? 'なし'}）・見どころ ${weeks.filter((m) => notes[m]).length} 本・集計した日 ${runDate}・平均の系列は ${dates[dates.length - 1]} の受渡分まで → ${path.relative(process.cwd(), OUT)}（${fs.statSync(OUT).size.toLocaleString('en-US')} bytes）`,
);

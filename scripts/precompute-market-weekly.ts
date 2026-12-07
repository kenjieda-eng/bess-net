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
 * 参考の表（その週の気温と日照時間・気象庁・2026-12-07 の便で追加）
 *   EIC Data の気象庁の日次 18 系列（日平均気温・日照時間 × 9 か所の気象官署）を読み、号ごとに週の平均と合計を付ける。
 *   9 か所とも 7 日そろった週だけ（気象庁の値は 1〜2 日おくれるので、号が出た 2 日ほど後から付く）。
 *   ★こちらは、系列が読めない・観測点の名前がカタログと違う、のときも止めない（天気を載せないだけ。WARN を出す）。
 *
 * 実行: npm run build:market-weekly（手動: npx tsx scripts/precompute-market-weekly.ts）
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  WEEKLY_FIRST_MONDAY,
  buildWeek,
  buildWeekWeather,
  listWeeks,
  toJepxDaily,
  toWeatherDaily,
  weatherSeriesProblems,
  weekSentences,
  weeklySeriesIds,
  weeklyWeatherSeriesIds,
  type MarketWeeklyFile,
  type SeriesLike,
  type WeatherDaily,
  type WeatherSeriesLike,
  type WeeklyNote,
} from '../src/lib/market-weekly';
import { jepxNoticeLines, licenseNoticeLines } from '../src/lib/eic-license';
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

// 参考の表（気温と日照時間）: 18 系列が全部読め、観測点の名前がカタログの系列の名前と同じときだけ使う。だめなら載せない（止めない）
let weather: WeatherDaily | null = null;
let weatherNoticeLines: string[] = [];
{
  const ws: WeatherSeriesLike[] = [];
  for (const id of weeklyWeatherSeriesIds()) {
    try {
      ws.push(JSON.parse(fs.readFileSync(path.join(EIC, `${id}.json`), 'utf8')) as WeatherSeriesLike);
    } catch {
      /* 読めない系列は weatherSeriesProblems が「無い」と数える */
    }
  }
  const wbad = weatherSeriesProblems(ws);
  if (wbad.length > 0) {
    console.warn(`${TAG} ★WARN 気象庁の系列が使えない（${wbad.length} 件・${wbad.slice(0, 3).join('／')}）。号に気温と日照時間を載せない`);
  } else {
    weather = toWeatherDaily(ws);
    weatherNoticeLines = licenseNoticeLines(ws[0].meta?.license_notice);
  }
}

const out: MarketWeeklyFile = { run_date: runDate, notice_lines: noticeLines, weather_notice_lines: [], weeks, issues: {} };
let weatherCount = 0;
for (const m of weeks) {
  const report = buildWeek(data, m);
  if (!report) {
    console.error(`${TAG} FAIL: 号 ${m} が作れない（一覧にあるのに 7 日そろっていない）`);
    process.exit(1);
  }
  const ww = weather ? buildWeekWeather(weather, m) : null;
  if (ww) weatherCount++;
  out.issues[m] = { report, sentences: weekSentences(report), note: notes[m] ?? null, weather: ww };
}
// 出所の行は、天気を 1 号でも載せたときだけ付ける
if (weatherCount > 0) out.weather_notice_lines = weatherNoticeLines;

fs.mkdirSync(path.dirname(OUT), { recursive: true }); // 新規クローンには出力フォルダ自体が無い
fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
const dates = Object.keys(data.spot.system).sort();
console.log(
  `${TAG} 号 ${weeks.length} 本（最新 ${weeks[0] ?? 'なし'}）・見どころ ${weeks.filter((m) => notes[m]).length} 本・気温と日照時間 ${weatherCount} 本・集計した日 ${runDate}・平均の系列は ${dates[dates.length - 1]} の受渡分まで → ${path.relative(process.cwd(), OUT)}（${fs.statSync(OUT).size.toLocaleString('en-US')} bytes）`,
);

#!/usr/bin/env tsx
/**
 * scripts/verify-market-weekly.ts — JEPX 週次マーケットメモの検査（2026-12-06 のチーム議論・週次メモの便・prebuild）
 *
 * 1. 日付の計算（月曜・週の 7 日・年またぎ・52 週前）と丸め。
 * 2. 生成物（src/lib/generated/market-weekly.json）が、src/data/eic の 40 系列からこの場で作り直したものと同じ
 *    （号の一覧・号ごとの表の値・定型の文）。
 * 3. 号の一覧: 全部が月曜・最初の号（WEEKLY_FIRST_MONDAY）以降・新しい順・10 か所で 7 日そろっている・
 *    日曜の受渡日が集計した日より後の号が無い。
 * 4. 号ごとに、表の値を、ライブラリの関数を通さない素朴な計算（7 日の和 ÷ 7）で数え直して同じ。
 *    最も高い・低いエリア、値差の増減の数が表と合う。
 * 5. 定型の文に出てくる小数 2 桁の数が、全部その号の表の値にある。禁じた語（見通し・売り買いのすすめ・言い切り）が無い。
 * 6. 見どころ（src/data/market-weekly-notes.json）: 鍵が号の月曜・1〜5 行・1 行 200 字以内・小数の数は号の表の値だけ・
 *    禁じた語なし・書いた日あり・出典は題名と発表者と https の URL。
 * 7. ブラウザの部品（'use client'）が market-weekly・market-weekly-data を import していない。
 * 8. 参考の表（その週の気温と日照時間・気象庁・2026-12-07 の便）: 9 か所とも 7 日そろった週だけ載る（1 日でも欠ければ載せない）・
 *    生成物の天気が、この場で作り直したものと同じ・週の平均（気温）と合計（日照時間）を素朴な計算で数え直して同じ・
 *    天気を載せた号があるときは、気象庁の出所の行がある（無い号だけなら出所の行も無い）。
 * 9. 英語版（英語版の便・2026-12-11）: 英語の定型の文（weekSentencesEn）も、小数 2 桁の数が全部その号の表の値にある・禁じた語（WEEKLY_EN_FORBIDDEN）が無い・
 *    文の数が日本語版と同じ・日本語の文字（かな・漢字）が混じっていない（エリアの名前の引き直し漏れを拾う。推移の表のエリア名も）。
 *
 * microCMS・ネットには出ない。問題があれば exit 1＝ビルドで落ちる。
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  WEEKLY_AREAS,
  WEEKLY_FIRST_MONDAY,
  WEEKLY_NOTE_FORBIDDEN,
  WEEKLY_WEATHER_AREAS,
  WEEKLY_WEATHER_PREFIX,
  WEEKLY_WEATHER_STATION,
  addDays,
  buildWeek,
  buildWeekWeather,
  fmt1,
  fmtSigned1,
  isCompleteWeek,
  isMonday,
  listWeeks,
  mondayOf,
  round1,
  round2,
  toJepxDaily,
  toWeatherDaily,
  weatherSeriesProblems,
  weekDays,
  weekNumberSet,
  weekRangeLabel,
  weekSentences,
  weekWeatherNumberSet,
  weeklySeriesIds,
  weeklyWeatherSeriesIds,
  type MarketWeeklyFile,
  type SeriesLike,
  type WeatherDaily,
  type WeatherSeriesLike,
  type WeeklyNote,
} from '../src/lib/market-weekly';
import { WEEKLY_EN_FORBIDDEN, areasEn, weekSentencesEn } from '../src/lib/market-weekly-en';
export {};

const TAG = '[verify:market-weekly]';
const problems: string[] = [];
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const eq = (label: string, got: unknown, want: unknown) => {
  if (!same(got, want)) problems.push(`${label}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`);
};

// 1. 日付と丸め
eq('月曜（日曜から）', mondayOf('2026-12-06'), '2026-11-30');
eq('月曜（月曜から）', mondayOf('2026-11-30'), '2026-11-30');
eq('月曜（年またぎ）', mondayOf('2027-01-01'), '2026-12-28');
eq('週の 7 日', weekDays('2026-12-28'), ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
eq('52 週前', addDays('2026-11-30', -364), '2025-12-01');
eq('月曜の判定', [isMonday('2026-11-30'), isMonday('2026-12-01'), isMonday('2026-13-01')], [true, false, false]);
eq('週の言い方', weekRangeLabel('2026-11-30'), '2026年11月30日〜12月6日');
eq('週の言い方（年またぎ）', weekRangeLabel('2026-12-28'), '2026年12月28日〜2027年1月3日');
eq('丸め', [round2(23.675), round2(-8.485), round2(0.004)], [23.68, -8.48, 0]);

// 号の一覧の決まり（合成の値で）: 7 日そろわない週は出さない・日曜が集計した日より後の週は出さない・最初の号より前は出さない
{
  const mk = (from: string, days: number): SeriesLike[] =>
    WEEKLY_AREAS.map((a) => ({ id: `jepx-spot-${a}`, points: Array.from({ length: days }, (_, i) => ({ date: addDays(from, i), value: 10 + i })) }));
  const full = toJepxDaily(mk('2026-11-16', 21)); // 11/16〜12/6 の 3 週
  eq('合成: そろった週だけ', listWeeks(full, '2026-11-23'), ['2026-11-30', '2026-11-23']);
  eq('合成: 日曜が集計した日より後の週は出さない', listWeeks(full, '2026-11-23', '2026-12-05'), ['2026-11-23']);
  eq('合成: 日曜が集計した日と同じ週は出す', listWeeks(full, '2026-11-23', '2026-12-06'), ['2026-11-30', '2026-11-23']);
  const short = toJepxDaily(mk('2026-11-23', 13)); // 11/23〜12/5（12/6 が無い）
  eq('合成: 1 日欠けた週は出さない', listWeeks(short, '2026-11-23'), ['2026-11-23']);
  const oneAreaShort = mk('2026-11-23', 14);
  oneAreaShort[4].points.pop(); // 1 エリアだけ 12/6 が無い
  eq('合成: 1 エリアだけ欠けた週も出さない', listWeeks(toJepxDaily(oneAreaShort), '2026-11-23'), ['2026-11-23']);
}

// 8. 参考の表（気温と日照時間）— 合成の値で
eq('丸め（1 桁）', [round1(12.34), round1(12.35), round1(-1.94), round1(0.04)], [12.3, 12.4, -1.9, 0]);
eq('1 桁の形', [fmt1(12.3), fmt1(-1.9), fmt1(0), fmt1(null), fmtSigned1(1.5), fmtSigned1(-0.3), fmtSigned1(0), fmtSigned1(null)], ['12.3', '−1.9', '0.0', '—', '+1.5', '−0.3', '±0.0', '—']);
{
  const mkw = (holes: Record<string, string[]> = {}): WeatherSeriesLike[] => {
    const out: WeatherSeriesLike[] = [];
    for (const a of WEEKLY_WEATHER_AREAS) {
      for (const [metric, prefix] of Object.entries(WEEKLY_WEATHER_PREFIX)) {
        const id = `${prefix}${a}`;
        // 2025-11-24 から 400 日。気温は 日の番号 × 0.1、日照時間は 日の番号 % 10
        const points = Array.from({ length: 400 }, (_, i) => ({ date: addDays('2025-11-24', i), value: metric === 'temp' ? Math.round(i) / 10 : i % 10 })).filter((p) => !(holes[id] ?? []).includes(p.date));
        out.push({ id, points, meta: { name: `${WEEKLY_WEATHER_STATION[a]} ${metric === 'temp' ? '日平均気温' : '日照時間'}`, license_notice: '出典: 気象庁「過去の気象データ検索」\n加工して利用。\n' } });
      }
    }
    return out;
  };
  eq('合成（天気）: 18 系列がそろえば使える', weatherSeriesProblems(mkw()), []);
  eq('合成（天気）: 1 本足りなければ使えない', weatherSeriesProblems(mkw().slice(1)).length > 0, true);
  const renamed = mkw();
  renamed[0] = { ...renamed[0], meta: { ...renamed[0].meta, name: '旭川 日平均気温' } };
  eq('合成（天気）: 観測点の名前が違えば使えない', weatherSeriesProblems(renamed).length, 1);
  const w = toWeatherDaily(mkw());
  // 2026-11-30 は 2025-11-24 から 371 日目 → 気温 37.1〜37.7 の平均 37.4・前の週 36.7・52 週前（2025-12-01＝7 日目）は 0.7〜1.3 の平均 1.0
  const ww = buildWeekWeather(w, '2026-11-30');
  eq('合成（天気）: 9 か所', ww?.rows.length, 9);
  eq('合成（天気）: 気温の平均・前の週・差・52 週前', [ww?.rows[0].temp, ww?.rows[0].tempPrev, ww?.rows[0].tempDiff, ww?.rows[0].tempYearAgo], [37.4, 36.7, 0.7, 1]);
  // 日照時間: 371..377 を 10 で割った余り = 1,2,3,4,5,6,7 → 合計 28。前の週 364..370 → 4,5,6,7,8,9,0 → 39
  eq('合成（天気）: 日照時間の合計・前の週・差', [ww?.rows[0].sun, ww?.rows[0].sunPrev, ww?.rows[0].sunDiff], [28, 39, -11]);
  eq('合成（天気）: 観測点の名前', [ww?.rows[0].station, ww?.rows[8].station], ['札幌', '福岡']);
  eq('合成（天気）: 1 か所の気温が 1 日欠けたら載せない', buildWeekWeather(toWeatherDaily(mkw({ 'jma-temp-avg-kansai': ['2026-12-03'] })), '2026-11-30'), null);
  eq('合成（天気）: 1 か所の日照時間が 1 日欠けたら載せない', buildWeekWeather(toWeatherDaily(mkw({ 'jma-sunshine-kyushu': ['2026-12-06'] })), '2026-11-30'), null);
  const prevHole = buildWeekWeather(toWeatherDaily(mkw({ 'jma-temp-avg-tokyo': ['2026-11-25'] })), '2026-11-30');
  eq('合成（天気）: 前の週が欠けたら、その欄だけ無し', [prevHole?.rows[2].temp, prevHole?.rows[2].tempPrev, prevHole?.rows[2].tempDiff], [37.4, null, null]);
  eq('合成（天気）: まだ値が無い週は載せない', buildWeekWeather(w, '2026-12-28'), null);
  eq('合成（天気）: 表の数（見どころの照合用）', [...weekWeatherNumberSet(ww)].sort().slice(0, 4), ['0.7', '1.0', '11.0', '28.0']);
}

// データ（生成物を作ったのと同じ 40 系列）
const EIC = path.join(process.cwd(), 'src', 'data', 'eic');
const series: SeriesLike[] = weeklySeriesIds().map((id) => JSON.parse(fs.readFileSync(path.join(EIC, `${id}.json`), 'utf8')) as SeriesLike);
const data = toJepxDaily(series);
const generated = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src', 'lib', 'generated', 'market-weekly.json'), 'utf8')) as MarketWeeklyFile;
const notesFile = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src', 'data', 'market-weekly-notes.json'), 'utf8')) as { weeks?: Record<string, WeeklyNote> };
const notes = notesFile.weeks ?? {};

// 天気の 18 系列（読めない・使えないときは、生成と同じく「載せない」）
const weatherSeries: WeatherSeriesLike[] = [];
for (const id of weeklyWeatherSeriesIds()) {
  try {
    weatherSeries.push(JSON.parse(fs.readFileSync(path.join(EIC, `${id}.json`), 'utf8')) as WeatherSeriesLike);
  } catch {
    /* 読めない系列は weatherSeriesProblems が「無い」と数える */
  }
}
const weatherProblems = weatherSeriesProblems(weatherSeries);
const weather: WeatherDaily | null = weatherProblems.length === 0 ? toWeatherDaily(weatherSeries) : null;
let weatherIssues = 0;

// 2・3. 生成物と号の一覧
if (!/^\d{4}-\d{2}-\d{2}$/.test(generated.run_date ?? '')) problems.push(`生成物: 集計した日（run_date）が無い`);
if (!Array.isArray(generated.notice_lines) || generated.notice_lines.length === 0 || !generated.notice_lines.some((l) => /出典|出所/.test(l))) problems.push('生成物: 出所の行（notice_lines）が無い');
const weeks = listWeeks(data, WEEKLY_FIRST_MONDAY, generated.run_date);
eq('生成物: 号の一覧', generated.weeks, weeks);
eq('生成物: 号の鍵', Object.keys(generated.issues ?? {}).sort(), [...weeks].sort());
for (let i = 0; i < weeks.length; i++) {
  const m = weeks[i];
  if (!isMonday(m)) problems.push(`号 ${m}: 月曜でない`);
  if (m < WEEKLY_FIRST_MONDAY) problems.push(`号 ${m}: 最初の号より前`);
  if (i > 0 && !(weeks[i - 1] > m)) problems.push(`号の並び: ${weeks[i - 1]} の次が ${m}`);
  if (!isCompleteWeek(data, m)) problems.push(`号 ${m}: 7 日そろっていない`);
  if (addDays(m, 6) > generated.run_date) problems.push(`号 ${m}: 日曜の受渡日が、集計した日（${generated.run_date}）より後`);
}

// 4・5. 号ごと
let checkedNumbers = 0;
for (const m of weeks) {
  const w = buildWeek(data, m);
  if (!w) {
    problems.push(`号 ${m}: 作れない`);
    continue;
  }
  const g = generated.issues[m];
  if (!g) continue;
  if (!same(g.report, w)) problems.push(`号 ${m}: 生成物の表が、作り直した表と違う`);
  if (!same(g.sentences, weekSentences(w))) problems.push(`号 ${m}: 生成物の定型の文が、作り直した文と違う`);
  if (!same(g.note, notes[m] ?? null)) problems.push(`号 ${m}: 生成物の見どころが、src/data/market-weekly-notes.json と違う`);

  // 8. 参考の表（気温と日照時間）
  const ww = weather ? buildWeekWeather(weather, m) : null;
  if (!same(g.weather ?? null, ww)) problems.push(`号 ${m}: 生成物の気温と日照時間が、作り直したものと違う`);
  if (ww && weather) {
    weatherIssues++;
    for (const row of ww.rows) {
      const temps = weekDays(m).map((d) => weather.temp[row.area][d]);
      const suns = weekDays(m).map((d) => weather.sun[row.area][d]);
      if (temps.some((v) => typeof v !== 'number') || suns.some((v) => typeof v !== 'number')) problems.push(`号 ${m} ${row.area}: 7 日そろっていないのに気温と日照時間が載っている`);
      const naiveTemp = Math.round((temps.reduce((x, v) => x + v, 0) / 7 + Number.EPSILON) * 10) / 10;
      const naiveSun = Math.round((suns.reduce((x, v) => x + v, 0) + Number.EPSILON) * 10) / 10;
      if (naiveTemp !== row.temp) problems.push(`号 ${m} ${row.area}: 気温の平均 ${row.temp}・数え直し ${naiveTemp}`);
      if (naiveSun !== row.sun) problems.push(`号 ${m} ${row.area}: 日照時間の合計 ${row.sun}・数え直し ${naiveSun}`);
      if (row.station !== WEEKLY_WEATHER_STATION[row.area]) problems.push(`号 ${m} ${row.area}: 観測点 ${row.station}`);
      checkedNumbers += 2;
    }
  }

  const days = weekDays(m);
  for (const a of WEEKLY_AREAS) {
    const row = w.rows.find((r) => r.area === a);
    if (!row) {
      problems.push(`号 ${m}: ${a} の行が無い`);
      continue;
    }
    const naive = Math.round((days.reduce((s, d) => s + data.spot[a][d], 0) / 7 + Number.EPSILON) * 100) / 100;
    if (naive !== row.spot) problems.push(`号 ${m} ${a}: 平均 ${row.spot}・数え直し ${naive}`);
    const t = days.map((d) => data.top8[a][d]).filter((v): v is number => typeof v === 'number');
    const naiveTop8 = t.length ? Math.round((t.reduce((s, v) => s + v, 0) / t.length + Number.EPSILON) * 100) / 100 : null;
    if (naiveTop8 !== row.top8) problems.push(`号 ${m} ${a}: 値差 ${row.top8}・数え直し ${naiveTop8}`);
    if (row.top8Days !== t.length) problems.push(`号 ${m} ${a}: 値差の日数 ${row.top8Days}・数え直し ${t.length}`);
    const low = days.filter((d) => typeof data.bottom8[a][d] === 'number' && data.bottom8[a][d] <= 0.1).length;
    if (low !== row.lowDays) problems.push(`号 ${m} ${a}: 安い日の数 ${row.lowDays}・数え直し ${low}`);
    checkedNumbers += 3;
  }
  const nine = w.rows.slice(1);
  if (w.highest.spot !== Math.max(...nine.map((r) => r.spot)) || w.lowest.spot !== Math.min(...nine.map((r) => r.spot))) problems.push(`号 ${m}: 最も高い・低いエリアが表と合わない`);
  if (!same(w.highestAreas, nine.filter((r) => r.spot === w.highest.spot).map((r) => r.label)) || !same(w.lowestAreas, nine.filter((r) => r.spot === w.lowest.spot).map((r) => r.label))) problems.push(`号 ${m}: 同じ値のエリアの並びが表と合わない`);
  if (w.top8Down + w.top8Up + w.top8Same !== nine.filter((r) => r.top8Diff !== null).length) problems.push(`号 ${m}: 値差の増減の数が合わない`);
  const set = weekNumberSet(w);
  const sentences = weekSentences(w);
  if (sentences.length < 2) problems.push(`号 ${m}: 定型の文が ${sentences.length} 本`);
  for (const s of sentences) {
    for (const num of s.match(/\d+\.\d+/g) ?? []) if (!set.has(num) && num !== '0.1') problems.push(`号 ${m}: 文の数 ${num} が表に無い（${s.slice(0, 30)}…）`);
    for (const word of WEEKLY_NOTE_FORBIDDEN) if (s.includes(word)) problems.push(`号 ${m}: 定型の文に禁じた語「${word}」`);
  }
  // 9. 英語版の定型の文（英語版の便・2026-12-11）
  const sentencesEn = weekSentencesEn(w);
  if (sentencesEn.length !== sentences.length) problems.push(`号 ${m}: 英語の文が ${sentencesEn.length} 本・日本語の文は ${sentences.length} 本`);
  for (const s of sentencesEn) {
    for (const num of s.match(/\d+\.\d+/g) ?? []) if (!set.has(num) && num !== '0.1') problems.push(`号 ${m}: 英語の文の数 ${num} が表に無い（${s.slice(0, 40)}…）`);
    for (const word of WEEKLY_EN_FORBIDDEN) if (s.toLowerCase().includes(word)) problems.push(`号 ${m}: 英語の文に禁じた語「${word}」`);
    if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(s)) problems.push(`号 ${m}: 英語の文に日本語の文字（${s.slice(0, 40)}…）`);
  }
  // 英語版の推移の表の「値差が最も大きいエリア」も英語の名前に引き直せること
  for (const t of w.trend) {
    if (t.top8TopArea && /[\u3040-\u30ff\u4e00-\u9fff]/.test(areasEn(t.top8TopArea))) problems.push(`号 ${m}: 英語の推移の表に日本語のエリア名（${t.top8TopArea}）`);
  }
}

// 6. 見どころ
let noteCount = 0;
for (const [m, note] of Object.entries(notes)) {
  noteCount++;
  if (!isMonday(m)) problems.push(`見どころ ${m}: 鍵が月曜でない`);
  const w = weeks.includes(m) ? buildWeek(data, m) : null;
  if (!w) problems.push(`見どころ ${m}: その号が無い（7 日そろっていない週か、最初の号より前）`);
  if (!Array.isArray(note.notes) || note.notes.length < 1 || note.notes.length > 5) problems.push(`見どころ ${m}: 行数が 1〜5 でない`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(note.written ?? '')) problems.push(`見どころ ${m}: 書いた日（written）が無い`);
  // 見どころに書ける数: その号の表の値（2 桁）と、気温と日照時間の表の値（1 桁）
  const set = w ? new Set([...weekNumberSet(w), ...weekWeatherNumberSet(weather ? buildWeekWeather(weather, m) : null)]) : null;
  for (const line of note.notes ?? []) {
    if (typeof line !== 'string' || !line.trim()) problems.push(`見どころ ${m}: 空の行`);
    else {
      if (line.length > 200) problems.push(`見どころ ${m}: 1 行が 200 字を超える`);
      for (const word of WEEKLY_NOTE_FORBIDDEN) if (line.includes(word)) problems.push(`見どころ ${m}: 禁じた語「${word}」`);
      if (set) for (const num of line.match(/\d+\.\d+/g) ?? []) if (!set.has(num)) problems.push(`見どころ ${m}: 数 ${num} が号の表に無い`);
    }
  }
  for (const s of note.sources ?? []) if (!/^https:\/\//.test(s.url ?? '') || !s.title || !s.publisher) problems.push(`見どころ ${m}: 出典の題名・発表者・https の URL のどれかが無い`);
}

// 8. 気象庁の出所の行は、天気を載せた号があるときだけ
const wLines = generated.weather_notice_lines ?? [];
if (weatherIssues > 0 && !(wLines.length > 0 && wLines.some((l) => /出典|出所/.test(l)) && wLines.some((l) => l.includes('気象庁')))) problems.push('生成物: 気温と日照時間を載せた号があるのに、気象庁の出所の行（weather_notice_lines）が無い');
if (weatherIssues === 0 && wLines.length > 0) problems.push('生成物: 気温と日照時間を載せた号が無いのに、気象庁の出所の行がある');

// 7. ブラウザの部品
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? walk(path.join(d, x.name)) : /\.(tsx?|jsx?)$/.test(x.name) ? [path.join(d, x.name)] : []));
for (const f of [...walk('src/components'), ...walk('src/app')]) {
  const t = fs.readFileSync(f, 'utf8');
  if (/^['"]use client['"]/m.test(t) && /from ['"][^'"]*market-weekly(-data)?['"]/.test(t)) problems.push(`${f}: ブラウザの部品が market-weekly を import している`);
}

if (weatherProblems.length > 0) console.warn(`${TAG} ★WARN 気象庁の系列が使えない（${weatherProblems.length} 件・${weatherProblems.slice(0, 2).join('／')}）＝気温と日照時間は載らない`);
console.log(`${TAG} 号 ${weeks.length} 本（最新 ${weeks[0] ?? 'なし'}）・集計した日 ${generated.run_date}・数え直した値 ${checkedNumbers} 個・見どころ ${noteCount} 本・気温と日照時間 ${weatherIssues} 本`);
if (problems.length) {
  console.error(`${TAG} NG ${problems.length}`);
  for (const p of problems.slice(0, 30)) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`${TAG} ok   日付の計算・号の一覧（月曜・そろった週だけ・新しい順・集計した日まで）・生成物は作り直しと同じ・表の値は素朴な数え直しと同じ・定型の文の数は表にある・見どころの決まり・気温と日照時間は 9 か所とも 7 日そろった週だけ・英語の文の数も表にある・ブラウザの部品は読まない`);

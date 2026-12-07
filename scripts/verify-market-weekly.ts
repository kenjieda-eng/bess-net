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
 *
 * microCMS・ネットには出ない。問題があれば exit 1＝ビルドで落ちる。
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  WEEKLY_AREAS,
  WEEKLY_FIRST_MONDAY,
  WEEKLY_NOTE_FORBIDDEN,
  addDays,
  buildWeek,
  isCompleteWeek,
  isMonday,
  listWeeks,
  mondayOf,
  round2,
  toJepxDaily,
  weekDays,
  weekNumberSet,
  weekRangeLabel,
  weekSentences,
  weeklySeriesIds,
  type MarketWeeklyFile,
  type SeriesLike,
  type WeeklyNote,
} from '../src/lib/market-weekly';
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

// データ（生成物を作ったのと同じ 40 系列）
const EIC = path.join(process.cwd(), 'src', 'data', 'eic');
const series: SeriesLike[] = weeklySeriesIds().map((id) => JSON.parse(fs.readFileSync(path.join(EIC, `${id}.json`), 'utf8')) as SeriesLike);
const data = toJepxDaily(series);
const generated = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src', 'lib', 'generated', 'market-weekly.json'), 'utf8')) as MarketWeeklyFile;
const notesFile = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src', 'data', 'market-weekly-notes.json'), 'utf8')) as { weeks?: Record<string, WeeklyNote> };
const notes = notesFile.weeks ?? {};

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
  const set = w ? weekNumberSet(w) : null;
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

// 7. ブラウザの部品
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? walk(path.join(d, x.name)) : /\.(tsx?|jsx?)$/.test(x.name) ? [path.join(d, x.name)] : []));
for (const f of [...walk('src/components'), ...walk('src/app')]) {
  const t = fs.readFileSync(f, 'utf8');
  if (/^['"]use client['"]/m.test(t) && /from ['"][^'"]*market-weekly(-data)?['"]/.test(t)) problems.push(`${f}: ブラウザの部品が market-weekly を import している`);
}

console.log(`${TAG} 号 ${weeks.length} 本（最新 ${weeks[0] ?? 'なし'}）・集計した日 ${generated.run_date}・数え直した値 ${checkedNumbers} 個・見どころ ${noteCount} 本`);
if (problems.length) {
  console.error(`${TAG} NG ${problems.length}`);
  for (const p of problems.slice(0, 30)) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`${TAG} ok   日付の計算・号の一覧（月曜・そろった週だけ・新しい順・集計した日まで）・生成物は作り直しと同じ・表の値は素朴な数え直しと同じ・定型の文の数は表にある・見どころの決まり・ブラウザの部品は読まない`);

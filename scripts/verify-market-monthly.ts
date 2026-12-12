#!/usr/bin/env tsx
/**
 * scripts/verify-market-monthly.ts — 蓄電所マーケット月報の検査（2026-12-06 のチーム議論 §0 結論 3・月報の便・prebuild）
 *
 * 1. 月の計算（月の日・前の月・前の年の同じ月・うるう年・年またぎ）と、日平均の帯の分け方。
 * 2. 合成の値で: 号の一覧の決まり（月の全部の日がそろった月だけ・月が終わった次の日から・最初の号より前は出さない）と、
 *    1 か月ぶんの表・帯ごとの日数・最高と最低の日・推移・定型の文が、手で数えた値と同じ。
 * 3. 生成物（src/lib/generated/market-monthly.json）が、src/data/eic の 40 系列からこの場で作り直したものと同じ
 *    （号の一覧・号ごとの表の値・定型の文・月の読みもの）。
 * 4. 号ごとに、表の値を、ライブラリの関数を通さない素朴な計算（月の日の和 ÷ 日数）で数え直して同じ。
 *    最も高い・低いエリア、値差の増減の数、帯ごとの日数の合計（＝月の日数）が表と合う。
 * 5. 定型の文に出てくる小数 2 桁の数が、全部その号の表の値にある。禁じた語（見通し・売り買いのすすめ・言い切り）が無い。
 * 6. 月の読みもの（src/data/market-monthly-notes.json）: 鍵が月（YYYY-MM）・monthlyNoteProblems が 0
 *    （節ごとに一次の資料・https・EPRX へのリンクなし・JEPX はトップだけ・禁じた語なし・小数 2 桁の数は号の表の値だけ）。
 * 7. ブラウザの部品（'use client'）が market-monthly・market-monthly-data を import していない。
 * 8. 英語版（/en/market/monthly・2026-12-12）: 号ごとに、英語の定型の文（monthSentencesEn）の本数が日本語版と同じ・小数 2 桁の数がどれも号の表の値・
 *    禁じた語（WEEKLY_EN_FORBIDDEN）が無い・かな漢字が無い（エリアの名前の引き直し漏れを拾う）。帯の英語の名前が日本語版と同じ数。
 *
 * microCMS・ネットには出ない。問題があれば exit 1＝ビルドで落ちる。
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { WEEKLY_EN_FORBIDDEN, areasEn } from '../src/lib/market-weekly-en';
import { bandLabelsEn, monthSentencesEn } from '../src/lib/market-monthly-en';
import { WEEKLY_AREAS, WEEKLY_NOTE_FORBIDDEN, addDays, toJepxDaily, weeklySeriesIds, type SeriesLike } from '../src/lib/market-weekly';
import {
  MONTHLY_BAND_EDGES,
  MONTHLY_FIRST,
  addMonths,
  bandIndex,
  bandLabels,
  buildMonth,
  isCompleteMonth,
  isMonth,
  issueLabel,
  listMonths,
  mdList,
  monthDays,
  monthIssueDay,
  monthLabel,
  monthLastDay,
  monthNumberSet,
  monthSentences,
  monthlyNoteProblems,
  type MarketMonthlyFile,
  type MonthlyNote,
} from '../src/lib/market-monthly';
export {};

const TAG = '[verify:market-monthly]';
const problems: string[] = [];
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const eq = (label: string, got: unknown, want: unknown) => {
  if (!same(got, want)) problems.push(`${label}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`);
};
const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

// 1. 月の計算と帯
eq('月の判定', [isMonth('2026-11'), isMonth('2026-13'), isMonth('2026-1'), isMonth('2026-00'), isMonth('2026-11-01')], [true, false, false, false, false]);
eq('前の月・年またぎ・前の年の同じ月', [addMonths('2026-11', -1), addMonths('2026-01', -1), addMonths('2026-11', -12), addMonths('2026-12', 1), addMonths('2026-03', -14)], ['2026-10', '2025-12', '2025-11', '2027-01', '2025-01']);
eq('月の日数（30 日・31 日・うるう年・平年）', [monthDays('2026-11').length, monthDays('2026-12').length, monthDays('2028-02').length, monthDays('2027-02').length], [30, 31, 29, 28]);
eq('月の最初と最後の日', [monthDays('2026-11')[0], monthLastDay('2026-11'), monthLastDay('2028-02')], ['2026-11-01', '2026-11-30', '2028-02-29']);
eq('号が出る日（月が終わった次の日・年またぎ）', [monthIssueDay('2026-11'), monthIssueDay('2026-12')], ['2026-12-01', '2027-01-01']);
eq('月の言い方', [monthLabel('2026-11'), issueLabel('2027-01')], ['2026年11月', '2027年1月号']);
eq('帯の名前', bandLabels(), ['10 円未満', '10 円以上 20 円未満', '20 円以上 30 円未満', '30 円以上']);
eq('帯の境は 10・20・30', [...MONTHLY_BAND_EDGES], [10, 20, 30]);
// 境は 2 桁に丸めた値で見る（JEPX のサイトの日平均と同じ見え方）: 19.999 は 20.00、29.994 は 29.99、29.996 は 30.00
eq('帯の番号', [9.99, 10, 19.99, 19.999, 20, 29.994, 29.996, 30, 45].map((v) => bandIndex(v)), [0, 1, 1, 2, 2, 2, 3, 3, 3]);
eq('日付の並べ方', [mdList(['2026-11-24']), mdList(['2026-11-24', '2026-11-25']), mdList(['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05'])], ['11/24', '11/24・11/25', '11/1・11/2・11/3ほか 2 日']);

// 2. 合成の値
{
  // 平均の系列だけ・10 か所・from から days 日（値は 10）
  const mk = (from: string, days: number): SeriesLike[] =>
    WEEKLY_AREAS.map((a) => ({ id: `jepx-spot-${a}`, points: Array.from({ length: days }, (_, i) => ({ date: addDays(from, i), value: 10 })) }));
  const full = toJepxDaily(mk('2026-09-01', 91)); // 9/1〜11/30
  eq('合成: そろった月だけ・最初の号より前は出さない', listMonths(full, '2026-10'), ['2026-11', '2026-10']);
  eq('合成: 月の最後の日のうちは出さない', listMonths(full, '2026-10', '2026-11-30'), ['2026-10']);
  eq('合成: 月が終わった次の日から出す', listMonths(full, '2026-10', '2026-12-01'), ['2026-11', '2026-10']);
  eq('合成: 最初の号がデータより後なら 0 本', listMonths(full, '2027-01'), []);
  const short = toJepxDaily(mk('2026-10-01', 60)); // 10/1〜11/29（11/30 が無い）
  eq('合成: 1 日欠けた月は出さない', listMonths(short, '2026-10'), ['2026-10']);
  const oneAreaShort = mk('2026-10-01', 61);
  oneAreaShort[4].points.splice(40, 1); // 1 エリアだけ 11/10 が無い
  eq('合成: 1 エリアだけ欠けた月も出さない', listMonths(toJepxDaily(oneAreaShort), '2026-10'), ['2026-10']);
  eq('合成: そろっていない月は号にならない', [isCompleteMonth(short, '2026-11'), buildMonth(short, '2026-11')], [false, null]);
}
{
  // 10/1〜11/30 の 61 日。エリアの番号 i（システム 0 … 九州 9）
  //   平均: 11 月は「日（1〜30）＋ i」、10 月は「10 ＋ i」
  //   4 時間ぶんの値差: 11 月は 東北 5・四国 5・関西 4・システム 2・ほか 1（九州だけ 11/11 が 31）、10 月は全部 3。東京は 11/15 が無い
  //   2 時間ぶんの値差: 全部 2 ／ 安い 8 コマの平均: 四国の 11/1〜11/3 が 0.05・10/1〜10/2 が 0.1・ほかは 5
  const series: SeriesLike[] = [];
  const dates = Array.from({ length: 61 }, (_, k) => addDays('2026-10-01', k));
  WEEKLY_AREAS.forEach((a, i) => {
    const dom = (d: string) => Number(d.slice(8));
    const nov = (d: string) => d.startsWith('2026-11');
    series.push({ id: `jepx-spot-${a}`, points: dates.map((d) => ({ date: d, value: nov(d) ? dom(d) + i : 10 + i })) });
    const base = a === 'tohoku' || a === 'shikoku' ? 5 : a === 'kansai' ? 4 : a === 'system' ? 2 : 1;
    series.push({
      id: `jepx-spread-top8-${a}`,
      points: dates.filter((d) => !(a === 'tokyo' && d === '2026-11-15')).map((d) => ({ date: d, value: !nov(d) ? 3 : a === 'kyushu' && d === '2026-11-11' ? 31 : base })),
    });
    series.push({ id: `jepx-spread-top4-${a}`, points: dates.map((d) => ({ date: d, value: 2 })) });
    series.push({
      id: `jepx-bottom8avg-${a}`,
      points: dates.map((d) => ({ date: d, value: a === 'shikoku' && nov(d) && dom(d) <= 3 ? 0.05 : a === 'shikoku' && !nov(d) && dom(d) <= 2 ? 0.1 : 5 })),
    });
  });
  const data = toJepxDaily(series);
  const r = buildMonth(data, '2026-11');
  if (!r) problems.push('合成: 11 月の号が作れない');
  else {
    eq('合成: 月の形', [r.month, r.firstDay, r.lastDay, r.days, r.prevMonth, r.yearAgoMonth], ['2026-11', '2026-11-01', '2026-11-30', 30, '2026-10', '2025-11']);
    eq('合成: システムの平均・前の月・差・前の年', [r.system.spot, r.system.spotPrev, r.system.spotDiff, r.system.spotYearAgo], [15.5, 10, 5.5, null]);
    eq('合成: 最も高い・低いエリアと差', [r.highestAreas, r.highest.spot, r.lowestAreas, r.lowest.spot, r.gap], [['九州'], 24.5, ['北海道'], 16.5, 8]);
    eq('合成: 値差の順', r.top8Rank.slice(0, 4).map((x) => [x.label, x.top8]), [['東北', 5], ['四国', 5], ['関西', 4], ['九州', 2]]);
    eq('合成: 値差の前の月との差', ['tohoku', 'kansai', 'kyushu', 'hokkaido'].map((a) => r.rows.find((x) => x.area === a)?.top8Diff), [2, 1, -1, -2]);
    eq('合成: 値差の増減の数（小さく・大きく・同じ）', [r.top8Down, r.top8Up, r.top8Same], [6, 3, 0]);
    eq('合成: 値差が最も大きかった日', r.top8Peak, { value: 31, date: '2026-11-11', areas: ['九州'] });
    const tokyo = r.rows.find((x) => x.area === 'tokyo');
    eq('合成: 値が無い日は平均から外し、日数を出す', [tokyo?.top8, tokyo?.top8Days, tokyo?.top4], [1, 29, 2]);
    const shikoku = r.rows.find((x) => x.area === 'shikoku');
    eq('合成: 安い日の数（この月・前の月。0.1 円ちょうどは数える）', [shikoku?.lowDays, shikoku?.lowDaysPrev, r.system.lowDays], [3, 2, 0]);
    eq('合成: 最高の日と最低の日', [r.systemMax, r.systemMin], [{ value: 30, dates: ['2026-11-30'] }, { value: 1, dates: ['2026-11-01'] }]);
    eq(
      '合成: 帯ごとの日数（この月・前の月・前の年）',
      r.bands.map((b) => [b.days, b.daysPrev, b.daysYearAgo]),
      [
        [9, 0, null],
        [10, 31, null],
        [10, 0, null],
        [1, 0, null],
      ],
    );
    eq('合成: 推移（そろった月だけ・新しい順）', r.trend.map((t) => [t.month, t.days, t.spotSystem, t.top8System, t.top8TopArea, t.top8TopValue]), [
      ['2026-11', 30, 15.5, 2, '東北・四国', 5],
      ['2026-10', 31, 10, 3, '北海道・東北・東京・中部・北陸・関西・中国・四国・九州', 3],
    ]);
    eq('合成: 定型の文', monthSentences(r), [
      'システムプライスの月平均は 15.50 円/kWh。前の月（10.00 円）より 5.50 円高い。',
      'エリア別の平均は、九州が最も高く 24.50 円、北海道が最も低く 16.50 円（差 8.00 円）。',
      '4 時間ぶんの値差（高い 8 コマの平均 − 安い 8 コマの平均）の月平均は、東北・四国 5.00 円、関西 4.00 円の順。9 エリアのうち 6 エリアで前の月より小さく、3 エリアで大きくなった。',
      'システムプライスの日平均が最も高かった日は 11/30（30.00 円）、最も低かった日は 11/1（1.00 円）。日平均は、10 円未満が 9 日、10 円以上 20 円未満が 10 日、20 円以上 30 円未満が 10 日、30 円以上が 1 日。',
      '安い 8 コマの平均が 0.1 円以下だった日は、四国 3 日。',
    ]);
    // 月の読みものの決まり（合成）
    const set = monthNumberSet(r);
    const okNote: MonthlyNote = {
      written: '2026-12-07',
      sections: [{ heading: '資料から', paragraphs: ['システムプライスの月平均は 15.50 円。資料の数字は 5,320 MW。'], sources: [{ title: '資料2', publisher: 'OCCTO', url: 'https://www.occto.or.jp/iinkai/jukyuchousei/64.html', date: '2026-11-05' }] }],
    };
    eq('合成（読みもの）: 決まりどおりなら 0', monthlyNoteProblems(okNote, set), []);
    const bad = (patch: (n: MonthlyNote) => void): number => {
      const n = JSON.parse(JSON.stringify(okNote)) as MonthlyNote;
      patch(n);
      return monthlyNoteProblems(n, set).length;
    };
    eq(
      '合成（読みもの）: 決まりに合わないものを 1 つずつ見つける',
      [
        bad((n) => (n.sections[0].sources = [])), // 一次の資料が無い
        bad((n) => (n.sections[0].sources[0].url = 'http://www.occto.or.jp/')), // https でない
        bad((n) => (n.sections[0].sources[0].url = 'https://www.eprx.or.jp/outline/')), // EPRX へのリンク
        bad((n) => (n.sections[0].sources[0].url = 'https://www.jepx.jp/electricpower/market-data/spot/')), // JEPX の深いリンク
        bad((n) => (n.sections[0].paragraphs[0] = '来月の見通しは明るい。')), // 禁じた語
        bad((n) => (n.sections[0].paragraphs[0] = '月平均は 99.99 円。')), // 表に無い数
        bad((n) => (n.sections[0].paragraphs = [])), // 段落が無い
        bad((n) => (n.sections[0].heading = ' ')), // 見出しが無い
        bad((n) => (n.written = '12/7')), // 書いた日の形
        bad((n) => (n.sections[0].sources[0].url = 'https://www.jepx.jp/')), // JEPX のトップは可
      ],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
    );
  }
}

// データ（生成物を作ったのと同じ 40 系列）
const EIC = path.join(process.cwd(), 'src', 'data', 'eic');
const series: SeriesLike[] = weeklySeriesIds().map((id) => JSON.parse(fs.readFileSync(path.join(EIC, `${id}.json`), 'utf8')) as SeriesLike);
const data = toJepxDaily(series);
const generated = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src', 'lib', 'generated', 'market-monthly.json'), 'utf8')) as MarketMonthlyFile;
const notesFile = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src', 'data', 'market-monthly-notes.json'), 'utf8')) as { months?: Record<string, MonthlyNote> };
const notes = notesFile.months ?? {};

// 3. 生成物と号の一覧
if (!/^\d{4}-\d{2}-\d{2}$/.test(generated.run_date ?? '')) problems.push('生成物: 集計した日（run_date）が無い');
if (!Array.isArray(generated.notice_lines) || generated.notice_lines.length === 0 || !generated.notice_lines.some((l) => /出典|出所/.test(l))) problems.push('生成物: 出所の行（notice_lines）が無い');
const months = listMonths(data, MONTHLY_FIRST, generated.run_date);
eq('生成物: 号の一覧', generated.months, months);
eq('生成物: 号の鍵', Object.keys(generated.issues ?? {}).sort(), [...months].sort());
for (let i = 0; i < months.length; i++) {
  const m = months[i];
  if (!isMonth(m)) problems.push(`号 ${m}: 月（YYYY-MM）でない`);
  if (m < MONTHLY_FIRST) problems.push(`号 ${m}: 最初の号より前`);
  if (i > 0 && !(months[i - 1] > m)) problems.push(`号の並び: ${months[i - 1]} の次が ${m}`);
  if (!isCompleteMonth(data, m)) problems.push(`号 ${m}: 月の全部の日がそろっていない`);
  if (monthLastDay(m) >= generated.run_date) problems.push(`号 ${m}: 月の最後の受渡日が、集計した日（${generated.run_date}）以後`);
}

// 4・5. 号ごと
let checkedNumbers = 0;
for (const m of months) {
  const r = buildMonth(data, m);
  if (!r) {
    problems.push(`号 ${m}: 作れない`);
    continue;
  }
  const g = generated.issues[m];
  if (!g) continue;
  if (!same(g.report, r)) problems.push(`号 ${m}: 生成物の表が、作り直した表と違う`);
  if (!same(g.sentences, monthSentences(r))) problems.push(`号 ${m}: 生成物の定型の文が、作り直した文と違う`);
  if (!same(g.note, notes[m] ?? null)) problems.push(`号 ${m}: 生成物の月の読みものが、src/data/market-monthly-notes.json と違う`);

  // 素朴な数え直し（ライブラリの関数を通さない）
  const [yy, mm] = m.split('-').map(Number);
  const nDays = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
  const days = Array.from({ length: nDays }, (_, i) => `${m}-${String(i + 1).padStart(2, '0')}`);
  const py = mm === 1 ? yy - 1 : yy;
  const pm = mm === 1 ? 12 : mm - 1;
  const prevKey = `${py}-${String(pm).padStart(2, '0')}`;
  const prevN = new Date(Date.UTC(py, pm, 0)).getUTCDate();
  const prevDays = Array.from({ length: prevN }, (_, i) => `${prevKey}-${String(i + 1).padStart(2, '0')}`);
  const yaKey = `${yy - 1}-${String(mm).padStart(2, '0')}`;
  const yaN = new Date(Date.UTC(yy - 1, mm, 0)).getUTCDate();
  const yaDays = Array.from({ length: yaN }, (_, i) => `${yaKey}-${String(i + 1).padStart(2, '0')}`);
  if (r.days !== nDays || r.prevMonth !== prevKey || r.yearAgoMonth !== yaKey) problems.push(`号 ${m}: 月の日数・前の月・前の年の同じ月が合わない`);
  const avg = (map: Record<string, number>, ds: string[], needAll: boolean): number | null => {
    const v = ds.map((d) => map[d]).filter((x): x is number => typeof x === 'number');
    if (v.length === 0 || (needAll && v.length !== ds.length)) return null;
    return r2(v.reduce((s, x) => s + x, 0) / v.length);
  };
  for (const a of WEEKLY_AREAS) {
    const row = r.rows.find((x) => x.area === a);
    if (!row) {
      problems.push(`号 ${m}: ${a} の行が無い`);
      continue;
    }
    const want = {
      spot: avg(data.spot[a], days, true),
      spotPrev: avg(data.spot[a], prevDays, true),
      spotYearAgo: avg(data.spot[a], yaDays, true),
      top8: avg(data.top8[a], days, false),
      top8Prev: avg(data.top8[a], prevDays, false),
      top8YearAgo: avg(data.top8[a], yaDays, false),
      top4: avg(data.top4[a], days, false),
      top8Days: days.filter((d) => typeof data.top8[a][d] === 'number').length,
      lowDays: days.filter((d) => typeof data.bottom8[a][d] === 'number' && data.bottom8[a][d] <= 0.1).length,
    };
    const got = { spot: row.spot, spotPrev: row.spotPrev, spotYearAgo: row.spotYearAgo, top8: row.top8, top8Prev: row.top8Prev, top8YearAgo: row.top8YearAgo, top4: row.top4, top8Days: row.top8Days, lowDays: row.lowDays };
    if (!same(got, want)) problems.push(`号 ${m} ${a}: 表 ${JSON.stringify(got)}・数え直し ${JSON.stringify(want)}`);
    const wantDiff = want.spot !== null && want.spotPrev !== null ? r2(want.spot - want.spotPrev) : null;
    if (row.spotDiff !== wantDiff) problems.push(`号 ${m} ${a}: 前の月との差 ${row.spotDiff}・数え直し ${wantDiff}`);
    checkedNumbers += 9;
  }
  // システムプライスの日平均: 最高・最低・帯
  const sys = days.map((d) => ({ d, v: r2(data.spot.system[d]) }));
  const mx = Math.max(...sys.map((x) => x.v));
  const mn = Math.min(...sys.map((x) => x.v));
  if (r.systemMax.value !== mx || !same(r.systemMax.dates, sys.filter((x) => x.v === mx).map((x) => x.d))) problems.push(`号 ${m}: 最高の日が数え直しと違う`);
  if (r.systemMin.value !== mn || !same(r.systemMin.dates, sys.filter((x) => x.v === mn).map((x) => x.d))) problems.push(`号 ${m}: 最低の日が数え直しと違う`);
  const naiveBands = [sys.filter((x) => x.v < 10).length, sys.filter((x) => x.v >= 10 && x.v < 20).length, sys.filter((x) => x.v >= 20 && x.v < 30).length, sys.filter((x) => x.v >= 30).length];
  if (!same(r.bands.map((b) => b.days), naiveBands)) problems.push(`号 ${m}: 帯ごとの日数 ${JSON.stringify(r.bands.map((b) => b.days))}・数え直し ${JSON.stringify(naiveBands)}`);
  if (r.bands.reduce((s, b) => s + b.days, 0) !== nDays) problems.push(`号 ${m}: 帯ごとの日数の合計が、月の日数と違う`);
  for (const key of ['daysPrev', 'daysYearAgo'] as const) {
    const vals = r.bands.map((b) => b[key]);
    const ds = key === 'daysPrev' ? prevDays : yaDays;
    const complete = ds.every((d) => typeof data.spot.system[d] === 'number');
    if (complete ? vals.some((v) => v === null) || (vals as number[]).reduce((s, v) => s + v, 0) !== ds.length : vals.some((v) => v !== null)) problems.push(`号 ${m}: 帯ごとの日数（${key}）が、そろい方と合わない`);
  }
  checkedNumbers += 6;

  const nine = r.rows.slice(1);
  if (r.highest.spot !== Math.max(...nine.map((x) => x.spot)) || r.lowest.spot !== Math.min(...nine.map((x) => x.spot))) problems.push(`号 ${m}: 最も高い・低いエリアが表と合わない`);
  if (!same(r.highestAreas, nine.filter((x) => x.spot === r.highest.spot).map((x) => x.label)) || !same(r.lowestAreas, nine.filter((x) => x.spot === r.lowest.spot).map((x) => x.label))) problems.push(`号 ${m}: 同じ値のエリアの並びが表と合わない`);
  if (r.gap !== r2(r.highest.spot - r.lowest.spot)) problems.push(`号 ${m}: エリアの差が表と合わない`);
  if (r.top8Down + r.top8Up + r.top8Same !== nine.filter((x) => x.top8Diff !== null).length) problems.push(`号 ${m}: 値差の増減の数が合わない`);
  if (r.trend.length < 1 || r.trend[0].month !== m || r.trend[0].spotSystem !== r.system.spot) problems.push(`号 ${m}: 推移の表の 1 行めが、この月でない`);
  for (let i = 1; i < r.trend.length; i++) if (r.trend[i].month !== addMonths(m, -i)) problems.push(`号 ${m}: 推移の表の月が続いていない（${r.trend[i].month}）`);

  const set = monthNumberSet(r);
  const sentences = monthSentences(r);
  if (sentences.length < 3) problems.push(`号 ${m}: 定型の文が ${sentences.length} 本`);
  for (const s of sentences) {
    for (const num of s.match(/\d+\.\d+/g) ?? []) if (!set.has(num) && num !== '0.1') problems.push(`号 ${m}: 文の数 ${num} が表に無い（${s.slice(0, 30)}…）`);
    for (const word of WEEKLY_NOTE_FORBIDDEN) if (s.includes(word)) problems.push(`号 ${m}: 定型の文に禁じた語「${word}」`);
  }

  // 8. 英語版の文（日本語版と同じ本数・同じ数だけ）
  const en = monthSentencesEn(r);
  if (en.length !== sentences.length) problems.push(`号 ${m}: 英語の文が ${en.length} 本（日本語は ${sentences.length} 本）`);
  for (const s of en) {
    for (const num of s.match(/\d+\.\d+/g) ?? []) if (!set.has(num) && num !== '0.1') problems.push(`号 ${m}: 英語の文の数 ${num} が表に無い（${s.slice(0, 30)}…）`);
    for (const word of WEEKLY_EN_FORBIDDEN) if (s.toLowerCase().includes(word)) problems.push(`号 ${m}: 英語の文に禁じた語「${word}」`);
    if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(s)) problems.push(`号 ${m}: 英語の文に日本語の文字（${s.slice(0, 40)}…）`);
  }
  for (const t of r.trend) {
    if (t.top8TopArea && /[\u3040-\u30ff\u4e00-\u9fff]/.test(areasEn(t.top8TopArea))) problems.push(`号 ${m}: 英語の推移の表に日本語のエリア名（${t.top8TopArea}）`);
  }
  if (bandLabelsEn().length !== r.bands.length) problems.push(`号 ${m}: 帯の英語の名前の数が日本語版と違う`);
}

// 6. 月の読みもの
let noteCount = 0;
for (const [m, note] of Object.entries(notes)) {
  noteCount++;
  if (!isMonth(m)) problems.push(`月の読みもの ${m}: 鍵が月（YYYY-MM）でない`);
  const r = months.includes(m) ? buildMonth(data, m) : null;
  for (const p of monthlyNoteProblems(note, r ? monthNumberSet(r) : undefined)) problems.push(`月の読みもの ${m}: ${p}`);
}

// 7. ブラウザの部品
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? walk(path.join(d, x.name)) : /\.(tsx?|jsx?)$/.test(x.name) ? [path.join(d, x.name)] : []));
for (const f of [...walk('src/components'), ...walk('src/app')]) {
  const t = fs.readFileSync(f, 'utf8');
  if (/^['"]use client['"]/m.test(t) && /from ['"][^'"]*market-monthly(-data)?['"]/.test(t)) problems.push(`${f}: ブラウザの部品が market-monthly を import している`);
}

console.log(`${TAG} 号 ${months.length} 本（最新 ${months[0] ?? 'なし'}）・集計した日 ${generated.run_date}・数え直した値 ${checkedNumbers} 個・月の読みもの ${noteCount} 本`);
if (problems.length) {
  console.error(`${TAG} NG ${problems.length}`);
  for (const p of problems.slice(0, 30)) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`${TAG} ok   月の計算・号の一覧（そろった月だけ・新しい順・月が終わった次の日から）・生成物は作り直しと同じ・表の値は素朴な数え直しと同じ・定型の文の数は表にある・月の読みものの決まり・ブラウザの部品は読まない・英語の文の数も表にある`);

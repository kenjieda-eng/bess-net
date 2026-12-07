/**
 * src/lib/market-monthly.ts — 蓄電所マーケット月報の集計と定型の文（2026-12-06 のチーム議論 §0 結論 3・月報の便）
 *
 * 何をするか
 * ----------
 * 週次メモ（src/lib/market-weekly.ts）と同じ JEPX 日次系列（平均・値差・安い 8 コマの平均）を、
 * 受渡日の暦の 1 か月で平均し、エリア別の表・日ごとの値の分け方・12 か月の推移と、数字だけの定型の文を作る。
 *
 * 決まり（週次メモと同じ）
 * ------------------------
 * - 数字は全部ここで出す。ページも検査（scripts/verify-market-monthly.ts）も、この 1 か所の関数を通す（#119）。
 * - 文は定型だけ。値動きの理由・先の見通し・売り買いのすすめは作らない。
 * - 差（前の月との差・エリアの差）は、画面に出す 2 桁の値どうしで引く（表の中で引き算が合うように）。
 * - 月の全部の日の平均がそろわない月（どれかのエリアで 1 日でも欠ける）は、号にしない。
 * - 号は、月が終わった次の日から出す（集計した日が、月の最後の受渡日より後）。
 * - 値差の系列は「48 コマそろった日だけ」値がある。そろわない日は平均から外し、日数を一緒に出す。
 *
 * ★このファイルはデータを import しない（引数で受ける）。日付と丸めは market-weekly.ts の関数を使う。
 * ★ブラウザの部品（'use client'）から import しない。
 */
import {
  WEEKLY_AREAS,
  WEEKLY_AREA_LABEL,
  WEEKLY_LOW_THRESHOLD,
  WEEKLY_NOTE_FORBIDDEN,
  addDays,
  fmt2,
  mdLabel,
  round2,
  type DailyMap,
  type JepxDaily,
  type WeeklyAreaKey,
} from './market-weekly';

/** 最初の号の月（受渡日・YYYY-MM）。これより前の月は作らない（機械で作るページを増やしすぎない） */
export const MONTHLY_FIRST = '2026-11';

/** 推移の表に出す月の数 */
export const MONTHLY_TREND_MONTHS = 12;

/** システムプライスの日平均を分ける境（円/kWh）。帯は「10 円未満／10 円以上 20 円未満／20 円以上 30 円未満／30 円以上」 */
export const MONTHLY_BAND_EDGES = [10, 20, 30] as const;

// ─── 月（'YYYY-MM' の文字のまま扱う。時刻と時差を持ち込まない） ─────────────────────────────

export function isMonth(ym: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(ym);
}
/** n か月後（負なら前）の月 */
export function addMonths(ym: string, n: number): string {
  const [y, m] = ym.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  const yy = Math.floor(t / 12);
  const mm = t - yy * 12 + 1;
  return `${String(yy).padStart(4, '0')}-${String(mm).padStart(2, '0')}`;
}
/** その月の全部の日（'YYYY-MM-DD'） */
export function monthDays(ym: string): string[] {
  const [y, m] = ym.split('-').map(Number);
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) => `${ym}-${String(i + 1).padStart(2, '0')}`);
}
export function monthLastDay(ym: string): string {
  const days = monthDays(ym);
  return days[days.length - 1];
}
/** '2026-11' → '2026年11月' */
export function monthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return `${y}年${m}月`;
}
/** '2026-11' → '2026年11月号' */
export function issueLabel(ym: string): string {
  return `${monthLabel(ym)}号`;
}

// ─── 集計 ──────────────────────────────────────────────────────────────

function meanOf(map: DailyMap, days: string[]): { mean: number | null; n: number } {
  let sum = 0;
  let n = 0;
  for (const d of days) {
    const v = map[d];
    if (typeof v === 'number') {
      sum += v;
      n += 1;
    }
  }
  return { mean: n > 0 ? round2(sum / n) : null, n };
}

function diff2(a: number | null, b: number | null): number | null {
  return a === null || b === null ? null : round2(a - b);
}

/** 平均の系列が、10 か所とも、その月の全部の日でそろっているか */
export function isCompleteMonth(data: JepxDaily, ym: string): boolean {
  if (!isMonth(ym)) return false;
  const days = monthDays(ym);
  return WEEKLY_AREAS.every((a) => days.every((d) => typeof data.spot[a][d] === 'number'));
}

/**
 * そろっている月を、新しい順に（最初の号より前は出さない）。
 * asOf（集計した日・JST の YYYY-MM-DD）を渡すと、月の最後の受渡日が asOf 以後の月は出さない
 * （スポットは受渡の前の日に決まるので、月の最後の日の前の日には値がそろう。号は、月が終わった次の日から出す）。
 */
export function listMonths(data: JepxDaily, first: string = MONTHLY_FIRST, asOf?: string): string[] {
  const dates = Object.keys(data.spot.system).sort();
  if (dates.length === 0 || !isMonth(first)) return [];
  const out: string[] = [];
  for (let m = dates[dates.length - 1].slice(0, 7); m >= first; m = addMonths(m, -1)) {
    if (asOf && monthLastDay(m) >= asOf) continue;
    if (isCompleteMonth(data, m)) out.push(m);
  }
  return out;
}

export type MonthAreaRow = {
  area: WeeklyAreaKey;
  label: string;
  /** 月平均（円/kWh・日ごとの平均の、月の全部の日の単純平均） */
  spot: number;
  spotPrev: number | null;
  spotDiff: number | null;
  /** 前の年の同じ月 */
  spotYearAgo: number | null;
  /** 4 時間ぶんの値差（高い 8 コマの平均 − 安い 8 コマの平均）の月平均と、平均に入った日数 */
  top8: number | null;
  top8Days: number;
  top8Prev: number | null;
  top8Diff: number | null;
  top8YearAgo: number | null;
  top8Max: number | null;
  top8MaxDate: string | null;
  /** 2 時間ぶんの値差（高い 4 コマの平均 − 安い 4 コマの平均）の月平均 */
  top4: number | null;
  /** 安い 8 コマの平均がしきい値以下だった日数（前の月は、値が 1 日も無ければ null） */
  lowDays: number;
  lowDaysPrev: number | null;
};

export type MonthTrendRow = {
  month: string;
  days: number;
  spotSystem: number;
  top8System: number | null;
  /** 9 エリアで 4 時間ぶんの値差が最も大きいエリア（同じ値のエリアは「・」でつなぐ） */
  top8TopArea: string | null;
  top8TopValue: number | null;
};

/** システムプライスの日平均の、月の中の最高・最低（2 桁の値と、その値になった日の全部） */
export type MonthDayStat = { value: number; dates: string[] };

/** システムプライスの日平均の帯ごとの日数（前の月・前の年の同じ月は、そろっていなければ null） */
export type MonthBandRow = { label: string; days: number; daysPrev: number | null; daysYearAgo: number | null };

export type MonthReport = {
  month: string;
  firstDay: string;
  lastDay: string;
  /** その月の日数 */
  days: number;
  prevMonth: string;
  yearAgoMonth: string;
  rows: MonthAreaRow[];
  system: MonthAreaRow;
  /** 9 エリア（システムを除く）で平均が最も高い・低いエリアと、その差。同じ値（2 桁）のエリアは highestAreas・lowestAreas に全部入る */
  highest: MonthAreaRow;
  lowest: MonthAreaRow;
  highestAreas: string[];
  lowestAreas: string[];
  gap: number;
  /** 9 エリアを 4 時間ぶんの値差の大きい順に（値が無いエリアは後ろ） */
  top8Rank: MonthAreaRow[];
  top8Down: number;
  top8Up: number;
  top8Same: number;
  /** 月の中で 4 時間ぶんの値差が最も大きかった日（9 エリア）。同じ値のエリアはまとめる */
  top8Peak: { value: number; date: string; areas: string[] } | null;
  systemMax: MonthDayStat;
  systemMin: MonthDayStat;
  bands: MonthBandRow[];
  trend: MonthTrendRow[];
};

function areaRow(data: JepxDaily, area: WeeklyAreaKey, ym: string): MonthAreaRow {
  const days = monthDays(ym);
  const prevDays = monthDays(addMonths(ym, -1));
  const yearAgoDays = monthDays(addMonths(ym, -12));
  const spot = meanOf(data.spot[area], days);
  const spotPrev = meanOf(data.spot[area], prevDays);
  const spotYearAgo = meanOf(data.spot[area], yearAgoDays);
  const top8 = meanOf(data.top8[area], days);
  const top8Prev = meanOf(data.top8[area], prevDays);
  const top8YearAgo = meanOf(data.top8[area], yearAgoDays);
  const top4 = meanOf(data.top4[area], days);
  let top8Max: number | null = null;
  let top8MaxDate: string | null = null;
  for (const d of days) {
    const v = data.top8[area][d];
    if (typeof v === 'number' && (top8Max === null || round2(v) > top8Max)) {
      top8Max = round2(v);
      top8MaxDate = d;
    }
  }
  const low = (ds: string[]) => ds.filter((d) => typeof data.bottom8[area][d] === 'number' && data.bottom8[area][d] <= WEEKLY_LOW_THRESHOLD).length;
  const prevHasBottom = prevDays.some((d) => typeof data.bottom8[area][d] === 'number');
  return {
    area,
    label: WEEKLY_AREA_LABEL[area],
    spot: spot.mean as number,
    // 前の月・前の年の同じ月は、その月の全部の日がそろっているときだけ出す
    spotPrev: spotPrev.n === prevDays.length ? spotPrev.mean : null,
    spotDiff: spotPrev.n === prevDays.length ? diff2(spot.mean, spotPrev.mean) : null,
    spotYearAgo: spotYearAgo.n === yearAgoDays.length ? spotYearAgo.mean : null,
    top8: top8.mean,
    top8Days: top8.n,
    top8Prev: top8Prev.mean,
    top8Diff: diff2(top8.mean, top8Prev.mean),
    top8YearAgo: top8YearAgo.mean,
    top8Max,
    top8MaxDate,
    top4: top4.mean,
    lowDays: low(days),
    lowDaysPrev: prevHasBottom ? low(prevDays) : null,
  };
}

/** 帯の名前（境が [10, 20, 30] なら 4 つ） */
export function bandLabels(edges: readonly number[] = MONTHLY_BAND_EDGES): string[] {
  const out: string[] = [`${edges[0]} 円未満`];
  for (let i = 1; i < edges.length; i++) out.push(`${edges[i - 1]} 円以上 ${edges[i]} 円未満`);
  out.push(`${edges[edges.length - 1]} 円以上`);
  return out;
}
/** 値（2 桁に丸めてから）が入る帯の番号（0 始まり） */
export function bandIndex(value: number, edges: readonly number[] = MONTHLY_BAND_EDGES): number {
  const v = round2(value);
  let i = 0;
  while (i < edges.length && v >= edges[i]) i += 1;
  return i;
}
/** その月の日平均の、帯ごとの日数。月の全部の日がそろっていなければ null */
function bandCounts(map: DailyMap, ym: string): number[] | null {
  const counts = bandLabels().map(() => 0);
  for (const d of monthDays(ym)) {
    const v = map[d];
    if (typeof v !== 'number') return null;
    counts[bandIndex(v)] += 1;
  }
  return counts;
}

function trendRow(data: JepxDaily, ym: string): MonthTrendRow {
  const sys = areaRow(data, 'system', ym);
  const rank = WEEKLY_AREAS.slice(1)
    .map((a) => areaRow(data, a, ym))
    .filter((r) => r.top8 !== null)
    .sort((a, b) => (b.top8 as number) - (a.top8 as number));
  const topValue = rank[0]?.top8 ?? null;
  const topAreas = rank.filter((r) => r.top8 === topValue).map((r) => r.label);
  return {
    month: ym,
    days: monthDays(ym).length,
    spotSystem: sys.spot,
    top8System: sys.top8,
    top8TopArea: topAreas.length > 0 ? topAreas.join('・') : null,
    top8TopValue: topValue,
  };
}

/** 1 か月ぶんの号。そろっていない月は null */
export function buildMonth(data: JepxDaily, ym: string): MonthReport | null {
  if (!isCompleteMonth(data, ym)) return null;
  const days = monthDays(ym);
  const prevMonth = addMonths(ym, -1);
  const yearAgoMonth = addMonths(ym, -12);
  const rows = WEEKLY_AREAS.map((a) => areaRow(data, a, ym));
  const system = rows[0];
  const areas = rows.slice(1);
  const highest = areas.reduce((a, b) => (b.spot > a.spot ? b : a));
  const lowest = areas.reduce((a, b) => (b.spot < a.spot ? b : a));
  const top8Rank = [...areas].sort((a, b) => (b.top8 ?? -Infinity) - (a.top8 ?? -Infinity));
  const withDiff = areas.filter((r) => r.top8Diff !== null);
  let peak: MonthReport['top8Peak'] = null;
  for (const r of areas) {
    if (r.top8Max === null || r.top8MaxDate === null) continue;
    if (peak === null || r.top8Max > peak.value) peak = { value: r.top8Max, date: r.top8MaxDate, areas: [r.label] };
    else if (r.top8Max === peak.value && r.top8MaxDate === peak.date) peak.areas.push(r.label);
  }

  // システムプライスの日平均の最高・最低（2 桁の値で比べ、同じ値の日は全部）
  const daily = days.map((d) => ({ date: d, value: round2(data.spot.system[d]) }));
  const maxValue = Math.max(...daily.map((x) => x.value));
  const minValue = Math.min(...daily.map((x) => x.value));
  const systemMax: MonthDayStat = { value: maxValue, dates: daily.filter((x) => x.value === maxValue).map((x) => x.date) };
  const systemMin: MonthDayStat = { value: minValue, dates: daily.filter((x) => x.value === minValue).map((x) => x.date) };

  const now = bandCounts(data.spot.system, ym) as number[];
  const prev = bandCounts(data.spot.system, prevMonth);
  const yearAgo = bandCounts(data.spot.system, yearAgoMonth);
  const bands: MonthBandRow[] = bandLabels().map((label, i) => ({
    label,
    days: now[i],
    daysPrev: prev ? prev[i] : null,
    daysYearAgo: yearAgo ? yearAgo[i] : null,
  }));

  const trend: MonthTrendRow[] = [];
  for (let i = 0; i < MONTHLY_TREND_MONTHS; i++) {
    const m = addMonths(ym, -i);
    if (!isCompleteMonth(data, m)) break;
    trend.push(trendRow(data, m));
  }

  return {
    month: ym,
    firstDay: days[0],
    lastDay: days[days.length - 1],
    days: days.length,
    prevMonth,
    yearAgoMonth,
    rows,
    system,
    highest,
    lowest,
    highestAreas: areas.filter((r) => r.spot === highest.spot).map((r) => r.label),
    lowestAreas: areas.filter((r) => r.spot === lowest.spot).map((r) => r.label),
    gap: round2(highest.spot - lowest.spot),
    top8Rank,
    top8Down: withDiff.filter((r) => (r.top8Diff as number) < 0).length,
    top8Up: withDiff.filter((r) => (r.top8Diff as number) > 0).length,
    top8Same: withDiff.filter((r) => r.top8Diff === 0).length,
    top8Peak: peak,
    systemMax,
    systemMin,
    bands,
    trend,
  };
}

// ─── 表示の形 ──────────────────────────────────────────────────────────

/** 日付の並び → '11/24・11/25'（4 日より多いときは、初めの 3 日と「ほか n 日」） */
export function mdList(dates: string[]): string {
  if (dates.length <= 4) return dates.map(mdLabel).join('・');
  return `${dates.slice(0, 3).map(mdLabel).join('・')}ほか ${dates.length - 3} 日`;
}

/**
 * 号のいちばん上に出す定型の文（数字だけ。理由・見通しは作らない）。
 * 文の中の小数 2 桁の数は、どれも MonthReport の値（monthNumberSet）にある — 検査が毎ビルド確かめる。
 */
export function monthSentences(r: MonthReport): string[] {
  const out: string[] = [];
  const s = r.system;
  let first = `システムプライスの月平均は ${fmt2(s.spot)} 円/kWh。`;
  if (s.spotPrev !== null && s.spotDiff !== null) {
    first +=
      s.spotDiff === 0
        ? `前の月（${fmt2(s.spotPrev)} 円）と同じ。`
        : `前の月（${fmt2(s.spotPrev)} 円）より ${fmt2(Math.abs(s.spotDiff))} 円${s.spotDiff < 0 ? '低い' : '高い'}。`;
  }
  if (s.spotYearAgo !== null) first += `前の年の同じ月は ${fmt2(s.spotYearAgo)} 円。`;
  out.push(first);

  out.push(
    `エリア別の平均は、${r.highestAreas.join('・')}が最も高く ${fmt2(r.highest.spot)} 円、${r.lowestAreas.join('・')}が最も低く ${fmt2(r.lowest.spot)} 円（差 ${fmt2(r.gap)} 円）。`,
  );

  // 値差の大きい順に 3 エリアまで。同じ値（2 桁）のエリアは 1 つにまとめ、3 番目と同じ値のエリアも落とさない
  const ranked = r.top8Rank.filter((x) => x.top8 !== null);
  const groups: Array<{ value: number; labels: string[] }> = [];
  let covered = 0;
  for (const x of ranked) {
    const last = groups[groups.length - 1];
    if (last && last.value === x.top8) last.labels.push(x.label);
    else if (covered >= 3) break;
    else groups.push({ value: x.top8 as number, labels: [x.label] });
    covered += 1;
  }
  if (ranked.length >= 3) {
    let third = `4 時間ぶんの値差（高い 8 コマの平均 − 安い 8 コマの平均）の月平均は、${groups.map((g) => `${g.labels.join('・')} ${fmt2(g.value)} 円`).join('、')}の順。`;
    const parts: string[] = [];
    if (r.top8Down > 0) parts.push(`${r.top8Down} エリアで前の月より小さく`);
    if (r.top8Up > 0) parts.push(`${r.top8Up} エリアで${r.top8Down > 0 ? '' : '前の月より'}大きく`);
    if (r.top8Same > 0) parts.push(`${r.top8Same} エリアで${r.top8Down > 0 || r.top8Up > 0 ? '' : '前の月と'}同じに`);
    if (parts.length > 0) third += `9 エリアのうち ${parts.join('、')}なった。`;
    out.push(third);
  }

  let fourth = `システムプライスの日平均が最も高かった日は ${mdList(r.systemMax.dates)}（${fmt2(r.systemMax.value)} 円）、最も低かった日は ${mdList(r.systemMin.dates)}（${fmt2(r.systemMin.value)} 円）。`;
  const filled = r.bands.filter((b) => b.days > 0);
  if (filled.length > 0) fourth += `日平均は、${filled.map((b) => `${b.label}が ${b.days} 日`).join('、')}。`;
  out.push(fourth);

  const low = r.rows.slice(1).filter((x) => x.lowDays > 0).sort((a, b) => b.lowDays - a.lowDays);
  if (low.length > 0) out.push(`安い 8 コマの平均が ${WEEKLY_LOW_THRESHOLD} 円以下だった日は、${low.map((x) => `${x.label} ${x.lowDays} 日`).join('・')}。`);
  return out;
}

/** 号に出ている小数 2 桁の数の全部（文・月の読みものの数字の照合に使う） */
export function monthNumberSet(r: MonthReport): Set<string> {
  const set = new Set<string>();
  const add = (n: number | null) => {
    if (n !== null) {
      set.add(n.toFixed(2));
      set.add(Math.abs(n).toFixed(2));
    }
  };
  for (const x of r.rows) {
    for (const n of [x.spot, x.spotPrev, x.spotDiff, x.spotYearAgo, x.top8, x.top8Prev, x.top8Diff, x.top8YearAgo, x.top8Max, x.top4]) add(n);
  }
  add(r.gap);
  add(r.systemMax.value);
  add(r.systemMin.value);
  if (r.top8Peak) add(r.top8Peak.value);
  for (const t of r.trend) {
    add(t.spotSystem);
    add(t.top8System);
    add(t.top8TopValue);
  }
  return set;
}

// ─── 月の読みもの（人が書く節。src/data/market-monthly-notes.json） ─────────────────────────────

/** 一次の資料（節ごとに 1 つ以上） */
export type MonthlyNoteSource = { title: string; publisher: string; url: string; date?: string };
/** 1 つの節（例: 「需給調整市場（公表された資料から）」）。段落は、資料に書いてあることだけ */
export type MonthlyNoteSection = { heading: string; paragraphs: string[]; sources: MonthlyNoteSource[] };
export type MonthlyNote = {
  sections: MonthlyNoteSection[];
  /** 書いた日（YYYY-MM-DD） */
  written: string;
};

/** 節の数・段落の数・段落の長さの上限 */
export const MONTHLY_NOTE_MAX_SECTIONS = 4;
export const MONTHLY_NOTE_MAX_PARAGRAPHS = 6;
export const MONTHLY_NOTE_MAX_CHARS = 400;

/**
 * 月の読みものの決まりに合わない所を返す（空の配列なら ok）。検査（verify-market-monthly）が毎ビルド通す。
 *   - 節ごとに、見出し・段落 1〜6 本・一次の資料 1 つ以上（https の URL・題・出した所）
 *   - 入れない語（先の見通し・売り買いのすすめ・言い切り）は週次メモと同じ
 *   - 文の中の小数 2 桁の数は、その号の表にある値だけ（numbers を渡したとき）
 *   - EPRX のサイトへのリンクは置かない（規約の確認が済むまで・D-018）。JEPX へのリンクはトップだけ
 */
export function monthlyNoteProblems(note: MonthlyNote, numbers?: Set<string>): string[] {
  const problems: string[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(note.written ?? '')) problems.push('written が YYYY-MM-DD でない');
  if (!Array.isArray(note.sections) || note.sections.length === 0) problems.push('節が無い');
  if ((note.sections ?? []).length > MONTHLY_NOTE_MAX_SECTIONS) problems.push(`節が ${MONTHLY_NOTE_MAX_SECTIONS} つより多い`);
  for (const [i, sec] of (note.sections ?? []).entries()) {
    const at = `節 ${i + 1}`;
    if (!sec.heading || !sec.heading.trim()) problems.push(`${at}: 見出しが無い`);
    if (!Array.isArray(sec.paragraphs) || sec.paragraphs.length === 0) problems.push(`${at}: 段落が無い`);
    if ((sec.paragraphs ?? []).length > MONTHLY_NOTE_MAX_PARAGRAPHS) problems.push(`${at}: 段落が ${MONTHLY_NOTE_MAX_PARAGRAPHS} 本より多い`);
    for (const p of [sec.heading ?? '', ...(sec.paragraphs ?? [])]) {
      if (p.length > MONTHLY_NOTE_MAX_CHARS) problems.push(`${at}: ${MONTHLY_NOTE_MAX_CHARS} 字より長い段落（${p.slice(0, 20)}…）`);
      for (const w of WEEKLY_NOTE_FORBIDDEN) if (p.includes(w)) problems.push(`${at}: 入れない語「${w}」（${p.slice(0, 20)}…）`);
      if (numbers) {
        for (const m of p.match(/\d+\.\d{2}(?!\d)/g) ?? []) if (!numbers.has(m)) problems.push(`${at}: 表に無い数 ${m}（${p.slice(0, 20)}…）`);
      }
    }
    if (!Array.isArray(sec.sources) || sec.sources.length === 0) problems.push(`${at}: 一次の資料が無い`);
    for (const s of sec.sources ?? []) {
      if (!s.title?.trim() || !s.publisher?.trim()) problems.push(`${at}: 資料の題か、出した所が無い`);
      if (!/^https:\/\/[^\s]+$/.test(s.url ?? '')) problems.push(`${at}: 資料の URL が https でない（${s.url}）`);
      if (/^https:\/\/([^/]*\.)?eprx\.or\.jp(\/|$)/.test(s.url ?? '')) problems.push(`${at}: EPRX のサイトへのリンクは置かない（${s.url}）`);
      if (/^https:\/\/([^/]*\.)?jepx\.jp(\/|$)/.test(s.url ?? '') && s.url !== 'https://www.jepx.jp/') problems.push(`${at}: JEPX へのリンクはトップだけ（${s.url}）`);
      if (s.date !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(s.date)) problems.push(`${at}: 資料の日付が YYYY-MM-DD でない（${s.date}）`);
    }
  }
  return problems;
}

// ─── 生成物（src/lib/generated/market-monthly.json・scripts/precompute-market-monthly.ts が毎ビルド書く） ───────────

export type MarketMonthlyIssueData = {
  report: MonthReport;
  /** monthSentences(report) の結果 */
  sentences: string[];
  /** 月の読みもの（無い月は null） */
  note: MonthlyNote | null;
};

export type MarketMonthlyFile = {
  /** 集計した日（JST・YYYY-MM-DD） */
  run_date: string;
  /** JEPX の系列の license_notice（逐語の行。要約しない） */
  notice_lines: string[];
  /** 号の月（受渡日・YYYY-MM）。新しい順 */
  months: string[];
  issues: Record<string, MarketMonthlyIssueData>;
};

/** 号が出る日（月が終わった次の日・YYYY-MM-DD） */
export function monthIssueDay(ym: string): string {
  return addDays(monthLastDay(ym), 1);
}

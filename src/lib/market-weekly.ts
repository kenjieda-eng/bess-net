/**
 * src/lib/market-weekly.ts — JEPX 週次マーケットメモの集計と定型の文（2026-12-06 のチーム議論・週次メモの便）
 *
 * 何をするか
 * ----------
 * EIC Data のカタログの JEPX 日次系列（平均・値差・安い 8 コマの平均。どれも JEPX の 48 コマの公表値から日ごとに集計・加工した値）を、
 * 月曜〜日曜の受渡日の 1 週間で平均し、エリア別の表と、数字だけの定型の文を作る。
 *
 * 決まり（議論の §3 論点 2）
 * --------------------------
 * - 数字は全部ここで出す。ページも検査（scripts/verify-market-weekly.ts）も、この 1 か所の関数を通す（#119）。
 * - 文は定型だけ。値動きの理由・先の見通し・売り買いのすすめは作らない。
 * - 差（前の週との差・エリアの差）は、画面に出す 2 桁の値どうしで引く（表の中で引き算が合うように）。
 * - 7 日ぶんの平均がそろわない週（どれかのエリアで 1 日でも欠ける）は、号にしない。
 * - 値差の系列は「48 コマそろった日だけ」値がある。そろわない日は平均から外し、日数を一緒に出す。
 *
 * ★このファイルはデータを import しない（引数で受ける）。ページは getSeriesMany、検査は fs で読んで同じ関数に渡す。
 * ★ブラウザの部品（'use client'）から import しない。
 */

export const WEEKLY_AREAS = ['system', 'hokkaido', 'tohoku', 'tokyo', 'chubu', 'hokuriku', 'kansai', 'chugoku', 'shikoku', 'kyushu'] as const;
export type WeeklyAreaKey = (typeof WEEKLY_AREAS)[number];

export const WEEKLY_AREA_LABEL: Record<WeeklyAreaKey, string> = {
  system: 'システム',
  hokkaido: '北海道',
  tohoku: '東北',
  tokyo: '東京',
  chubu: '中部',
  hokuriku: '北陸',
  kansai: '関西',
  chugoku: '中国',
  shikoku: '四国',
  kyushu: '九州',
};

/** 最初の号の月曜（受渡日）。これより前の週は作らない（機械で作るページを増やしすぎない・議論の §3 論点 4） */
export const WEEKLY_FIRST_MONDAY = '2026-11-30';

/** 「安い時間が多かった日」のしきい値: 安い 8 コマの平均がこの値以下（円/kWh） */
export const WEEKLY_LOW_THRESHOLD = 0.1;

/** 推移の表に出す週の数 */
export const WEEKLY_TREND_WEEKS = 8;

/** 使う系列の id の頭（後ろにエリアが付く） */
export const WEEKLY_SERIES_PREFIX = {
  spot: 'jepx-spot-',
  top8: 'jepx-spread-top8-',
  top4: 'jepx-spread-top4-',
  bottom8: 'jepx-bottom8avg-',
} as const;
export type WeeklyMetric = keyof typeof WEEKLY_SERIES_PREFIX;

export function weeklySeriesIds(): string[] {
  const out: string[] = [];
  for (const m of Object.keys(WEEKLY_SERIES_PREFIX) as WeeklyMetric[]) {
    for (const a of WEEKLY_AREAS) out.push(`${WEEKLY_SERIES_PREFIX[m]}${a}`);
  }
  return out;
}

export type DailyMap = Record<string, number>;
export type JepxDaily = Record<WeeklyMetric, Record<WeeklyAreaKey, DailyMap>>;
export type SeriesLike = { id: string; points: Array<{ date: string; value: number | null }> };

/** 系列の配列を、指標 → エリア → 日付 → 値 の形にする（null と数でない値は入れない） */
export function toJepxDaily(series: SeriesLike[]): JepxDaily {
  const empty = (): Record<WeeklyAreaKey, DailyMap> => {
    const o = {} as Record<WeeklyAreaKey, DailyMap>;
    for (const a of WEEKLY_AREAS) o[a] = {};
    return o;
  };
  const out: JepxDaily = { spot: empty(), top8: empty(), top4: empty(), bottom8: empty() };
  for (const s of series) {
    for (const m of Object.keys(WEEKLY_SERIES_PREFIX) as WeeklyMetric[]) {
      const prefix = WEEKLY_SERIES_PREFIX[m];
      if (!s.id.startsWith(prefix)) continue;
      const area = s.id.slice(prefix.length) as WeeklyAreaKey;
      if (!(WEEKLY_AREAS as readonly string[]).includes(area)) continue;
      const map = out[m][area];
      for (const p of s.points) {
        if (typeof p.value === 'number' && Number.isFinite(p.value) && /^\d{4}-\d{2}-\d{2}$/.test(p.date)) map[p.date] = p.value;
      }
    }
  }
  return out;
}

// ─── 日付（'YYYY-MM-DD' の文字のまま扱う。時刻と時差を持ち込まない） ───────────────────────────

function toUtc(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}
function fromUtc(ms: number): string {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`;
}
export function addDays(date: string, n: number): string {
  return fromUtc(toUtc(date) + n * 86400000);
}
/** その日を含む週の月曜 */
export function mondayOf(date: string): string {
  const dow = new Date(toUtc(date)).getUTCDay(); // 0=日 … 6=土
  return addDays(date, dow === 0 ? -6 : 1 - dow);
}
export function weekDays(monday: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}
export function isMonday(date: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && new Date(toUtc(date)).getUTCDay() === 1 && fromUtc(toUtc(date)) === date;
}

// ─── 集計 ──────────────────────────────────────────────────────────────

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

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

/** 平均の系列が、10 か所とも 7 日そろっている週か */
export function isCompleteWeek(data: JepxDaily, monday: string): boolean {
  const days = weekDays(monday);
  return WEEKLY_AREAS.every((a) => days.every((d) => typeof data.spot[a][d] === 'number'));
}

/**
 * そろっている週の月曜を、新しい順に（最初の号より前は出さない）。
 * asOf（集計した日・JST の YYYY-MM-DD）を渡すと、日曜の受渡日が asOf より後の週は出さない
 * （スポットは受渡の前の日に決まるので、土曜のうちに日曜ぶんまで値がそろう。号は日曜になってから出す＝
 *   「実行日より後の日付を出さない」src/lib/eic-date.ts の決まりと同じ向き）。
 */
export function listWeeks(data: JepxDaily, firstMonday: string = WEEKLY_FIRST_MONDAY, asOf?: string): string[] {
  const dates = Object.keys(data.spot.system).sort();
  if (dates.length === 0) return [];
  const out: string[] = [];
  for (let m = mondayOf(dates[dates.length - 1]); m >= firstMonday; m = addDays(m, -7)) {
    if (asOf && addDays(m, 6) > asOf) continue;
    if (isCompleteWeek(data, m)) out.push(m);
  }
  return out;
}

export type WeekAreaRow = {
  area: WeeklyAreaKey;
  label: string;
  /** 平均（円/kWh・7 日の単純平均） */
  spot: number;
  spotPrev: number | null;
  spotDiff: number | null;
  /** 52 週前の同じ曜日の並びの週の平均 */
  spotYearAgo: number | null;
  /** 4 時間ぶんの値差（高い 8 コマの平均 − 安い 8 コマの平均）の週平均と、平均に入った日数 */
  top8: number | null;
  top8Days: number;
  top8Prev: number | null;
  top8Diff: number | null;
  top8Max: number | null;
  top8MaxDate: string | null;
  /** 2 時間ぶんの値差（高い 4 コマの平均 − 安い 4 コマの平均）の週平均 */
  top4: number | null;
  /** 安い 8 コマの平均がしきい値以下だった日数 */
  lowDays: number;
};

export type WeekTrendRow = {
  monday: string;
  sunday: string;
  spotSystem: number;
  top8System: number | null;
  /** 9 エリアで 4 時間ぶんの値差が最も大きいエリア（同じ値のエリアは「・」でつなぐ） */
  top8TopArea: string | null;
  top8TopValue: number | null;
};

export type WeekReport = {
  monday: string;
  sunday: string;
  prevMonday: string;
  yearAgoMonday: string;
  rows: WeekAreaRow[];
  system: WeekAreaRow;
  /** 9 エリア（システムを除く）で平均が最も高い・低いエリアと、その差。同じ値（2 桁）のエリアは highestAreas・lowestAreas に全部入る */
  highest: WeekAreaRow;
  lowest: WeekAreaRow;
  highestAreas: string[];
  lowestAreas: string[];
  gap: number;
  /** 9 エリアを 4 時間ぶんの値差の大きい順に（値が無いエリアは後ろ） */
  top8Rank: WeekAreaRow[];
  top8Down: number;
  top8Up: number;
  top8Same: number;
  /** 週の中で 4 時間ぶんの値差が最も大きかった日（9 エリア）。同じ値のエリアはまとめる */
  top8Peak: { value: number; date: string; areas: string[] } | null;
  trend: WeekTrendRow[];
};

function areaRow(data: JepxDaily, area: WeeklyAreaKey, monday: string): WeekAreaRow {
  const days = weekDays(monday);
  const prevDays = weekDays(addDays(monday, -7));
  const yearAgoDays = weekDays(addDays(monday, -364));
  const spot = meanOf(data.spot[area], days);
  const spotPrev = meanOf(data.spot[area], prevDays);
  const spotYearAgo = meanOf(data.spot[area], yearAgoDays);
  const top8 = meanOf(data.top8[area], days);
  const top8Prev = meanOf(data.top8[area], prevDays);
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
  const lowDays = days.filter((d) => typeof data.bottom8[area][d] === 'number' && data.bottom8[area][d] <= WEEKLY_LOW_THRESHOLD).length;
  return {
    area,
    label: WEEKLY_AREA_LABEL[area],
    spot: spot.mean as number,
    spotPrev: spotPrev.n === 7 ? spotPrev.mean : null,
    spotDiff: spotPrev.n === 7 ? diff2(spot.mean, spotPrev.mean) : null,
    spotYearAgo: spotYearAgo.n === 7 ? spotYearAgo.mean : null,
    top8: top8.mean,
    top8Days: top8.n,
    top8Prev: top8Prev.mean,
    top8Diff: diff2(top8.mean, top8Prev.mean),
    top8Max,
    top8MaxDate,
    top4: top4.mean,
    lowDays,
  };
}

/** 1 週間ぶんの号。そろっていない週は null */
export function buildWeek(data: JepxDaily, monday: string): WeekReport | null {
  if (!isMonday(monday) || !isCompleteWeek(data, monday)) return null;
  const rows = WEEKLY_AREAS.map((a) => areaRow(data, a, monday));
  const system = rows[0];
  const areas = rows.slice(1);
  const highest = areas.reduce((a, b) => (b.spot > a.spot ? b : a));
  const lowest = areas.reduce((a, b) => (b.spot < a.spot ? b : a));
  const top8Rank = [...areas].sort((a, b) => (b.top8 ?? -Infinity) - (a.top8 ?? -Infinity));
  const withDiff = areas.filter((r) => r.top8Diff !== null);
  let peak: WeekReport['top8Peak'] = null;
  for (const r of areas) {
    if (r.top8Max === null || r.top8MaxDate === null) continue;
    if (peak === null || r.top8Max > peak.value) peak = { value: r.top8Max, date: r.top8MaxDate, areas: [r.label] };
    else if (r.top8Max === peak.value && r.top8MaxDate === peak.date) peak.areas.push(r.label);
  }
  const trend: WeekTrendRow[] = [];
  for (let i = 0; i < WEEKLY_TREND_WEEKS; i++) {
    const m = addDays(monday, -7 * i);
    if (!isCompleteWeek(data, m)) break;
    const sys = areaRow(data, 'system', m);
    const rank = WEEKLY_AREAS.slice(1)
      .map((a) => areaRow(data, a, m))
      .filter((r) => r.top8 !== null)
      .sort((a, b) => (b.top8 as number) - (a.top8 as number));
    const topValue = rank[0]?.top8 ?? null;
    const topAreas = rank.filter((r) => r.top8 === topValue).map((r) => r.label);
    trend.push({ monday: m, sunday: addDays(m, 6), spotSystem: sys.spot, top8System: sys.top8, top8TopArea: topAreas.length > 0 ? topAreas.join('・') : null, top8TopValue: topValue });
  }
  return {
    monday,
    sunday: addDays(monday, 6),
    prevMonday: addDays(monday, -7),
    yearAgoMonday: addDays(monday, -364),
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
    trend,
  };
}

// ─── 表示の形 ──────────────────────────────────────────────────────────

export function fmt2(n: number | null): string {
  return n === null ? '—' : n.toFixed(2);
}
export function fmtSigned2(n: number | null): string {
  if (n === null) return '—';
  if (n === 0) return '±0.00';
  return `${n > 0 ? '+' : '−'}${Math.abs(n).toFixed(2)}`;
}
/** '2026-11-30' → '11/30' */
export function mdLabel(date: string): string {
  const [, m, d] = date.split('-').map(Number);
  return `${m}/${d}`;
}
/** '2026-11-30' → '2026年11月30日' */
export function ymdLabel(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return `${y}年${m}月${d}日`;
}
/**
 * 前との差の言い方（号の題名と、入口のカードで使う 1 か所・市場のページの直しの便 2026-12-08）。
 * 「前の週より 1.23 円低い」の形。差が 0 なら「前の週と同じ」。前の値が無ければ null。
 * 号の要点の 1 文目（weekSentences・market-monthly の monthSentences）と同じ数（spotDiff の絶対値を 2 桁）を使う。
 */
export function diffPhrase(s: { spotPrev: number | null; spotDiff: number | null }, prevWord: string): string | null {
  if (s.spotPrev === null || s.spotDiff === null) return null;
  return s.spotDiff === 0 ? `${prevWord}と同じ` : `${prevWord}より ${fmt2(Math.abs(s.spotDiff))} 円${s.spotDiff < 0 ? '低い' : '高い'}`;
}

/** 号の題名の後ろ半分: 「システムプライス 22.93 円、前の週より 1.23 円低い」（見出しだけで結論が分かるように） */
export function systemHeadline(s: { spot: number; spotPrev: number | null; spotDiff: number | null }, prevWord: string): string {
  const d = diffPhrase(s, prevWord);
  return `システムプライス ${fmt2(s.spot)} 円${d ? `、${d}` : ''}`;
}

/** 週の言い方: '2026年11月30日〜12月6日'（年をまたぐ週は後ろにも年を付ける） */
export function weekRangeLabel(monday: string): string {
  const sunday = addDays(monday, 6);
  const [y1] = monday.split('-').map(Number);
  const [y2, m2, d2] = sunday.split('-').map(Number);
  return `${ymdLabel(monday)}〜${y1 === y2 ? '' : `${y2}年`}${m2}月${d2}日`;
}

/**
 * 号のいちばん上に出す定型の文（数字だけ。理由・見通しは作らない）。
 * 文の中の小数 2 桁の数は、どれも WeekReport の値（weekNumberSet）にある — 検査が毎ビルド確かめる。
 */
export function weekSentences(w: WeekReport): string[] {
  const out: string[] = [];
  const s = w.system;
  let first = `システムプライスの週平均は ${fmt2(s.spot)} 円/kWh。`;
  if (s.spotPrev !== null && s.spotDiff !== null) {
    first +=
      s.spotDiff === 0
        ? `前の週（${fmt2(s.spotPrev)} 円）と同じ。`
        : `前の週（${fmt2(s.spotPrev)} 円）より ${fmt2(Math.abs(s.spotDiff))} 円${s.spotDiff < 0 ? '低い' : '高い'}。`;
  }
  if (s.spotYearAgo !== null) first += `52 週前の同じ週は ${fmt2(s.spotYearAgo)} 円。`;
  out.push(first);

  out.push(
    `エリア別の平均は、${w.highestAreas.join('・')}が最も高く ${fmt2(w.highest.spot)} 円、${w.lowestAreas.join('・')}が最も低く ${fmt2(w.lowest.spot)} 円（差 ${fmt2(w.gap)} 円）。`,
  );

  // 値差の大きい順に 3 エリアまで。同じ値（2 桁）のエリアは 1 つにまとめ、3 番目と同じ値のエリアも落とさない
  const ranked = w.top8Rank.filter((r) => r.top8 !== null);
  const groups: Array<{ value: number; labels: string[] }> = [];
  let covered = 0;
  for (const r of ranked) {
    const last = groups[groups.length - 1];
    if (last && last.value === r.top8) last.labels.push(r.label);
    else if (covered >= 3) break;
    else groups.push({ value: r.top8 as number, labels: [r.label] });
    covered += 1;
  }
  if (ranked.length >= 3) {
    let third = `4 時間ぶんの値差（高い 8 コマの平均 − 安い 8 コマの平均）の週平均は、${groups.map((g) => `${g.labels.join('・')} ${fmt2(g.value)} 円`).join('、')}の順。`;
    const parts: string[] = [];
    if (w.top8Down > 0) parts.push(`${w.top8Down} エリアで前の週より小さく`);
    if (w.top8Up > 0) parts.push(`${w.top8Up} エリアで大きく`);
    if (w.top8Same > 0) parts.push(`${w.top8Same} エリアで同じに`);
    if (parts.length > 0) third += `9 エリアのうち ${parts.join('、')}なった。`;
    out.push(third);
  }

  let fourth = '';
  if (w.top8Peak) fourth += `値差が最も大きかった日は ${mdLabel(w.top8Peak.date)} の${w.top8Peak.areas.join('・')}（${fmt2(w.top8Peak.value)} 円）。`;
  const low = w.rows.slice(1).filter((r) => r.lowDays > 0).sort((a, b) => b.lowDays - a.lowDays);
  if (low.length > 0) fourth += `安い 8 コマの平均が ${WEEKLY_LOW_THRESHOLD} 円以下だった日は、${low.map((r) => `${r.label} ${r.lowDays} 日`).join('・')}。`;
  if (fourth) out.push(fourth);
  return out;
}

/** 号に出ている小数 2 桁の数の全部（文・見どころの数字の照合に使う） */
export function weekNumberSet(w: WeekReport): Set<string> {
  const set = new Set<string>();
  const add = (n: number | null) => {
    if (n !== null) {
      set.add(n.toFixed(2));
      set.add(Math.abs(n).toFixed(2));
    }
  };
  for (const r of w.rows) {
    for (const n of [r.spot, r.spotPrev, r.spotDiff, r.spotYearAgo, r.top8, r.top8Prev, r.top8Diff, r.top8Max, r.top4]) add(n);
  }
  add(w.gap);
  for (const t of w.trend) {
    add(t.spotSystem);
    add(t.top8System);
    add(t.top8TopValue);
  }
  return set;
}

// ─── 参考: その週の気温と日照時間（気象庁・週次メモに気温と日照時間を足す便 2026-12-07） ───────────────────

/**
 * 9 エリアの代表の観測点（EIC Data のカタログの jma-* 系列が使っている気象官署）。
 * ★名前は、生成のとき（scripts/precompute-market-weekly.ts）にカタログの系列の名前と照らす。違ったら天気は載せない。
 */
export const WEEKLY_WEATHER_AREAS = ['hokkaido', 'tohoku', 'tokyo', 'chubu', 'hokuriku', 'kansai', 'chugoku', 'shikoku', 'kyushu'] as const;
export type WeeklyWeatherAreaKey = (typeof WEEKLY_WEATHER_AREAS)[number];
export const WEEKLY_WEATHER_STATION: Record<WeeklyWeatherAreaKey, string> = {
  hokkaido: '札幌',
  tohoku: '仙台',
  tokyo: '東京',
  chubu: '名古屋',
  hokuriku: '金沢',
  kansai: '大阪',
  chugoku: '広島',
  shikoku: '高松',
  kyushu: '福岡',
};

/** 使う系列の id の頭（後ろにエリアが付く）: 日平均気温（℃）と日照時間（時間） */
export const WEEKLY_WEATHER_PREFIX = { temp: 'jma-temp-avg-', sun: 'jma-sunshine-' } as const;
export type WeeklyWeatherMetric = keyof typeof WEEKLY_WEATHER_PREFIX;

export function weeklyWeatherSeriesIds(): string[] {
  const out: string[] = [];
  for (const m of Object.keys(WEEKLY_WEATHER_PREFIX) as WeeklyWeatherMetric[]) {
    for (const a of WEEKLY_WEATHER_AREAS) out.push(`${WEEKLY_WEATHER_PREFIX[m]}${a}`);
  }
  return out;
}

export type WeatherDaily = Record<WeeklyWeatherMetric, Record<WeeklyWeatherAreaKey, DailyMap>>;

/** 系列の配列を、指標 → エリア → 日付 → 値 の形にする（null と数でない値は入れない） */
export function toWeatherDaily(series: SeriesLike[]): WeatherDaily {
  const empty = (): Record<WeeklyWeatherAreaKey, DailyMap> => {
    const o = {} as Record<WeeklyWeatherAreaKey, DailyMap>;
    for (const a of WEEKLY_WEATHER_AREAS) o[a] = {};
    return o;
  };
  const out: WeatherDaily = { temp: empty(), sun: empty() };
  for (const s of series) {
    for (const m of Object.keys(WEEKLY_WEATHER_PREFIX) as WeeklyWeatherMetric[]) {
      const prefix = WEEKLY_WEATHER_PREFIX[m];
      if (!s.id.startsWith(prefix)) continue;
      const area = s.id.slice(prefix.length) as WeeklyWeatherAreaKey;
      if (!(WEEKLY_WEATHER_AREAS as readonly string[]).includes(area)) continue;
      for (const p of s.points) {
        if (typeof p.value === 'number' && Number.isFinite(p.value) && /^\d{4}-\d{2}-\d{2}$/.test(p.date)) out[m][area][p.date] = p.value;
      }
    }
  }
  return out;
}

export type WeatherSeriesLike = SeriesLike & { meta?: { name?: string; license_notice?: string } };

/**
 * 天気の 18 系列が使えるかを見る。使えない理由を返す（空の配列なら使える）。
 * 生成（precompute-market-weekly）と検査（verify-market-weekly）が同じ判定を通す。
 *   - 18 本そろっている・どれも点がある
 *   - 気温の系列の名前が「<観測点> 日平均気温」の形で、観測点が WEEKLY_WEATHER_STATION と同じ（観測点が替わったのに古い名前で出さない）
 *   - license_notice が 1 通りで、空でない（出所の行を逐語で出すため）
 */
export function weatherSeriesProblems(series: readonly WeatherSeriesLike[]): string[] {
  const problems: string[] = [];
  const byId = new Map(series.map((s) => [s.id, s]));
  for (const id of weeklyWeatherSeriesIds()) {
    const s = byId.get(id);
    if (!s || !Array.isArray(s.points) || s.points.length === 0) problems.push(`${id}: 系列が無いか、空`);
  }
  for (const a of WEEKLY_WEATHER_AREAS) {
    const name = byId.get(`${WEEKLY_WEATHER_PREFIX.temp}${a}`)?.meta?.name ?? '';
    if (!name.startsWith(`${WEEKLY_WEATHER_STATION[a]} `)) problems.push(`${a}: 観測点の名前がカタログ（「${name}」）と違う（こちらは「${WEEKLY_WEATHER_STATION[a]}」）`);
  }
  const notices = new Set(series.filter((s) => weeklyWeatherSeriesIds().includes(s.id)).map((s) => (s.meta?.license_notice ?? '').trim()));
  if (notices.size !== 1 || notices.has('')) problems.push(`license_notice が ${notices.size} 通り、または空`);
  return problems;
}

/** 小数 1 桁に丸める（気温と日照時間は、もとの値が 0.1 きざみ） */
export function round1(n: number): number {
  return Math.round((n + Number.EPSILON) * 10) / 10;
}

export type WeekWeatherRow = {
  area: WeeklyWeatherAreaKey;
  /** エリアの名前（'北海道' など） */
  label: string;
  /** 観測点（'札幌' など） */
  station: string;
  /** 日平均気温の週平均（℃） */
  temp: number;
  tempPrev: number | null;
  /** 前の週との差（1 桁の値どうしで引く） */
  tempDiff: number | null;
  /** 52 週前の同じ週 */
  tempYearAgo: number | null;
  /** 日照時間の週の合計（時間） */
  sun: number;
  sunPrev: number | null;
  sunDiff: number | null;
};
export type WeekWeather = { rows: WeekWeatherRow[] };

/** その週の 7 日がそろっていれば、[平均, 合計]。1 日でも欠けたら null */
function weekStat(map: DailyMap, monday: string): { mean: number; sum: number } | null {
  let sum = 0;
  for (const d of weekDays(monday)) {
    const v = map[d];
    if (typeof v !== 'number') return null;
    sum += v;
  }
  return { mean: sum / 7, sum };
}

/**
 * その週の気温と日照時間。9 か所とも、気温も日照時間も 7 日そろった週だけ返す（1 つでも欠ければ null＝載せない）。
 * 前の週・52 週前は、そろっていなければその欄だけ null。
 */
export function buildWeekWeather(w: WeatherDaily, monday: string): WeekWeather | null {
  const rows: WeekWeatherRow[] = [];
  for (const a of WEEKLY_WEATHER_AREAS) {
    const t = weekStat(w.temp[a], monday);
    const s = weekStat(w.sun[a], monday);
    if (!t || !s) return null;
    const tPrev = weekStat(w.temp[a], addDays(monday, -7));
    const tYear = weekStat(w.temp[a], addDays(monday, -364));
    const sPrev = weekStat(w.sun[a], addDays(monday, -7));
    const temp = round1(t.mean);
    const sun = round1(s.sum);
    const tempPrev = tPrev ? round1(tPrev.mean) : null;
    const sunPrev = sPrev ? round1(sPrev.sum) : null;
    rows.push({
      area: a,
      label: WEEKLY_AREA_LABEL[a],
      station: WEEKLY_WEATHER_STATION[a],
      temp,
      tempPrev,
      tempDiff: tempPrev === null ? null : round1(temp - tempPrev),
      tempYearAgo: tYear ? round1(tYear.mean) : null,
      sun,
      sunPrev,
      sunDiff: sunPrev === null ? null : round1(sun - sunPrev),
    });
  }
  return { rows };
}

export function fmt1(n: number | null): string {
  if (n === null) return '—';
  return `${n < 0 ? '−' : ''}${Math.abs(n).toFixed(1)}`;
}
export function fmtSigned1(n: number | null): string {
  if (n === null) return '—';
  if (n === 0) return '±0.0';
  return `${n > 0 ? '+' : '−'}${Math.abs(n).toFixed(1)}`;
}

/** 天気の表に出ている小数 1 桁の数の全部（見どころの数字の照合に使う） */
export function weekWeatherNumberSet(w: WeekWeather | null): Set<string> {
  const set = new Set<string>();
  if (!w) return set;
  for (const r of w.rows) {
    for (const n of [r.temp, r.tempPrev, r.tempDiff, r.tempYearAgo, r.sun, r.sunPrev, r.sunDiff]) if (n !== null) set.add(Math.abs(n).toFixed(1));
  }
  return set;
}

// ─── 見どころ（人が書く短い文。src/data/market-weekly-notes.json） ─────────────────────────────

export type WeeklyNote = {
  /** 3〜5 行の文。数字は、その号の表にある値だけ */
  notes: string[];
  /** 理由などを書いたときの一次（無ければ空） */
  sources?: Array<{ title: string; publisher: string; url: string }>;
  /** 書いた日 */
  written: string;
};

/** 見どころに入れない語（先の見通し・売り買いのすすめ・言い切り） */
export const WEEKLY_NOTE_FORBIDDEN = ['見通し', '予想', '予測', 'もうか', '儲', '買い時', '売り時', 'おすすめ', '推奨', '必ず', '確実'];

// ─── 生成物（src/lib/generated/market-weekly.json・scripts/precompute-market-weekly.ts が毎ビルド書く） ───────────

export type MarketWeeklyIssueData = {
  report: WeekReport;
  /** weekSentences(report) の結果 */
  sentences: string[];
  /** 見どころ（無い週は null） */
  note: WeeklyNote | null;
  /** 参考: その週の気温と日照時間（気象庁の値が 9 か所とも 7 日そろうまでは null） */
  weather: WeekWeather | null;
};

export type MarketWeeklyFile = {
  /** 集計した日（JST・YYYY-MM-DD） */
  run_date: string;
  /** JEPX の系列の license_notice（逐語の行。要約しない） */
  notice_lines: string[];
  /** 気象庁の系列の license_notice（逐語の行）。天気を 1 号も載せていないときは空 */
  weather_notice_lines: string[];
  /** 号の月曜（受渡日）。新しい順 */
  weeks: string[];
  issues: Record<string, MarketWeeklyIssueData>;
};

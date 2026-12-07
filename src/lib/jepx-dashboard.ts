/**
 * src/lib/jepx-dashboard.ts — /market/jepx の「直近 30 日の動きと、値差の試算」の計算（2026-12-07・模擬データの置き換えの便）
 *
 * 何をするか
 * ----------
 * EIC Data のカタログの JEPX 日次系列（平均・高い 8 コマの平均・安い 8 コマの平均・値差 2 種。どれも JEPX の 48 コマの公表値から
 * 日ごとに集計・加工した値）から、直近 30 日ぶんの日ごとの値と、直近 12 か月（そろった月だけ）の月ごとの平均を取り出す。
 * 値差の試算（容量と往復効率を入れて、売りと買いの差額を出す）の式もここに置く。
 *
 * 2026-12-07 まで、この画面は作りものの数字（src/data/jepx-history.ts の模擬データ）で動いていた。
 * 12/6 のチーム議論（山口「確かめられない数字は載せないという当サイトの決まりに合わない」）で、本物の値に替えると決めた。
 * 30 分ごとの値はカタログに無いので、30 分 × 日のヒートマップは「エリア × 日」に替えた。1 日 2 サイクルの計算は外した
 * （高い 8 コマ・安い 8 コマの平均からは、1 日 1 回・4 時間ぶんしか正しく計算できない）。
 *
 * 決まり
 * ------
 * - 数字は全部ここで出す。生成（scripts/precompute-jepx-dashboard.ts）も検査（scripts/verify-jepx-dashboard.ts）も画面も、この関数を通す（#119）。
 * - 集計した日（JST）より後の受渡日は出さない（src/lib/eic-date.ts の決まりと同じ向き）。
 * - 月ごとの平均は、その月の全部の日がそろった月だけ（途中の月は出さない）。
 *
 * ★このファイルはデータを import しない（引数で受ける）。ブラウザの部品（JEPXDashboard）からも読むので、
 *   ほかの lib（market-weekly など）も import しない。
 */

export const DASH_AREAS = ['system', 'hokkaido', 'tohoku', 'tokyo', 'chubu', 'hokuriku', 'kansai', 'chugoku', 'shikoku', 'kyushu'] as const;
export type DashAreaKey = (typeof DASH_AREAS)[number];

export const DASH_AREA_LABEL: Record<DashAreaKey, string> = {
  system: 'システムプライス',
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

/** 日ごとの値を出す日数 */
export const DASH_DAYS = 30;
/** 月ごとの平均を出す月の数 */
export const DASH_MONTHS = 12;

/** 使う系列の id の頭（後ろにエリアが付く） */
export const DASH_SERIES_PREFIX = {
  spot: 'jepx-spot-',
  high8: 'jepx-top8avg-',
  low8: 'jepx-bottom8avg-',
  spread8: 'jepx-spread-top8-',
  spread4: 'jepx-spread-top4-',
} as const;
export type DashMetric = keyof typeof DASH_SERIES_PREFIX;
const METRICS = Object.keys(DASH_SERIES_PREFIX) as DashMetric[];

export function dashSeriesIds(): string[] {
  const out: string[] = [];
  for (const m of METRICS) for (const a of DASH_AREAS) out.push(`${DASH_SERIES_PREFIX[m]}${a}`);
  return out;
}

export type DashSeriesLike = { id: string; points: Array<{ date: string; value: number | null }> };

/** 1 日ぶん（円/kWh。値が無い日は null） */
export type DashDay = {
  date: string;
  /** 日平均（48 コマの単純平均） */
  spot: number | null;
  /** 高い 8 コマの平均 */
  high8: number | null;
  /** 安い 8 コマの平均 */
  low8: number | null;
  /** 4 時間ぶんの値差（高い 8 コマの平均 − 安い 8 コマの平均） */
  spread8: number | null;
  /** 2 時間ぶんの値差（高い 4 コマの平均 − 安い 4 コマの平均） */
  spread4: number | null;
};

/** 1 か月ぶん */
export type DashMonth = {
  /** YYYY-MM */
  ym: string;
  /** 日平均の、その月の平均（全部の日がそろった月だけ。欠けがあれば null） */
  spot: number | null;
  /** 平均に入れた日数 */
  days: number;
  /** 4 時間ぶんの値差の、その月の平均（値のある日だけで平均） */
  spread8: number | null;
  spread8Days: number;
};

export type JepxDashData = {
  /** 集計した日（JST・YYYY-MM-DD） */
  run_date: string;
  /** JEPX の系列の license_notice（逐語の行） */
  notice_lines: string[];
  /** 日ごとの値の日付（古い順・最大 DASH_DAYS 日） */
  days: string[];
  /** 月ごとの平均の月（古い順・最大 DASH_MONTHS か月） */
  months: string[];
  daily: Record<DashAreaKey, DashDay[]>;
  monthly: Record<DashAreaKey, DashMonth[]>;
};

function daysInMonth(ym: string): string[] {
  const [y, m] = ym.split('-').map(Number);
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) => `${ym}-${String(i + 1).padStart(2, '0')}`);
}

function prevMonth(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
}

/**
 * 系列の配列から、画面に渡す形を作る。
 * - 日: システムプライスの日平均がある日のうち、runDate 以前の新しい DASH_DAYS 日。
 * - 月: その最後の日より前で終わる月のうち、新しい DASH_MONTHS か月（最後の日が月末なら、その月も入る）。
 */
export function buildJepxDashData(series: readonly DashSeriesLike[], runDate: string, noticeLines: readonly string[]): JepxDashData {
  const maps = {} as Record<DashMetric, Record<DashAreaKey, Map<string, number>>>;
  for (const m of METRICS) {
    maps[m] = {} as Record<DashAreaKey, Map<string, number>>;
    for (const a of DASH_AREAS) maps[m][a] = new Map();
  }
  for (const s of series) {
    for (const m of METRICS) {
      const prefix = DASH_SERIES_PREFIX[m];
      if (!s.id.startsWith(prefix)) continue;
      const area = s.id.slice(prefix.length) as DashAreaKey;
      if (!(DASH_AREAS as readonly string[]).includes(area)) continue;
      for (const p of s.points) {
        if (typeof p.value === 'number' && Number.isFinite(p.value) && /^\d{4}-\d{2}-\d{2}$/.test(p.date)) maps[m][area].set(p.date, p.value);
      }
    }
  }

  const allDates = Array.from(maps.spot.system.keys())
    .filter((d) => d <= runDate)
    .sort();
  const days = allDates.slice(-DASH_DAYS);
  const lastDate = days[days.length - 1] ?? null;

  const months: string[] = [];
  if (lastDate) {
    const lastYm = lastDate.slice(0, 7);
    const lastOfMonth = daysInMonth(lastYm).pop() as string;
    let ym = lastDate === lastOfMonth ? lastYm : prevMonth(lastYm);
    for (let i = 0; i < DASH_MONTHS; i++) {
      months.unshift(ym);
      ym = prevMonth(ym);
    }
  }

  // 値は丸めずに渡す（値差の試算を、元の系列の値どおりに計算するため。丸めるのは表示のときだけ）
  const get = (m: DashMetric, a: DashAreaKey, d: string): number | null => {
    const v = maps[m][a].get(d);
    return typeof v === 'number' ? v : null;
  };

  const daily = {} as Record<DashAreaKey, DashDay[]>;
  const monthly = {} as Record<DashAreaKey, DashMonth[]>;
  for (const a of DASH_AREAS) {
    daily[a] = days.map((d) => ({ date: d, spot: get('spot', a, d), high8: get('high8', a, d), low8: get('low8', a, d), spread8: get('spread8', a, d), spread4: get('spread4', a, d) }));
    monthly[a] = months.map((ym) => {
      const ds = daysInMonth(ym);
      const spots = ds.map((d) => maps.spot[a].get(d)).filter((v): v is number => typeof v === 'number');
      const spreads = ds.map((d) => maps.spread8[a].get(d)).filter((v): v is number => typeof v === 'number');
      return {
        ym,
        spot: spots.length === ds.length ? spots.reduce((s, v) => s + v, 0) / spots.length : null,
        days: spots.length,
        spread8: spreads.length > 0 ? spreads.reduce((s, v) => s + v, 0) / spreads.length : null,
        spread8Days: spreads.length,
      };
    });
  }

  return { run_date: runDate, notice_lines: [...noticeLines], days, months, daily, monthly };
}

// ─── 値差の試算 ─────────────────────────────────────────────────────────────

/**
 * 1 日ぶんの、売りと買いの差額（円）。
 *   容量（MWh）ぶんを高い 8 コマで放電し、そのために 容量 ÷ 往復効率 を安い 8 コマで充電したとする。
 *   差額 = 容量 × 1,000 ×（高い 8 コマの平均 − 安い 8 コマの平均 ÷ 往復効率）
 * 差額が負になる日（値差が小さい日）は、動かさないとして 0。値が無い日・入力がおかしいときは null。
 */
export function arbitrageDay(high8: number | null, low8: number | null, capacityMWh: number, efficiency: number): number | null {
  if (high8 === null || low8 === null) return null;
  if (!(capacityMWh > 0) || !(efficiency > 0) || efficiency > 1) return null;
  const v = capacityMWh * 1000 * (high8 - low8 / efficiency);
  return v > 0 ? v : 0;
}

export type ArbitrageSummary = {
  /** 計算に入れた日数（高い 8 コマ・安い 8 コマの平均が両方ある日） */
  days: number;
  /** 1 日あたりの平均（円） */
  avgPerDay: number | null;
  /** 合計（円） */
  total: number | null;
  best: { date: string; value: number } | null;
  worst: { date: string; value: number } | null;
  /** 差額が 0 になった日（動かさない日）の数 */
  zeroDays: number;
  /** 4 時間ぶんの値差の平均（円/kWh） */
  avgSpread8: number | null;
};

export function arbitrageSummary(days: readonly DashDay[], capacityMWh: number, efficiency: number): ArbitrageSummary {
  const rows: Array<{ date: string; value: number }> = [];
  for (const d of days) {
    const v = arbitrageDay(d.high8, d.low8, capacityMWh, efficiency);
    if (v !== null) rows.push({ date: d.date, value: v });
  }
  const spreads = days.map((d) => d.spread8).filter((v): v is number => v !== null);
  const avgSpread8 = spreads.length > 0 ? spreads.reduce((s, v) => s + v, 0) / spreads.length : null;
  if (rows.length === 0) return { days: 0, avgPerDay: null, total: null, best: null, worst: null, zeroDays: 0, avgSpread8 };
  const total = rows.reduce((s, r) => s + r.value, 0);
  let best = rows[0];
  let worst = rows[0];
  for (const r of rows) {
    if (r.value > best.value) best = r;
    if (r.value < worst.value) worst = r;
  }
  return { days: rows.length, avgPerDay: total / rows.length, total, best, worst, zeroDays: rows.filter((r) => r.value === 0).length, avgSpread8 };
}

/** 10 か所を、1 日あたりの平均の大きい順に（値が無い所は最後） */
export function compareAreas(daily: Record<DashAreaKey, readonly DashDay[]>, capacityMWh: number, efficiency: number): Array<{ area: DashAreaKey; summary: ArbitrageSummary }> {
  return DASH_AREAS.map((area) => ({ area, summary: arbitrageSummary(daily[area] ?? [], capacityMWh, efficiency) })).sort(
    (a, b) => (b.summary.avgPerDay ?? -1) - (a.summary.avgPerDay ?? -1),
  );
}

// ─── 表示の小道具 ───────────────────────────────────────────────────────────

/** '23.68'（無ければ '—'）。39.775 のような 2 進の誤差で 39.77 にならないように、わずかに足してから丸める（週次メモの round2 と同じ） */
export function dashFmt2(n: number | null): string {
  return n === null ? '—' : (Math.round((n + Number.EPSILON) * 100) / 100).toFixed(2);
}

/** '1,234,567 円'（無ければ '—'） */
export function dashFmtYen(n: number | null): string {
  return n === null ? '—' : `${Math.round(n).toLocaleString('ja-JP')} 円`;
}

/** '2026-12-06' → '12/6' */
export function dashMd(date: string): string {
  const [, m, d] = date.split('-').map(Number);
  return `${m}/${d}`;
}

/** '2026-11' → '2026年11月' */
export function dashYm(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return `${y}年${m}月`;
}

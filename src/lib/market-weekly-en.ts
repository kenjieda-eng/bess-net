/**
 * src/lib/market-weekly-en.ts — JEPX 週次マーケットメモの英語版の言い方（英語版の便・2026-12-11）
 *
 * - 数字は日本語版と同じ号（src/lib/generated/market-weekly.json の WeekReport）から取る。ここでは計算をしない（文と日付の言い方だけ）。
 * - 翻訳ではなく、同じ数字から英語の定型の文を作る（EDAさん 2026-12-09「英語版を作る」・翻訳しない）。値動きの理由と見通しは書かない。
 * - エリアの名前は、号の日本語の名前（'東京'・'中国・九州' のように「・」でつないだものも）から英語の名前に引き直す。
 * - 文の中の小数 2 桁の数は、日本語版と同じく、どれも号の表の値（weekNumberSet）にある — scripts/verify-market-weekly.ts が毎ビルド確かめる。
 * ★ブラウザの部品（'use client'）から import しない。
 */
import {
  WEEKLY_AREA_LABEL,
  WEEKLY_LOW_THRESHOLD,
  addDays,
  fmt2,
  type WeekReport,
  type WeeklyAreaKey,
  type WeeklyWeatherAreaKey,
} from '@/lib/market-weekly';

/** エリアの英語の名前（日本語版の WEEKLY_AREA_LABEL と同じキー）。システムプライスは 'System price' */
export const WEEKLY_AREA_LABEL_EN: Record<WeeklyAreaKey, string> = {
  system: 'System price',
  hokkaido: 'Hokkaido',
  tohoku: 'Tohoku',
  tokyo: 'Tokyo',
  chubu: 'Chubu',
  hokuriku: 'Hokuriku',
  kansai: 'Kansai',
  chugoku: 'Chugoku',
  shikoku: 'Shikoku',
  kyushu: 'Kyushu',
};

/** 気象庁の観測点の英語の名前（日本語版の WEEKLY_WEATHER_STATION と同じ 9 か所: 札幌・仙台・東京・名古屋・金沢・大阪・広島・高松・福岡） */
export const WEEKLY_WEATHER_STATION_EN: Record<WeeklyWeatherAreaKey, string> = {
  hokkaido: 'Sapporo',
  tohoku: 'Sendai',
  tokyo: 'Tokyo',
  chubu: 'Nagoya',
  hokuriku: 'Kanazawa',
  kansai: 'Osaka',
  chugoku: 'Hiroshima',
  shikoku: 'Takamatsu',
  kyushu: 'Fukuoka',
};

const JP_TO_KEY = new Map<string, WeeklyAreaKey>(
  (Object.keys(WEEKLY_AREA_LABEL) as WeeklyAreaKey[]).map((k) => [WEEKLY_AREA_LABEL[k], k]),
);

/** 英語の並べ方: 'A'・'A and B'・'A, B and C' */
export function joinEn(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** 日本語のエリアの名前 1 つを英語に（知らない名前はそのまま返す） */
export function areaNameEn(jp: string): string {
  const k = JP_TO_KEY.get(jp);
  return k ? WEEKLY_AREA_LABEL_EN[k] : jp;
}

/** 「・」でつないだ日本語のエリアの名前（'中国・九州'）や名前の並びを、英語の並べ方に（'Chugoku and Kyushu'） */
export function areasEn(jp: string | readonly string[]): string {
  const list = typeof jp === 'string' ? jp.split('・') : jp.flatMap((x) => x.split('・'));
  return joinEn(list.map(areaNameEn));
}

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** '2026-11-30' → '30 Nov' */
export function dayMonthEn(date: string): string {
  const [, m, d] = date.split('-').map(Number);
  return `${d} ${MONTHS_EN[m - 1]}`;
}

/** '2026-11-30' → '30 Nov 2026' */
export function ymdEn(date: string): string {
  const [y] = date.split('-').map(Number);
  return `${dayMonthEn(date)} ${y}`;
}

/** '2026-11' → 'Nov 2026'（JEPX のハブの英語版〔/en/market/jepx〕の月ごとの表でも使う・2026-12-12） */
export function ymEn(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return `${MONTHS_EN[m - 1]} ${y}`;
}

/** 週の言い方: '30 Nov – 6 Dec 2026'（年をまたぐ週は '29 Dec 2025 – 4 Jan 2026'） */
export function weekRangeEn(monday: string): string {
  const sunday = addDays(monday, 6);
  const [y1] = monday.split('-').map(Number);
  const [y2] = sunday.split('-').map(Number);
  return y1 === y2 ? `${dayMonthEn(monday)} – ${ymdEn(sunday)}` : `${ymdEn(monday)} – ${ymdEn(sunday)}`;
}

/** 推移の表の週の言い方（年を付けない）: '30 Nov – 6 Dec' */
export function shortRangeEn(monday: string, sunday: string): string {
  return `${dayMonthEn(monday)} – ${dayMonthEn(sunday)}`;
}

/** 前の週との差の言い方: '8.48 JPY lower than the previous week'。差が 0 なら 'unchanged from the previous week'。前の値が無ければ null */
export function diffPhraseEn(s: { spotPrev: number | null; spotDiff: number | null }): string | null {
  if (s.spotPrev === null || s.spotDiff === null) return null;
  return s.spotDiff === 0 ? 'unchanged from the previous week' : `${fmt2(Math.abs(s.spotDiff))} JPY ${s.spotDiff < 0 ? 'lower' : 'higher'} than the previous week`;
}

/** 号の題名の後ろ半分: 'System price 23.68 JPY/kWh, 8.48 JPY lower than the previous week' */
export function systemHeadlineEn(s: { spot: number; spotPrev: number | null; spotDiff: number | null }): string {
  const d = diffPhraseEn(s);
  return `System price ${fmt2(s.spot)} JPY/kWh${d ? `, ${d}` : ''}`;
}

/** 日数の言い方: '1 day'・'2 days' */
export function daysEn(n: number): string {
  return `${n} ${n === 1 ? 'day' : 'days'}`;
}

/**
 * 号のいちばん上に出す英語の定型の文（日本語版の weekSentences と同じ数を同じ順に使う。理由・見通しは作らない）。
 */
export function weekSentencesEn(w: WeekReport): string[] {
  const out: string[] = [];
  const s = w.system;
  let first = `The system price averaged ${fmt2(s.spot)} JPY/kWh for the week.`;
  if (s.spotPrev !== null && s.spotDiff !== null) {
    first +=
      s.spotDiff === 0
        ? ` That was unchanged from the previous week (${fmt2(s.spotPrev)} JPY).`
        : ` That was ${fmt2(Math.abs(s.spotDiff))} JPY ${s.spotDiff < 0 ? 'lower' : 'higher'} than the previous week (${fmt2(s.spotPrev)} JPY).`;
  }
  if (s.spotYearAgo !== null) first += ` The same week 52 weeks earlier averaged ${fmt2(s.spotYearAgo)} JPY.`;
  out.push(first);

  const verb = (n: number) => (n > 1 ? 'were' : 'was');
  out.push(
    `By area, ${areasEn(w.highestAreas)} ${verb(w.highestAreas.length)} the highest at ${fmt2(w.highest.spot)} JPY and ${areasEn(w.lowestAreas)} ${verb(w.lowestAreas.length)} the lowest at ${fmt2(w.lowest.spot)} JPY (a gap of ${fmt2(w.gap)} JPY).`,
  );

  // 日本語版と同じまとめ方: 値差の大きい順に 3 エリアまで。同じ値（2 桁）のエリアは 1 つにまとめ、3 番目と同じ値のエリアも落とさない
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
    const g = groups.map((x) => `${areasEn(x.labels)} (${fmt2(x.value)} JPY)`);
    let third = `The weekly average 4-hour spread (the average of the 8 most expensive half-hours minus the average of the 8 cheapest) was largest in ${g[0]}`;
    if (g.length > 1) third += `, followed by ${joinEn(g.slice(1))}`;
    third += '.';
    // 日本語版の「9 エリアのうち 8 エリアで前の週より小さく、1 エリアで大きくなった」に当たる。最初の数にだけ 'of the 9 areas' を付ける
    const parts: Array<[string, number]> = [];
    if (w.top8Down > 0) parts.push(['narrowed', w.top8Down]);
    if (w.top8Up > 0) parts.push(['widened', w.top8Up]);
    if (w.top8Same > 0) parts.push(['was unchanged', w.top8Same]);
    if (parts.length > 0) {
      third += ` Compared with the previous week, it ${joinEn(parts.map(([v, n], i) => `${v} in ${n}${i === 0 ? ' of the 9 areas' : ''}`))}.`;
    }
    out.push(third);
  }

  let fourth = '';
  if (w.top8Peak) fourth += `The largest daily spread was ${fmt2(w.top8Peak.value)} JPY in ${areasEn(w.top8Peak.areas)} on ${dayMonthEn(w.top8Peak.date)}.`;
  const low = w.rows
    .slice(1)
    .filter((r) => r.lowDays > 0)
    .sort((a, b) => b.lowDays - a.lowDays);
  if (low.length > 0) {
    fourth += `${fourth ? ' ' : ''}Days on which the average of the 8 cheapest half-hours was ${WEEKLY_LOW_THRESHOLD} JPY or less: ${low.map((r) => `${WEEKLY_AREA_LABEL_EN[r.area]} ${daysEn(r.lowDays)}`).join(', ')}.`;
  }
  if (fourth) out.push(fourth);
  return out;
}

/** 英語の文に入れない語（先の見通し・売り買いのすすめ・言い切り）。日本語版の WEEKLY_NOTE_FORBIDDEN に当たるもの */
export const WEEKLY_EN_FORBIDDEN = ['forecast', 'outlook', 'expect', 'predict', 'profit', 'recommend', 'should buy', 'should sell', 'guarantee', 'certainly'];

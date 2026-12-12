/**
 * src/lib/market-monthly-en.ts — 蓄電所マーケット月報の英語版（/en/market/monthly・英語版の 3 本目・2026-12-12）の言い方と定型の文
 *
 * EDAさん 2026-12-09「英語版を作る」（週次メモ → JEPX のハブ → 月報の順・訳さない）。
 * 数字は日本語版と同じ生成物（MonthReport）。monthSentencesEn は monthSentences（日本語）と同じ数を同じ順に使い、
 * 文の本数も同じ（scripts/verify-market-monthly.ts が毎ビルド確かめる）。理由・見通しは書かない。計算はしない。
 */
import { WEEKLY_LOW_THRESHOLD, fmt2 } from './market-weekly';
import { MONTHLY_BAND_EDGES, type MonthReport } from './market-monthly';
import { WEEKLY_AREA_LABEL_EN, areasEn, dayMonthEn, daysEn, joinEn, ymEn } from './market-weekly-en';

export const MONTHLY_TITLE_EN = 'Battery Storage Market Monthly';

/** 'Nov 2026 issue' */
export function issueLabelEn(ym: string): string {
  return `${ymEn(ym)} issue`;
}

/** 日平均の帯の名前（日本語版の bandLabels と同じ境・同じ順。'Below 10 JPY'・'10 to below 20 JPY'・'30 JPY or more'） */
export function bandLabelsEn(edges: readonly number[] = MONTHLY_BAND_EDGES): string[] {
  const out: string[] = [`Below ${edges[0]} JPY`];
  for (let i = 1; i < edges.length; i++) out.push(`${edges[i - 1]} to below ${edges[i]} JPY`);
  out.push(`${edges[edges.length - 1]} JPY or more`);
  return out;
}

/** 日付の並び（日本語版の mdList と同じ: 4 日までは全部・それより多いときは初めの 3 日と、ほかの日数） */
export function dayListEn(dates: readonly string[]): string {
  if (dates.length <= 4) return joinEn(dates.map(dayMonthEn));
  const rest = dates.length - 3;
  return `${dates.slice(0, 3).map(dayMonthEn).join(', ')} and ${rest} more ${rest === 1 ? 'day' : 'days'}`;
}

/** 前の月との差の言い方: '6.37 JPY higher than the previous month'。差が 0 なら 'unchanged from the previous month'。前の値が無ければ null */
export function monthDiffPhraseEn(s: { spotPrev: number | null; spotDiff: number | null }): string | null {
  if (s.spotPrev === null || s.spotDiff === null) return null;
  return s.spotDiff === 0 ? 'unchanged from the previous month' : `${fmt2(Math.abs(s.spotDiff))} JPY ${s.spotDiff < 0 ? 'lower' : 'higher'} than the previous month`;
}

/** 号の題名の後ろ半分: 'System price 28.88 JPY/kWh, 6.37 JPY higher than the previous month' */
export function monthHeadlineEn(s: { spot: number; spotPrev: number | null; spotDiff: number | null }): string {
  const d = monthDiffPhraseEn(s);
  return `System price ${fmt2(s.spot)} JPY/kWh${d ? `, ${d}` : ''}`;
}

/** 蓄電所の状態の英語（当サイトの一覧の言葉。分からないものは 'other'） */
export const SITE_STATUS_EN: Record<string, string> = {
  稼働中: 'in operation',
  建設中: 'under construction',
  接続検討中: 'grid connection under study',
  計画中: 'planned',
  廃止: 'decommissioned',
};

/** 運転開始の欄（原文のまま）を英語の日付に。日まで・月までの形だけ直し、ほかは null（呼ぶ側が原文を lang="ja" で出す） */
export function codEn(cod: string): string | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(cod)) return `${Number(cod.slice(8, 10))} ${ymEn(cod.slice(0, 7))}`;
  let m = /^(\d{4})年(\d{1,2})月(\d{1,2})日$/.exec(cod);
  if (m) return `${Number(m[3])} ${ymEn(`${m[1]}-${m[2].padStart(2, '0')}`)}`;
  m = /^(\d{4})年(\d{1,2})月$/.exec(cod);
  if (m) return ymEn(`${m[1]}-${m[2].padStart(2, '0')}`);
  return null;
}

/**
 * 号のいちばん上に出す英語の定型の文（日本語版の monthSentences と同じ本数・同じ数・同じ順。数字だけ。理由・見通しは作らない）。
 * 文の中の小数 2 桁の数は、どれも MonthReport の値（monthNumberSet）にある — 検査が毎ビルド確かめる。
 */
export function monthSentencesEn(r: MonthReport): string[] {
  const out: string[] = [];
  const s = r.system;
  let first = `The system price averaged ${fmt2(s.spot)} JPY/kWh for the month.`;
  if (s.spotPrev !== null && s.spotDiff !== null) {
    first +=
      s.spotDiff === 0
        ? ` That was the same as the previous month (${fmt2(s.spotPrev)} JPY).`
        : ` That was ${fmt2(Math.abs(s.spotDiff))} JPY ${s.spotDiff < 0 ? 'lower' : 'higher'} than the previous month (${fmt2(s.spotPrev)} JPY).`;
  }
  if (s.spotYearAgo !== null) first += ` The same month a year earlier averaged ${fmt2(s.spotYearAgo)} JPY.`;
  out.push(first);

  const verb = (n: number) => (n > 1 ? 'were' : 'was');
  out.push(
    `By area, ${areasEn(r.highestAreas)} ${verb(r.highestAreas.length)} the highest at ${fmt2(r.highest.spot)} JPY and ${areasEn(r.lowestAreas)} ${verb(r.lowestAreas.length)} the lowest at ${fmt2(r.lowest.spot)} JPY (a gap of ${fmt2(r.gap)} JPY).`,
  );

  // 値差の大きい順に 3 エリアまで（日本語版と同じ決め方: 同じ値〔2 桁〕のエリアは 1 つにまとめ、3 番目と同じ値のエリアも落とさない）
  const ranked = r.top8Rank.filter((x) => x.top8 !== null);
  const groups: Array<{ value: number; areas: string[] }> = [];
  let covered = 0;
  for (const x of ranked) {
    const last = groups[groups.length - 1];
    if (last && last.value === x.top8) last.areas.push(WEEKLY_AREA_LABEL_EN[x.area]);
    else if (covered >= 3) break;
    else groups.push({ value: x.top8 as number, areas: [WEEKLY_AREA_LABEL_EN[x.area]] });
    covered += 1;
  }
  if (ranked.length >= 3) {
    const g = groups.map((x) => `${joinEn(x.areas)} (${fmt2(x.value)} JPY)`);
    let third = `The monthly average 4-hour spread (the average of the 8 most expensive half-hours minus the average of the 8 cheapest) was largest in ${g[0]}`;
    if (g.length > 1) third += `, followed by ${joinEn(g.slice(1))}`;
    third += '.';
    // 日本語版の「9 エリアのうち 2 エリアで前の月より小さく、7 エリアで大きくなった」に当たる。最初の数にだけ 'of the 9 areas' を付ける
    const parts: Array<[string, number]> = [];
    if (r.top8Down > 0) parts.push(['narrowed', r.top8Down]);
    if (r.top8Up > 0) parts.push(['widened', r.top8Up]);
    if (r.top8Same > 0) parts.push(['was unchanged', r.top8Same]);
    if (parts.length > 0) {
      third += ` Compared with the previous month, it ${joinEn(parts.map(([v, n], i) => `${v} in ${n}${i === 0 ? ' of the 9 areas' : ''}`))}.`;
    }
    out.push(third);
  }

  const labels = bandLabelsEn();
  let fourth = `The system price daily average was highest on ${dayListEn(r.systemMax.dates)} (${fmt2(r.systemMax.value)} JPY) and lowest on ${dayListEn(r.systemMin.dates)} (${fmt2(r.systemMin.value)} JPY).`;
  const filled = r.bands.map((b, i) => ({ days: b.days, label: labels[i] })).filter((x) => x.days > 0);
  if (filled.length > 0) {
    fourth += ` By daily average, there were ${joinEn(filled.map((x) => `${daysEn(x.days)} at ${x.label.charAt(0).toLowerCase()}${x.label.slice(1)}`))}.`;
  }
  out.push(fourth);

  const low = r.rows
    .slice(1)
    .filter((x) => x.lowDays > 0)
    .sort((a, b) => b.lowDays - a.lowDays);
  if (low.length > 0) {
    out.push(`Days on which the average of the 8 cheapest half-hours was ${WEEKLY_LOW_THRESHOLD} JPY or less: ${joinEn(low.map((x) => `${WEEKLY_AREA_LABEL_EN[x.area]} ${daysEn(x.lowDays)}`))}.`);
  }
  return out;
}

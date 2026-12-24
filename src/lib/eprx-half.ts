/**
 * src/lib/eprx-half.ts — 年度の途中（上期）の EPRX の値（2026年度上期の値の便・2026-12-24）
 *
 * EPRX は通年の資料（6 月）のほかに、上期の資料「2026年度上期の取引実績について」を出している。
 * 上期の値は通年の確定値ではないので、年次の系列（balancing-fallback.ts の BALANCING_FY_DATE）には混ぜず、この lib から出す。
 *  - 値は src/data/eprx-2026h1.json（PDF の表の転記・scripts/experimental/eprx/extract_half_year.py）。
 *    蓄電池と全部の電源の 72 セルは、EIC カタログの月次と一致することを verify:eprx-monthly の軸7 が毎ビルド見る。
 *  - 全部の電源の平均・不足率の「上期」は EPRX が表に載せた値。電源ごとの上期の平均は資料に無いので、月の値の単純平均を計算する
 *    （年次の「蓄電池の年平均」と同じ作り方。落札の無い月は数えない）。
 *  - 通年の資料が出たら、BALANCING_FY_DATE に年度を足して、この lib の値は使うのをやめる。
 * ★サーバ側だけで使う（ページから props で渡す）。scripts から tsx で読まれるので相対 import。
 */
import half from '../data/eprx-2026h1.json';
import type { BalancingProductKey } from './balancing-fallback';

export type HalfSource = 'battery' | 'vpp' | 'thermal' | 'hydro_pumped';
type Months = Record<string, number | null>;
type HalfJson = {
  fiscal_year: string;
  months: string[];
  document: { title: string; published: string; revised: string | null };
  products: Record<
    BalancingProductKey,
    {
      product_ja: string;
      shortage: { pdf_page: number; months: Months; half: number };
      all: { pdf_page: number; months: Months; half: number };
      by_source: { pdf_page: number; months: Record<HalfSource, Months> };
      over_50yen?: { pdf_page: number; volume_pct: number; cost_pct: number };
    }
  >;
  volume: {
    pdf_page: number;
    products: Partial<Record<BalancingProductKey, Record<HalfSource, number | null> & { total: number }>>;
  };
};
const H = half as unknown as HalfJson;

const YEAR = Number(H.fiscal_year.replace(/^FY/, ''));
/** 年度のキー（FY2026） */
export const HALF_FY = H.fiscal_year;
/** 上期の月（4月〜9月） */
export const HALF_MONTHS: readonly string[] = H.months;
/** 2026年度上期 */
export const HALF_SHORT_LABEL = `${YEAR}年度上期`;
/** 2026年度上期（4〜9月） */
export const HALF_LABEL = `${HALF_SHORT_LABEL}（${H.months[0].replace('月', '')}〜${H.months[H.months.length - 1]}）`;
/** いちばん新しい月（2026年9月）と、その YYYY-MM */
export const HALF_LAST_MONTH = H.months[H.months.length - 1];
export const HALF_LAST_MONTH_LABEL = `${YEAR}年${HALF_LAST_MONTH}`;
export const HALF_LAST_YM = `${YEAR}-${String(Number(HALF_LAST_MONTH.replace('月', ''))).padStart(2, '0')}`;
/** 2026年12月10日公表・12月23日修正 */
export const HALF_PUBLISHED = `${H.document.published}公表${
  H.document.revised ? `・${H.document.revised.replace(new RegExp(`^${H.document.published.slice(0, 5)}`), '')}修正` : ''
}`;
/** 「2026年度上期の取引実績について」（2026年12月10日公表・12月23日修正） */
export const HALF_DOC = `「${H.document.title}」（${HALF_PUBLISHED}）`;

const round2 = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;
const numbersOf = (m: Months) => HALF_MONTHS.map((k) => m[k]).filter((v): v is number => typeof v === 'number');

/** 月ごとの値（全部の電源） */
export const halfAllMonths = (p: BalancingProductKey): Months => H.products[p].all.months;
/** 上期の平均（全部の電源・EPRX の値） */
export const halfAllMean = (p: BalancingProductKey): number => H.products[p].all.half;
/** 月ごとの値（電源ごと） */
export const halfSourceMonths = (s: HalfSource, p: BalancingProductKey): Months => H.products[p].by_source.months[s];
/** 上期の平均（電源ごと・月の値の単純平均・落札の無い月は数えない・小数 2 桁）。1 度も落札が無ければ null */
export function halfSourceMean(s: HalfSource, p: BalancingProductKey): number | null {
  const vs = numbersOf(halfSourceMonths(s, p));
  return vs.length === 0 ? null : round2(vs.reduce((a, b) => a + b, 0) / vs.length);
}
/** 上期の中の幅（最小・最大・落札のあった月の数） */
export function halfSourceRange(s: HalfSource, p: BalancingProductKey): { min: number; max: number; awardedMonths: number } | null {
  const vs = numbersOf(halfSourceMonths(s, p));
  return vs.length === 0 ? null : { min: Math.min(...vs), max: Math.max(...vs), awardedMonths: vs.length };
}
/** 不足率の月ごとの値・上期の値（％・EPRX の値） */
export const halfShortageMonths = (p: BalancingProductKey): Months => H.products[p].shortage.months;
export const halfShortage = (p: BalancingProductKey): number => H.products[p].shortage.half;
/** 三次調整力②: 50円を超えた落札の量と費用の割合（％） */
export const HALF_TERTIARY2_OVER_50 = H.products['tertiary-2'].over_50yen ?? null;
/** 落札された量のうち、その電源が占める割合（％・小数 1 桁・上期の合計）。複合は各商品に振り分けて集計されているので無い */
export function halfVolumeShare(s: HalfSource, p: BalancingProductKey): number | null {
  const v = H.volume.products[p];
  if (!v || v[s] === null || v[s] === undefined) return null;
  return Math.round(((v[s] as number) / v.total) * 1000) / 10;
}
/** その電源が落札した量のうち、その商品が占める割合（％・整数・上期の合計） */
export function halfProductMix(s: HalfSource, p: BalancingProductKey): number | null {
  const rows = Object.values(H.volume.products);
  const total = rows.reduce((sum, v) => sum + (v?.[s] ?? 0), 0);
  const own = H.volume.products[p]?.[s];
  return total > 0 && typeof own === 'number' ? Math.round((own / total) * 100) : null;
}
/** 出典の行に書くページ（p.11・p.19…） */
const pagesOf = (ns: number[]) => [...new Set(ns)].sort((a, b) => a - b).map((n) => `p.${n}`).join('・');
const each = (f: (p: BalancingProductKey) => number) => (Object.keys(H.products) as BalancingProductKey[]).map(f);
export const HALF_PAGES = {
  all: pagesOf(each((p) => H.products[p].all.pdf_page)),
  source: pagesOf(each((p) => H.products[p].by_source.pdf_page)),
  shortage: pagesOf(each((p) => H.products[p].shortage.pdf_page)),
  volume: `p.${H.volume.pdf_page}`,
  over50: H.products['tertiary-2'].over_50yen ? `p.${H.products['tertiary-2'].over_50yen.pdf_page}` : '',
} as const;

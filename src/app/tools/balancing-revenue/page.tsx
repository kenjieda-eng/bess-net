/**
 * /tools/balancing-revenue — 需給調整 収益シナリオ（蓄電池）Phase 1
 *
 * 設計:
 *  - microCMS リクエストなし → 落とし穴 #95 #98 と無関係
 *  - 単価は catalog JSON から直読み（precompute 済み, 自動更新対応）
 *  - 外部 API アクセスなし（L-EIC-018 / CLAUDE.md 鉄則 #2 #4）
 *  - revalidate = 86400（catalog 更新に追従）
 *  - 出典: EPRX（電力需給調整力取引所）+ 加工した旨を明記
 *
 * v2 (2026-05-24): FY2024 既定 + FY2025 トグル（リン回答反映）
 * v5 (2026-08-24): FY2025 を通年確報へ差し替え／水力・揚水の合算系列 6本と二次②VPP を追加
 *  - FY2024 = date "2024-04-01"（通年・確定）を既定表示
 *  - FY2025 = date "2025-04-01"（通年・確定。2026-08-24 に上期暫定から差し替え）をトグル補助
 *
 * v3 (2026-05-25): 電源種別比較（蓄電池 vs VPP vs 揚水）二極構造追加
 *  - catalog170: battery 6 + vpp 4 + pumped 6 = 16 系列
 *  - BalancingSourceComparison コンポーネント追加（収益計算機の下）
 *  - VPP 約定月数注記・L-EIC-018 注記を含む
 *
 * v4 (2026-05-26): 電源種別比較 5種完結（+火力6+水力5）
 *  - catalog 2026-05-26（balancing 系 39）
 *  - thermal 6 + hydro 5 (三次②なし) 追加 → BalancingSourceComparison に注入
 *
 * v6 (2026-12-24・2026年度上期の値の便): EPRX の上期の資料（2026年12月10日公表・12月23日修正）の値を足した
 *  - 既定の期間を 2024年度 → 2026年9月（いちばん新しい月・上限が 10 円になった最初の月）に。上期の平均も選べる
 *  - 三次②の落札率の既定を 2% → 0.4%（落札された量のうち蓄電池が占める割合）に
 *  - 「二極構造」「上限価格付近に集中」「高速応動の希少価値」の説明を外し、値の幅と新しい月の値で書いた
 */

import { Fragment } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import CorrectionHistory from '@/components/CorrectionHistory';
import {
  BalancingRevenueEstimator,
  type EstimatorFacts,
  type EstimatorPeriod,
  type MonthlyRange,
  type ProductKey,
} from '@/components/BalancingRevenueEstimator';
import {
  BalancingSourceComparison,
  type CompFacts,
  type CompPeriod,
  type CompProduct,
  type CompSource,
  type PricesBySource,
} from '@/components/BalancingSourceComparison';
import { siteConfig } from '@/lib/site-config';
import {
  BALANCING_BATTERY_FALLBACK,
  BALANCING_FY_DATE,
  BALANCING_FY_META,
  BALANCING_FY_PUBLISHED,
  type BalancingFyKey,
} from '@/lib/balancing-fallback';
// 2026年度上期の値（EPRX の上期の資料の転記・年次の系列には混ぜない）
import {
  HALF_DOC,
  HALF_LABEL,
  HALF_LAST_MONTH,
  HALF_LAST_MONTH_LABEL,
  HALF_LAST_YM,
  HALF_PAGES,
  HALF_PUBLISHED,
  HALF_SHORT_LABEL,
  HALF_TERTIARY2_OVER_50,
  halfSourceMean,
  halfSourceMonths,
  halfSourceRange,
  halfVolumeShare,
  type HalfSource,
} from '@/lib/eprx-half';

// Lc-1(2026-09-20): ライセンス表記の逐語表示と、カタログに残る 404 license_url の正規化
import { eprxNoticeLinesForDisplay, normalizeLicenseUrl, EPRX_TOP } from '@/lib/eic-license';
// Lc-2 ■4: 年度内の幅（月次 min〜max）。EPRX 月次置換便（2026-10-07）からカタログの月次系列（balancing-price-monthly-*-battery）を使う
import { getVerifiedMonthlyStats, monthlySourceLinesOf, EPRX_MONTHLY_SOURCE } from '@/lib/eprx-monthly';
// EPRX 月次置換便 §3: ΔkW 上限価格の履歴はカタログ（balancing-price-cap-*）から。カタログ未収載の改定だけ balancing-cap.ts の定数
import { capNote, capRevisionCitationText, capSourceLines, CAP_SOURCE_NAME } from '@/lib/balancing-cap';
import { BATTERY_CAPEX } from '@/lib/nrel-atb-reference';

/**
 * 幅の出所を出典欄に書くための文字列（Lc-2 ■4(d) → EPRX 月次置換便）。
 * 資料名とページ番号をカタログ月次の notes「出典: …p.NN」から組み立てるので、年度を足しても書き換え漏れが起きない。
 */
const MONTHLY_SOURCE = monthlySourceLinesOf(Object.keys(BALANCING_FY_DATE)).join('／');
/** 上限価格の出所（カタログ balancing-price-cap-* の notes から）と、注記の数値（カタログ＋未収載の改定） */
const CAP_SOURCE = capSourceLines().join('／');
// サーバで 1 回だけ求めて 2 つのクライアントコンポーネントに props で渡す（カタログ JSON をバンドルに入れない・WARN はビルドのログに）
const CAP_NOTE = capNote();

// ─── catalog JSON 直読み（server only） ────────────────────────────────────────
// battery (6 系列)
import primaryBatteryData    from '@/data/eic/balancing-price-primary-battery.json';
import secondary1BatteryData from '@/data/eic/balancing-price-secondary-1-battery.json';
import secondary2BatteryData from '@/data/eic/balancing-price-secondary-2-battery.json';
import tertiary1BatteryData  from '@/data/eic/balancing-price-tertiary-1-battery.json';
import tertiary2BatteryData  from '@/data/eic/balancing-price-tertiary-2-battery.json';
import compositeBatteryData  from '@/data/eic/balancing-price-composite-battery.json';
// vpp (5 系列：二次①は系列なし。二次②は 2026-08-24 に新設)
import primaryVppData    from '@/data/eic/balancing-price-primary-vpp.json';
import tertiary1VppData  from '@/data/eic/balancing-price-tertiary-1-vpp.json';
import secondary2VppData from '@/data/eic/balancing-price-secondary-2-vpp.json'; // 2026-08-24 新設（FY2025 は3月のみ落札）
import tertiary2VppData  from '@/data/eic/balancing-price-tertiary-2-vpp.json';
import compositeVppData  from '@/data/eic/balancing-price-composite-vpp.json';
// pumped (6 系列)
import primaryPumpedData    from '@/data/eic/balancing-price-primary-pumped.json';
import secondary1PumpedData from '@/data/eic/balancing-price-secondary-1-pumped.json';
import secondary2PumpedData from '@/data/eic/balancing-price-secondary-2-pumped.json';
import tertiary1PumpedData  from '@/data/eic/balancing-price-tertiary-1-pumped.json';
import tertiary2PumpedData  from '@/data/eic/balancing-price-tertiary-2-pumped.json';
import compositePumpedData  from '@/data/eic/balancing-price-composite-pumped.json';
// hydro-pumped (6 系列・FY2025 のみ。2026-08-24 に EPRX が水力と揚水を合算公表に変更)
import primaryHydroPumpedData    from '@/data/eic/balancing-price-primary-hydro-pumped.json';
import secondary1HydroPumpedData from '@/data/eic/balancing-price-secondary-1-hydro-pumped.json';
import secondary2HydroPumpedData from '@/data/eic/balancing-price-secondary-2-hydro-pumped.json';
import tertiary1HydroPumpedData  from '@/data/eic/balancing-price-tertiary-1-hydro-pumped.json';
import tertiary2HydroPumpedData  from '@/data/eic/balancing-price-tertiary-2-hydro-pumped.json';
import compositeHydroPumpedData  from '@/data/eic/balancing-price-composite-hydro-pumped.json';
// thermal (6 系列)
import primaryThermalData    from '@/data/eic/balancing-price-primary-thermal.json';
import secondary1ThermalData from '@/data/eic/balancing-price-secondary-1-thermal.json';
import secondary2ThermalData from '@/data/eic/balancing-price-secondary-2-thermal.json';
import tertiary1ThermalData  from '@/data/eic/balancing-price-tertiary-1-thermal.json';
import tertiary2ThermalData  from '@/data/eic/balancing-price-tertiary-2-thermal.json';
import compositeThermalData  from '@/data/eic/balancing-price-composite-thermal.json';
// hydro (5 系列：三次②は系列なし)
import primaryHydroData    from '@/data/eic/balancing-price-primary-hydro.json';
import secondary1HydroData from '@/data/eic/balancing-price-secondary-1-hydro.json';
import secondary2HydroData from '@/data/eic/balancing-price-secondary-2-hydro.json';
import tertiary1HydroData  from '@/data/eic/balancing-price-tertiary-1-hydro.json';
import compositeHydroData  from '@/data/eic/balancing-price-composite-hydro.json';

export const revalidate = 86400; // 24h

export const metadata: Metadata = {
  title: '需給調整 収益シナリオ（蓄電池）',
  description:
    `需給調整市場で蓄電池が落札した値段（EPRX の実績・${HALF_LAST_MONTH_LABEL}まで）に、出力・コマ数・落札率を掛けて、1年の収入をおおまかに計算します。蓄電池・VPP・火力・水力・揚水の値段の比較つき。登録不要・無料。`,
  alternates: { canonical: '/tools/balancing-revenue' },
  openGraph: {
    title: '需給調整 収益シナリオ（蓄電池）| 蓄電所ネット',
    description:
      `蓄電池が需給調整市場で得られる収入を、EPRX の実績（${HALF_LAST_MONTH_LABEL}まで）でおおまかに計算。電源ごとの値段の比較つき。`,
    type: 'website',
    images: ['/og-image.png'],
  },
};

// ─── Lc-1 ■4: ライセンス表記は逐語で出す（要約しない・2026-09-20） ─────────────
// 表示中の EPRX 系列 46 本は license_notice が全て同一・空は 0 本（実測）。代表として 1 本から読む。
// ★license_notice の 2 行目「EPRX 利用規約 §4 に従い、非商用・出典明示で利用可。…商用利用は事前契約…」は、
//   資料名（実名は EPRX「サイトのご利用にあたって」）・節の呼び方（「§」は一次に 0 件）・「非商用」の語（同じく 0 件）の
//   3 点が一次と食い違う（2026-09-27 実機で機械計数）。一次の「４．著作権等について」は
//   「商用目的（個人利用・組織内利用を除きます。）…でない場合に限り自由に利用できますが、その際は、出典を記載してください」で、
//   「非商用」と要約すると carve-out（個人利用・組織内利用）が消える。
// ★Ck2c: 上流は 2026-09-29 nightly（eic-data-pipeline #59）で 2 行目を一次の実名に修正済み（9/30 確認）→ ガード付きで全行表示。
//   判定は eprxNoticeLinesForDisplay（eic-license.ts・/tracker/imbalance と共通）。上流が旧文に戻れば自動で 1 行目だけに戻る。
// ★代表系列を変えたら scripts/verify-eprx-monthly.ts の DISPLAYED_LICENSE_SERIES も変える（月次・上限の利用条件がこの 3 行と同一かを検査している）
const EPRX_META = primaryBatteryData.meta as unknown as { license_notice?: string; license_url?: string };
const EPRX_NOTICE_LINES = eprxNoticeLinesForDisplay(EPRX_META.license_notice);
const EPRX_LICENSE_URL = normalizeLicenseUrl(EPRX_META.license_url) ?? 'https://www.eprx.or.jp/terms/';

// ─── catalog helpers ──────────────────────────────────────────────────────────

type CatalogData = {
  points: { date: string; value: number }[];
};

/** 指定 date の値を返す（見つからなければ null） */
function valueAtDate(data: CatalogData, isoDate: string): number | null {
  const pt = data.points?.find((p) => p.date === isoDate);
  return pt?.value ?? null;
}

/** 年度のキー → catalog の date は SSOT（balancing-fallback.ts）を参照 */
const FY_KEYS = Object.keys(BALANCING_FY_DATE) as BalancingFyKey[];
/** 画面の並び（新しい順） */
const FY_KEYS_DESC = [...FY_KEYS].reverse();
const PRODUCT_KEYS: ProductKey[] = ['primary', 'secondary-1', 'secondary-2', 'tertiary-1', 'tertiary-2', 'composite'];
const COMP_PRODUCT: Record<ProductKey, CompProduct> = {
  primary: '一次',
  'secondary-1': '二次①',
  'secondary-2': '二次②',
  'tertiary-1': '三次①',
  'tertiary-2': '三次②',
  composite: '複合',
};
/** 上期の資料の電源の区分 → 比較の表の列 */
const HALF_SOURCES: { half: HalfSource; comp: CompSource }[] = [
  { half: 'battery', comp: 'battery' },
  { half: 'vpp', comp: 'vpp' },
  { half: 'thermal', comp: 'thermal' },
  { half: 'hydro_pumped', comp: 'hydroPumped' },
];

export default function BalancingRevenuePage() {
  // ─── 蓄電池の年平均（カタログ。読めなければ fallback＝src/lib/balancing-fallback.ts） ───
  // ★EPRX の約定実績の年平均であって ΔkW 上限価格ではない。実績値を上限値に書き換えないこと。
  const batteryAnnual: Record<ProductKey, CatalogData> = {
    primary: primaryBatteryData as CatalogData,
    'secondary-1': secondary1BatteryData as CatalogData,
    'secondary-2': secondary2BatteryData as CatalogData,
    'tertiary-1': tertiary1BatteryData as CatalogData,
    'tertiary-2': tertiary2BatteryData as CatalogData,
    composite: compositeBatteryData as CatalogData,
  };
  const annualPrices = (fy: BalancingFyKey): Record<ProductKey, number> =>
    Object.fromEntries(
      PRODUCT_KEYS.map((p) => [p, valueAtDate(batteryAnnual[p], BALANCING_FY_DATE[fy]) ?? BALANCING_BATTERY_FALLBACK[fy][p]]),
    ) as Record<ProductKey, number>;
  const pricesByFy = Object.fromEntries(FY_KEYS.map((fy) => [fy, annualPrices(fy)])) as Record<BalancingFyKey, Record<ProductKey, number>>;

  // ─── 年度の中の幅（月ごとの平均の最小〜最大） ───
  // 年平均だけを出すと「その値段がずっと続く」と読まれる。三次②は 2024年度に 9.81〜234.89（24 倍）動いた。
  // ★getVerifiedMonthlyStats は「月次平均（丸め）＝表示中の年平均」が成り立つときだけ値を返す（ずれたら幅を出さない）。
  const rangesOf = (fy: BalancingFyKey): Partial<Record<ProductKey, MonthlyRange>> => {
    const out: Partial<Record<ProductKey, MonthlyRange>> = {};
    for (const p of PRODUCT_KEYS) {
      const st = getVerifiedMonthlyStats(fy, p, pricesByFy[fy][p]);
      if (st) out[p] = { min: st.min, max: st.max, awardedMonths: st.awardedMonths };
    }
    return out;
  };

  // ─── 2026年度上期（年度の途中の値・src/lib/eprx-half.ts） ───
  const lastMonth = (s: HalfSource, p: ProductKey): number | null => halfSourceMonths(s, p)[HALF_LAST_MONTH];
  const halfRanges: Partial<Record<ProductKey, MonthlyRange>> = {};
  for (const p of PRODUCT_KEYS) {
    const range = halfSourceRange('battery', p);
    if (range) halfRanges[p] = range;
  }
  const capChangedInLastMonth = `${CAP_NOTE.from.y}-${String(CAP_NOTE.from.m).padStart(2, '0')}` === HALF_LAST_YM;

  const periods: EstimatorPeriod[] = [
    {
      key: HALF_LAST_YM,
      label: HALF_LAST_MONTH_LABEL,
      badge: 'いちばん新しい月',
      note: `${capChangedInLastMonth ? `上限の価格が ${CAP_NOTE.after} 円に下がった最初の月。` : ''}1か月だけの平均です（EPRX ${HALF_PUBLISHED}）`,
      prices: Object.fromEntries(PRODUCT_KEYS.map((p) => [p, lastMonth('battery', p) ?? 0])) as Record<ProductKey, number>,
      ranges: {},
    },
    {
      key: 'FY2026H1',
      label: HALF_LABEL,
      note: `月ごとの平均を、当サイトが平均しました（EPRX ${HALF_PUBLISHED}）`,
      prices: Object.fromEntries(PRODUCT_KEYS.map((p) => [p, halfSourceMean('battery', p) ?? 0])) as Record<ProductKey, number>,
      ranges: halfRanges,
    },
    ...FY_KEYS_DESC.map((fy) => ({
      key: fy,
      label: BALANCING_FY_META[fy].label,
      note: BALANCING_FY_META[fy].note,
      prices: pricesByFy[fy],
      ranges: rangesOf(fy),
    })),
  ];
  const baseFy = FY_KEYS_DESC[0];
  const facts: EstimatorFacts = {
    latestLabel: HALF_LAST_MONTH_LABEL,
    baseLabel: BALANCING_FY_META[baseFy].shortLabel,
    drops: ([['primary', '一次調整力'], ['tertiary-1', '三次調整力①']] as const).flatMap(([p, label]) => {
      const latest = lastMonth('battery', p);
      return latest !== null && latest < pricesByFy[baseFy][p] ? [{ label, latest, base: pricesByFy[baseFy][p] }] : [];
    }),
    tertiary2: {
      periodLabel: HALF_SHORT_LABEL,
      batterySharePct: halfVolumeShare('battery', 'tertiary-2'),
      over50VolumePct: HALF_TERTIARY2_OVER_50?.volume_pct ?? null,
      over50CostPct: HALF_TERTIARY2_OVER_50?.cost_pct ?? null,
    },
  };

  // ─── 電源の種類ごとの比較 ────────────────────────────────────
  type SourceSeries = { product: CompProduct; data: CatalogData }[];
  const batterySeries: SourceSeries = PRODUCT_KEYS.map((p) => ({ product: COMP_PRODUCT[p], data: batteryAnnual[p] }));
  const vppSeries: SourceSeries = [
    // 二次①は系列なし（VPP は約定ゼロ）
    { product: '一次',  data: primaryVppData   as CatalogData },
    { product: '三次①', data: tertiary1VppData as CatalogData },
    { product: '三次②', data: tertiary2VppData as CatalogData },
    { product: '二次②', data: secondary2VppData as CatalogData },
    { product: '複合',  data: compositeVppData as CatalogData },
  ];
  const pumpedSeries: SourceSeries = [
    { product: '一次',  data: primaryPumpedData    as CatalogData },
    { product: '二次①', data: secondary1PumpedData as CatalogData },
    { product: '二次②', data: secondary2PumpedData as CatalogData },
    { product: '三次①', data: tertiary1PumpedData  as CatalogData },
    { product: '三次②', data: tertiary2PumpedData  as CatalogData },
    { product: '複合',  data: compositePumpedData  as CatalogData },
  ];
  const thermalSeries: SourceSeries = [
    { product: '一次',  data: primaryThermalData    as CatalogData },
    { product: '二次①', data: secondary1ThermalData as CatalogData },
    { product: '二次②', data: secondary2ThermalData as CatalogData },
    { product: '三次①', data: tertiary1ThermalData  as CatalogData },
    { product: '三次②', data: tertiary2ThermalData  as CatalogData },
    { product: '複合',  data: compositeThermalData  as CatalogData },
  ];
  const hydroSeries: SourceSeries = [
    // 三次②は系列なし（水力は三次②約定ゼロ）
    { product: '一次',  data: primaryHydroData    as CatalogData },
    { product: '二次①', data: secondary1HydroData as CatalogData },
    { product: '二次②', data: secondary2HydroData as CatalogData },
    { product: '三次①', data: tertiary1HydroData  as CatalogData },
    { product: '複合',  data: compositeHydroData  as CatalogData },
  ];
  // 2026-08-24: 2025年度から水力・揚水は合算系列（hydro / pumped は 2024年度で終端）
  const hydroPumpedSeries: SourceSeries = [
    { product: '一次',  data: primaryHydroPumpedData    as CatalogData },
    { product: '二次①', data: secondary1HydroPumpedData as CatalogData },
    { product: '二次②', data: secondary2HydroPumpedData as CatalogData },
    { product: '三次①', data: tertiary1HydroPumpedData  as CatalogData },
    { product: '三次②', data: tertiary2HydroPumpedData  as CatalogData },
    { product: '複合',  data: compositeHydroPumpedData  as CatalogData },
  ];
  const sourceSeries: Record<CompSource, SourceSeries> = {
    battery: batterySeries,
    vpp:     vppSeries,
    pumped:  pumpedSeries,
    thermal: thermalSeries,
    hydro:   hydroSeries,
    hydroPumped: hydroPumpedSeries,
  };
  const pricesBySource = Object.fromEntries(
    (Object.keys(sourceSeries) as CompSource[]).map((src) => [src, { FY2026H1: {}, FY2025: {}, FY2024: {} }]),
  ) as PricesBySource;
  for (const src of Object.keys(sourceSeries) as CompSource[]) {
    for (const { product, data: d } of sourceSeries[src]) {
      for (const fy of FY_KEYS) {
        const v = valueAtDate(d, BALANCING_FY_DATE[fy]);
        if (v !== null) pricesBySource[src][fy][product] = v;
      }
    }
  }
  for (const { half, comp } of HALF_SOURCES) {
    for (const p of PRODUCT_KEYS) pricesBySource[comp].FY2026H1[COMP_PRODUCT[p]] = halfSourceMean(half, p);
  }
  const compPeriods: CompPeriod[] = [
    { key: 'FY2026H1', label: HALF_LABEL, badge: 'いちばん新しい', note: `月ごとの平均を、当サイトが平均しました（EPRX ${HALF_PUBLISHED}）` },
    ...FY_KEYS_DESC.map((fy) => ({ key: fy, label: BALANCING_FY_META[fy].label, note: BALANCING_FY_META[fy].note })),
  ];
  /** 三次②を除く商品の、年度の平均の値の並び */
  const annualValues = (srcs: CompSource[]): number[] =>
    srcs.flatMap((src) =>
      FY_KEYS.flatMap((fy) => Object.entries(pricesBySource[src][fy]).filter(([prod]) => prod !== '三次②').map(([, v]) => v)),
    ).filter((v): v is number => typeof v === 'number');
  const batteryPast = annualValues(['battery']);
  const othersPast = annualValues(['thermal', 'hydro', 'pumped', 'hydroPumped']);
  const otherShares = PRODUCT_KEYS.filter((p) => p !== 'primary')
    .map((p) => halfVolumeShare('battery', p))
    .filter((v): v is number => v !== null);
  const compFacts: CompFacts = {
    past: {
      batteryMin: Math.min(...batteryPast),
      batteryMax: Math.max(...batteryPast),
      othersMin: Math.min(...othersPast),
      othersMax: Math.max(...othersPast),
    },
    latest: {
      label: HALF_LAST_MONTH_LABEL,
      rows: PRODUCT_KEYS.filter((p) => p !== 'tertiary-2').flatMap((p) => {
        const battery = lastMonth('battery', p);
        const thermal = lastMonth('thermal', p);
        return battery !== null && thermal !== null ? [{ product: COMP_PRODUCT[p], battery, thermal }] : [];
      }),
    },
    share: {
      periodLabel: HALF_LABEL,
      primary: halfVolumeShare('battery', 'primary'),
      othersMax: otherShares.length > 0 ? Math.max(...otherShares) : null,
    },
  };

  // JSON-LD
  const softwareJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: '需給調整 収益シナリオ（蓄電池）',
    description:
      '需給調整市場で蓄電池が落札した値段（EPRX 実績）に、出力・コマ数・落札率を掛けて、1年の収入をおおまかに計算するツール。',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web Browser',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'JPY' },
    url: 'https://bess-net.jp/tools/balancing-revenue',
    inLanguage: 'ja-JP',
    isAccessibleForFree: true,
    provider: {
      '@type': 'Organization',
      name: siteConfig.organization.name,
      url: siteConfig.organization.url,
    },
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'トップ',          item: 'https://bess-net.jp/' },
      { '@type': 'ListItem', position: 2, name: 'ツール',          item: 'https://bess-net.jp/tools' },
      { '@type': 'ListItem', position: 3, name: '需給調整 収益シナリオ', item: 'https://bess-net.jp/tools/balancing-revenue' },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <SiteHeader />
      <main className="section">
        <div className="section-inner" style={{ maxWidth: 1320 }}>
          {/* パンくず */}
          <p className="article-breadcrumb">
            <Link href="/">トップ</Link> /{' '}
            <Link href="/tools">ツール</Link> /{' '}
            需給調整 収益シナリオ（蓄電池）
          </p>

          <div className="section-label">EPRX 実約定価格・6商品 · 無料・登録不要</div>
          <h1 className="section-title">需給調整 収益シナリオ（蓄電池）</h1>
          <p className="section-desc text-base lg:text-lg" style={{ marginBottom: 8, lineHeight: 1.7 }}>
            需給調整市場の 6 つの商品（一次・二次①②・三次①②・複合）について、<strong>蓄電池が落札した値段（EPRX の実績）</strong>に、
            出力・コマ数・落札率を掛けて、<strong>1年の収入をおおまかに計算</strong>します。
          </p>
          <p style={{ fontSize: 15, color: '#6b7280', marginBottom: 24, lineHeight: 1.7 }}>
            はじめに選んであるのは、いちばん新しい{HALF_LAST_MONTH_LABEL}の平均です。{HALF_SHORT_LABEL}・2025年度・2024年度の平均にも切り替えられます。
            仕組みと条件は、<Link href="/explainer/balancing-market" style={{ color: 'var(--color-accent)' }}>需給調整市場の解説</Link>と
            <Link href="/explainer/balancing-price-cap-10yen-explainer" style={{ color: 'var(--color-accent)' }}>上限価格の解説</Link>にまとめています。
          </p>

          {/* ─── メインツール ─── */}
          <div
            style={{
              background: '#fff',
              border: '1px solid var(--color-border, #e5e7eb)',
              borderRadius: 8,
              padding: '24px 20px',
              marginBottom: 24,
            }}
          >
            <BalancingRevenueEstimator periods={periods} facts={facts} capNote={CAP_NOTE} />
          </div>
          {/* T1 実装便: 入札ベンチマークへの相互リンク（1 行） */}
          <p style={{ fontSize: 15, lineHeight: 1.7, margin: '-8px 0 24px' }}>
            {'自社の月ごとの落札単価と約定率を、EPRX が公表した月ごとの平均と比べるには、'}
            <Link href="/tools/balancing-benchmark" style={{ color: 'var(--color-accent)' }}>需給調整 入札ベンチマーク（蓄電池）</Link>
            {'を使えます（単価・約定率・容量はサイトに残りません）。'}
          </p>

          {/* ─── 電源の種類ごとの比較 ─── */}
          <section style={{ marginBottom: 24 }}>
            <h2
              style={{
                fontSize: 20,
                fontWeight: 700,
                color: 'var(--color-navy)',
                marginBottom: 6,
              }}
            >
              蓄電池と、ほかの電源の値段をくらべる
            </h2>
            <p
              style={{
                fontSize: 15,
                color: '#6b7280',
                marginBottom: 16,
                lineHeight: 1.6,
              }}
            >
              需給調整市場では、蓄電池のほかに、火力・水力・揚水と、小さな設備を束ねた VPP も落札しています。落札できたときの値段の平均を、電源の種類ごとに並べました。
            </p>
            <div
              style={{
                background: '#fff',
                border: '1px solid var(--color-border, #e5e7eb)',
                borderRadius: 8,
                padding: '24px 20px',
              }}
            >
              <BalancingSourceComparison pricesBySource={pricesBySource} periods={compPeriods} facts={compFacts} capNote={CAP_NOTE} />
            </div>
          </section>

          {/* ─── 蓄電池コストが収益に与える影響（感度解説）Phase C-1 ─── */}
          <section style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--color-navy)', marginBottom: 8 }}>
              設備の費用が変わると、利回りはどう変わるか
            </h2>
            <div style={{
              background: '#fff',
              border: '1px solid var(--color-border, #e5e7eb)',
              borderRadius: 8,
              padding: '20px 20px',
            }}>
              <p style={{ fontSize: 15, lineHeight: 1.8, margin: '0 0 12px' }}>
                設備の費用が下がるほど、同じ収入でも IRR（投資の利回り）は上がります。
                {/* Ck-1 A9: 「約 ¥83,000/kWh（…USD/JPY 158.34）」を焼き込んでいた。為替・版はカタログから（nrel-atb-reference.ts）。
                    シナリオ名も IRR シミュレーターの実際の名前（楽観/標準/悲観）に合わせた（旧「楽観/実データ/保守」は CAPEX ボタンの名前と混同）。 */}
                {BATTERY_CAPEX && (
                  <>
                    系統用蓄電池のCAPEXは
                    <a href="https://atb.nlr.gov/" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-accent)' }}>NREL ATB {BATTERY_CAPEX.atbYear} 年版</a>で
                    約 ¥{BATTERY_CAPEX.mid.toLocaleString('ja-JP')}/kWh（米国前提・4時間構成・USD/JPY {BATTERY_CAPEX.fxJpyPerUsd}＝{BATTERY_CAPEX.fxMonthLabel}の月中平均・日本銀行）。
                  </>
                )}
                費用が 20% 上下すると IRR がどう変わるかは{' '}
                <Link href="/tools/irr-simulator" style={{ color: 'var(--color-accent)' }}>IRR シミュレーター</Link>の
                3 つのシナリオ（楽観・標準・悲観）で試算できます。
              </p>
              <p style={{ fontSize: 15, lineHeight: 1.8, margin: 0 }}>
                設備の費用と、いくつかの市場の収入を合わせて考える方法は、解説{' '}
                <Link href="/explainer/lcoe-and-bess-economics" style={{ color: 'var(--color-accent)' }}>「LCOEと蓄電池の経済性」</Link>
                にまとめています。
              </p>
            </div>
          </section>

          {/* ─── 出典・免責 ─── */}
          <section
            style={{
              padding: '14px 16px',
              background: 'var(--color-bg, #f9fafb)',
              border: '1px solid var(--color-border, #e5e7eb)',
              borderRadius: 8,
              fontSize: 13,
              color: '#6b7280',
              lineHeight: 1.8,
            }}
          >
            <strong style={{ color: '#374151', fontSize: 15 }}>出典・免責</strong>
            <br />
            {/* ★Lc-2 ■3: EPRX「サイトのご利用にあたって」３．リンクについて「本サイトへのリンクは原則としてトップページ…」に従い、
                （Ck-2 ■5: 資料名を一次の実名へ。「利用規約」「§」は一次に無い）
                リンク先はトップ・出所（資料名）は地の文で明示する。JEPX と同じ扱い（src/lib/eic-license.ts の方針表）。 */}
            ・単価データ出典:{' '}
            <a
              href={EPRX_TOP}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--color-accent)' }}
            >
              一般社団法人 電力需給調整力取引所（EPRX）
            </a>
            「取引実績の取りまとめ結果」より転記・編集。
            <br />
            {/* ★Lc-2 ■2: 「同項が何を定めているか」（条文の説明・正しい）と
                「当サイトが非商用か」（自己判定・未確定）を分けて書く。当サイトを非商用と名乗らない。
                ★Ck-2 ■5（裁定 R21）: 資料名を一次の実名へ。EPRX に「利用規約」という資料は無く、
                実名は「サイトのご利用にあたって」、節は「４．著作権等について」（2026-09-27 実機確認）。
                ★照会中の一文を外す便（2026-12-19）: EPRX には照会しない（2026-12-14 EDAさんの判断）ので、
                「当サイトの利用が該当するかは EPRX に照会中です」を外した（同項の説明は残す・非商用とも名乗らない）。 */}
            ・EPRX「サイトのご利用にあたって」の「４．著作権等について」に従い、出典と、編集・加工等を行った旨を記載しています。
            同項は商用目的での利用に EPRX との事前契約を求めています。
            <br />
            ・{EPRX_NOTICE_LINES.length > 1 ? '出典表記・利用条件（EIC カタログ license_notice の逐語）' : '出典表記（EIC カタログ license_notice 1 行目の逐語）'}:「
            {EPRX_NOTICE_LINES.map((line, i) => (
              <Fragment key={i}>
                {i > 0 && <br />}
                {line}
              </Fragment>
            ))}
            」 ／ 利用条件:{' '}
            <a
              href={EPRX_LICENSE_URL}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--color-accent)' }}
            >
              EPRX「サイトのご利用にあたって」
            </a>
            <br />
            {/* ★Lc-2 ■4(d) → EPRX 月次置換便（2026-10-07）: 幅の出所はカタログの月次系列。
                読者にも依頼者にも、どの資料の何ページから来た数値かが分かる形にする（ページはカタログ notes の「出典: …p.NN」から）。 */}
            ・表の「月ごと …〜…」は、その期間の中の幅です。年度の幅の出所は{' '}
            <a href={EPRX_TOP} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-accent)' }}>
              EPRX
            </a>
            「取引実績の取りまとめ結果」{MONTHLY_SOURCE ? `（${MONTHLY_SOURCE}）` : ''}の電源種別別 月次平均落札単価です
            {EPRX_MONTHLY_SOURCE.sourceName ? `（EIC カタログの月次系列・カタログの出典表記: ${EPRX_MONTHLY_SOURCE.sourceName}）` : '（EIC カタログの月次系列）'}。
            落札の無かった月は幅に含めません。年度の平均は、月ごとの平均を単純に平均した値と一致することを確かめています（一致しない場合は幅を表示しません）。
            <br />
            {/* 2026年度上期の値の便（2026-12-24）: 上期の資料の名前とページは src/lib/eprx-half.ts（転記の JSON）から */}
            ・{HALF_LAST_MONTH_LABEL}と{HALF_LABEL}の値の出所は、同じく{HALF_DOC}の、電源ごとの月の平均（{HALF_PAGES.source}）・
            電源ごとの約定量の割合（{HALF_PAGES.volume}）・三次調整力②の値段の分布（{HALF_PAGES.over50}）です。上期の平均は、月ごとの平均を当サイトが単純に平均しました。
            通年の資料が公表されると、値が変わることがあります。
            <br />
            {/* EPRX 月次置換便 §3: 上限価格の履歴の出所（カタログ）と、カタログ未収載の改定の一次 */}
            ・ΔkW 上限価格の値は、EPRX「取引実績の取りまとめ結果」{CAP_SOURCE ? `（${CAP_SOURCE}）` : ''}の「落札単価の分布」ページの上限価格表
            {CAP_SOURCE_NAME ? `（EIC カタログの上限価格系列・カタログの出典表記: ${CAP_SOURCE_NAME}）` : '（EIC カタログの上限価格系列）'}
            {/* revisionCitation（src/lib/balancing-cap.ts）: カタログに改定日の点が無いか、点はあっても出所の記載が無いときは EPRX の公表資料を併記 */}
            {capRevisionCitationText(CAP_NOTE)}
            によります。
            <br />
            ・2024年度・2025年度は1年分の値です（2024年度は EPRX {BALANCING_FY_PUBLISHED.FY2024}公表、2025年度は EPRX {BALANCING_FY_PUBLISHED.FY2025}公表）。
            2025年度から、EPRX の資料で水力と揚水が合算になったため、「水力・揚水（合算）」の1列で表示しています。
            <br />
            ・データ加工・提供:{' '}
            <a
              href="https://data.eic-jp.org"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--color-accent)' }}
            >
              data.eic-jp.org
            </a>{' '}
            （{siteConfig.organization.name}）。
            <br />
            ・このツールは収入を約束するものではありません。投資の判断では、一次資料と専門家の確認をお願いします。
            <br />
            ・感度解説内の蓄電池CAPEX参考値は{' '}
            {/* 版はカタログから（上の参考行と同じ BATTERY_CAPEX.atbYear・#121）。焼き込んだ「2024」が ATB 2025 の着地で取り残されかけた（2026-10-02） */}
            <a href="https://atb.nlr.gov/" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-accent)' }}>NREL Annual Technology Baseline (ATB){BATTERY_CAPEX ? ` ${BATTERY_CAPEX.atbYear}` : ''}</a>
            （米国前提・CC BY 4.0）、為替換算は{' '}
            <a href="https://data.eic-jp.org/" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-accent)' }}>EIC Data</a>
            の fx-usdjpy-monthly-avg による。low/high は当サイトの感度レンジ仮定（mid±20%）であり、NREL の予測値ではありません。
            詳細は解説{' '}
            <Link href="/explainer/lcoe-and-bess-economics" style={{ color: 'var(--color-accent)' }}>「LCOEと蓄電池の経済性」</Link>
            を参照。
          </section>

          {/* 訂正履歴便（2026-10-16）: 記事末の「訂正履歴」。記録が無いときは何も出さない */}
          <CorrectionHistory path="/tools/balancing-revenue" />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

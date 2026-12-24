/**
 * /tracker/imbalance — 需給調整市場 約定価格トラッカー（商品別・年次）
 *
 * 設計:
 *   - Server Component、外部 API リクエスト 0（CLAUDE.md 鉄則 #2）
 *   - catalog JSON 直読み（build 時 precompute 済み）
 *   - revalidate = 86400（catalog 更新に追従）
 *   - 業界唯一性 #15 達成 (2026-05-28)
 *
 * 注意:
 *   - 本トラッカーは「調整力 約定価格」（EPRX 公表値）。
 *     「インバランス料金」（実需給差分）とは別データ。
 *   - L-EIC-018: 蓄電池・VPP の単価は「約定時の単価水準（volume 非加重）」。
 *     総収益 ≠ 単価 × 全量（高値は小ボリュームに乗る）。
 *
 * データ構成 (18 系列):
 *   ① balancing-price-{6商品}           全体 落札単価（年次）
 *   ② balancing-price-{6商品}-battery   蓄電池 落札単価（FY2024〜）
 *   ③ balancing-shortage-{6商品}        不足率（FY2024〜）
 *   ③の月次 src/data/eprx-monthly-shortage.json  不足率の月次（EPRX 年報の表の手転記・カタログは年次のみ。
 *            年間＝カタログの年次を verify:eprx-shortage で毎ビルド照合・指標の読み方便 2026-12-19）
 *   ※ 三次② 全体は FY2021〜の 5 年トレンド表示
 *   ④ 2026年度上期 src/lib/eprx-half.ts  上期の資料の転記（全体・蓄電池の月ごと、不足率、電源ごとの約定量の割合・2026-12-24）。
 *      年度の途中の値なので、年次の系列（カタログ）には混ぜず、列と行を分けて出す
 */

import { Fragment } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import CorrectionHistory from '@/components/CorrectionHistory';
import { siteConfig } from '@/lib/site-config';

export const revalidate = 86400;

// Lc-1(2026-09-20): ライセンス表記の逐語表示と、カタログに残る 404 license_url の正規化
// Lc-2(2026-09-20): EPRX「サイトのご利用にあたって」３．リンクについて に従いリンク先はトップへ（EPRX_TOP）
//   ※ Ck-2(2026-09-27): 資料名を一次の実名へ是正（「EPRX 利用規約」「§」は一次に存在しない）
import { eprxNoticeLinesForDisplay, normalizeLicenseUrl, EPRX_TOP } from '@/lib/eic-license';

// ─── catalog JSON 直読み（18 系列） ────────────────────────────────────────────
// ① 全体 落札単価 (6)
import priceOverallPrimary    from '@/data/eic/balancing-price-primary.json';
import priceOverallSec1       from '@/data/eic/balancing-price-secondary-1.json';
import priceOverallSec2       from '@/data/eic/balancing-price-secondary-2.json';
import priceOverallTer1       from '@/data/eic/balancing-price-tertiary-1.json';
import priceOverallTer2       from '@/data/eic/balancing-price-tertiary-2.json';
import priceOverallComposite  from '@/data/eic/balancing-price-composite.json';
// ② 蓄電池 落札単価 (6)
import priceBatteryPrimary    from '@/data/eic/balancing-price-primary-battery.json';
import priceBatterySec1       from '@/data/eic/balancing-price-secondary-1-battery.json';
import priceBatterySec2       from '@/data/eic/balancing-price-secondary-2-battery.json';
import priceBatteryTer1       from '@/data/eic/balancing-price-tertiary-1-battery.json';
import priceBatteryTer2       from '@/data/eic/balancing-price-tertiary-2-battery.json';
import priceBatteryComposite  from '@/data/eic/balancing-price-composite-battery.json';
// ③ 不足率 (6)
import shortagePrimary        from '@/data/eic/balancing-shortage-primary.json';
import shortageSec1           from '@/data/eic/balancing-shortage-secondary-1.json';
import shortageSec2           from '@/data/eic/balancing-shortage-secondary-2.json';
import shortageTer1           from '@/data/eic/balancing-shortage-tertiary-1.json';
import shortageTer2           from '@/data/eic/balancing-shortage-tertiary-2.json';
import shortageComposite      from '@/data/eic/balancing-shortage-composite.json';
// ③ の月次（EPRX 年報の各商品の不足率の表の転記。生成 scripts/experimental/eprx/extract_monthly_shortage.py）
import shortageMonthly        from '@/data/eprx-monthly-shortage.json';
import { getMonthlyStats } from '@/lib/eprx-monthly';
// 2026年度上期の値（2026年度上期の値の便・2026-12-24）
import {
  HALF_DOC,
  HALF_LABEL,
  HALF_LAST_MONTH,
  HALF_LAST_MONTH_LABEL,
  HALF_MONTHS,
  HALF_PAGES,
  HALF_SHORT_LABEL,
  halfAllMean,
  halfAllMonths,
  halfProductMix,
  halfShortage,
  halfShortageMonths,
  halfSourceMean,
  halfSourceMonths,
  halfVolumeShare,
} from '@/lib/eprx-half';

// ─── Lc-2 ■4(b): 三次② の値の焼き込みを解消 ──────────────────────────────────
// 109.43 が metadata.description・openGraph.description・本文注記の 3 箇所に文字列で入っていた（#121 型の多重管理）。
// 同じ意味の値を 3 箇所で別々に持つと、カタログが改訂されたときに片方だけ古くなる（FY2025 は実際に
// 旧・上期暫定 33.52 → 19.31 へ改訂された前例がある）。カタログ参照に寄せる。
// ★getPoint は関数宣言なので巻き上げられ、この位置から呼べる（定義は下方 102 行付近）。
const TER2_FY2024 = getPoint(priceBatteryTer2 as unknown as CatalogJson, '2024-04');
const TER2_FY2025 = getPoint(priceBatteryTer2 as unknown as CatalogJson, '2025-04');
const ter2Text = (v: number | null) => (v === null ? '—' : v.toFixed(2));
/** 三次② 2024年度の、月ごとの平均の幅（カタログの月次から・焼き込まない） */
const TER2_FY2024_RANGE = getMonthlyStats('FY2024', 'tertiary-2');

export const metadata: Metadata = {
  // #88: 手書き「| 蓄電所ネット」を除去（template が自動付与・本番二重を実測し修正 2026-07-15）
  title: `需給調整市場 約定価格トラッカー（商品別・月別・${HALF_LAST_MONTH_LABEL}まで）`,
  description:
    `需給調整市場の落札の値段と不足率を、商品ごと・年度ごと・月ごとに一覧。${HALF_LAST_MONTH_LABEL}までの蓄電池の平均（一次調整力 ${ter2Text(halfSourceMonths('battery', 'primary')[HALF_LAST_MONTH])} 円・三次調整力① ${ter2Text(halfSourceMonths('battery', 'tertiary-1')[HALF_LAST_MONTH])} 円/ΔkW・30分）と、電源ごとの落札の割合も。EPRX の公表値を転記・加工。`,
  alternates: { canonical: '/tracker/imbalance' },
  openGraph: {
    title: '需給調整市場 約定価格トラッカー | 蓄電所ネット',
    description: `需給調整市場の落札の値段と不足率を、商品ごと・年度ごと・月ごとに一覧（${HALF_LAST_MONTH_LABEL}まで）。`,
    type: 'website',
    images: ['/og-image.png'],
  },
};

// ─── Lc-1 ■4: ライセンス表記は逐語で出す（要約しない・2026-09-20） ─────────────
// 表示中の EPRX 系列 18 本は license_notice が全て同一・空は 0 本（実測）。代表として 1 本から読む。
// ★2 行目「EPRX 利用規約 §4 に従い、非商用・出典明示で利用可。…」は、資料名（実名は EPRX「サイトのご利用にあたって」）・
//   節の呼び方（「§」は一次に 0 件）・「非商用」の語（同じく 0 件）の 3 点が一次と食い違う（2026-09-27 実機で機械計数・Ck-2 ■5）。
//   一次の「４．著作権等について」は「商用目的（個人利用・組織内利用を除きます。）…でない場合に限り自由に利用できます」で、
//   「非商用」と要約すると carve-out が消える。
// ★Ck2c: 上流は 2026-09-29 nightly（eic-data-pipeline #59）で 2 行目を一次の実名に修正済み（9/30 確認）→ ガード付きで全行表示。
//   判定は eprxNoticeLinesForDisplay（eic-license.ts・/tools/balancing-revenue と共通）。上流が旧文に戻れば自動で 1 行目だけに戻る。
const EPRX_META = priceOverallPrimary.meta as unknown as { license_notice?: string; license_url?: string };
const EPRX_NOTICE_LINES = eprxNoticeLinesForDisplay(EPRX_META.license_notice);
const EPRX_LICENSE_URL = normalizeLicenseUrl(EPRX_META.license_url) ?? 'https://www.eprx.or.jp/terms/';

// ─── 型定義 ────────────────────────────────────────────────────────────────────
type DataPoint = { date: string; value: number | null };
type CatalogJson = { id: string; meta: Record<string, unknown>; points: DataPoint[] };

type Product = 'primary' | 'secondary-1' | 'secondary-2' | 'tertiary-1' | 'tertiary-2' | 'composite';
const PRODUCTS: Product[] = ['primary', 'secondary-1', 'secondary-2', 'tertiary-1', 'tertiary-2', 'composite'];
const PRODUCT_LABELS: Record<Product, string> = {
  'primary':     '一次調整力',
  'secondary-1': '二次調整力①',
  'secondary-2': '二次調整力②',
  'tertiary-1':  '三次調整力①',
  'tertiary-2':  '三次調整力②',
  'composite':   '複合',
};
const PRODUCT_SHORT: Record<Product, string> = {
  'primary':     '一次',
  'secondary-1': '二次①',
  'secondary-2': '二次②',
  'tertiary-1':  '三次①',
  'tertiary-2':  '三次②',
  'composite':   '複合',
};

function getPoint(json: CatalogJson, datePrefix: string): number | null {
  const pt = json.points.find((p) => p.date.startsWith(datePrefix));
  return pt?.value ?? null;
}

export default function BalancingTrackerPage() {
  // ── データ準備 ──────────────────────────────────────────────────────────────

  // 全体 落札単価
  const overallSeries: Record<Product, CatalogJson> = {
    'primary':     priceOverallPrimary    as unknown as CatalogJson,
    'secondary-1': priceOverallSec1       as unknown as CatalogJson,
    'secondary-2': priceOverallSec2       as unknown as CatalogJson,
    'tertiary-1':  priceOverallTer1       as unknown as CatalogJson,
    'tertiary-2':  priceOverallTer2       as unknown as CatalogJson,
    'composite':   priceOverallComposite  as unknown as CatalogJson,
  };

  // 蓄電池 落札単価
  const batterySeries: Record<Product, CatalogJson> = {
    'primary':     priceBatteryPrimary    as unknown as CatalogJson,
    'secondary-1': priceBatterySec1       as unknown as CatalogJson,
    'secondary-2': priceBatterySec2       as unknown as CatalogJson,
    'tertiary-1':  priceBatteryTer1       as unknown as CatalogJson,
    'tertiary-2':  priceBatteryTer2       as unknown as CatalogJson,
    'composite':   priceBatteryComposite  as unknown as CatalogJson,
  };

  // 不足率
  const shortageSeries: Record<Product, CatalogJson> = {
    'primary':     shortagePrimary   as unknown as CatalogJson,
    'secondary-1': shortageSec1      as unknown as CatalogJson,
    'secondary-2': shortageSec2      as unknown as CatalogJson,
    'tertiary-1':  shortageTer1      as unknown as CatalogJson,
    'tertiary-2':  shortageTer2      as unknown as CatalogJson,
    'composite':   shortageComposite as unknown as CatalogJson,
  };

  const updatedAt = (priceOverallTer2 as unknown as CatalogJson).meta?.updated_at as string | undefined;

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'トップ', item: 'https://bess-net.jp/' },
      { '@type': 'ListItem', position: 2, name: '業界トラッカー', item: 'https://bess-net.jp/tracker' },
      { '@type': 'ListItem', position: 3, name: '需給調整 約定価格', item: 'https://bess-net.jp/tracker/imbalance' },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <SiteHeader />
      <main className="section">
        <div className="section-inner" style={{ maxWidth: 1080 }}>
          <p className="article-breadcrumb">
            <Link href="/">トップ</Link> /{' '}
            <Link href="/tracker">業界トラッカー</Link> /{' '}
            需給調整 約定価格
          </p>
          <div className="section-label">EPRX の公表値 · 商品ごと・月ごと</div>
          <h1 className="section-title">需給調整市場 約定価格トラッカー</h1>
          <p className="section-desc" style={{ marginBottom: 8, lineHeight: 1.7 }}>
            電力需給調整力取引所（EPRX）が公表する、需給調整市場の<strong>落札の値段</strong>と<strong>不足率</strong>を、商品ごと・年度ごと・月ごとに並べています。
            いちばん新しい値は{HALF_LAST_MONTH_LABEL}です。
          </p>
          {updatedAt && (
            <p style={{ fontSize: 15, color: 'var(--color-muted)', marginBottom: 16 }}>
              {/* ★Lc-2: 資料名を実在の名称に是正。EPRX の公表ページは「取引実績の取りまとめ結果」
                  （https://www.eprx.or.jp/information/summary.php の <title>/<h1> で 2026-09-20 実測）。
                  「調整力の取引結果まとめ」は当サイトの言い換えで、EPRX 側に存在しない名称だった。 */}
              年度の値のデータ更新: {updatedAt.slice(0, 10)} ／ 出典: 一般社団法人 電力需給調整力取引所（EPRX）「取引実績の取りまとめ結果」を加工（{HALF_SHORT_LABEL}は{HALF_DOC}）
            </p>
          )}
          <p style={{ fontSize: 13, color: 'var(--color-muted)', marginBottom: 16, lineHeight: 1.7 }}>
            {EPRX_NOTICE_LINES.length > 1 ? '出典表記・利用条件（EIC カタログ license_notice の逐語）' : '出典表記（EIC カタログ license_notice 1 行目の逐語）'}:「
            {EPRX_NOTICE_LINES.map((line, i) => (
              <Fragment key={i}>
                {i > 0 && <br />}
                {line}
              </Fragment>
            ))}
            」 ／ 利用条件:{' '}
            <a href={EPRX_LICENSE_URL} target="_blank" rel="noopener noreferrer">
              EPRX「サイトのご利用にあたって」
            </a>
            <br />
            {/* ★Lc-2 ■2: 「同項が何を定めているか」（条文の説明）と「当サイトが非商用か」（自己判定・未確定）を分ける。
                当サイトを非商用と名乗らない。照会の結果が出たら書き直す。
                ★照会中の一文を外す便（2026-12-19）: EPRX には照会しない（2026-12-14 EDAさんの判断）ので、
                「当サイトの利用が該当するかは EPRX に照会中です」を外し、同項の説明だけを残した（非商用とも名乗らないまま）。
                ★Ck-2 ■5（裁定 R21）: 資料名を一次の実名「サイトのご利用にあたって」・節「４．著作権等について」へ。 */}
            EPRX「サイトのご利用にあたって」の「４．著作権等について」に従い、出典と、編集・加工等を行った旨を記載しています。
            同項は商用目的での利用に EPRX との事前契約を求めています。
          </p>

          {/* ─ L-EIC-018 重要注記 ─ */}
          <section style={{ padding: 14, marginBottom: 24, background: 'rgba(0,102,204,0.06)', border: '1px solid var(--color-accent)', borderRadius: 6 }}>
            <p style={{ fontSize: 15, lineHeight: 1.7, margin: 0 }}>
              <strong>読み方の注意:</strong>{' '}
              蓄電池の値段は、<strong>落札できたときの平均</strong>です。市場全体の量を、この値段で売れるわけではありません（高い値段は、ごく少ない量の落札で付いています）。
              また、計画とのずれに対して払う「インバランス料金」とは別のデータです。
            </p>
          </section>

          {/* ─ 2026年度上期の動き ─ */}
          <SectionHalf />

          {/* ─ Section 1: 全体 落札単価 ─ */}
          <Section1Overall overallSeries={overallSeries} />

          {/* ─ Section 2: 蓄電池 落札単価 ─ */}
          <Section2Battery batterySeries={batterySeries} />

          {/* ─ Section 3: 不足率 ─ */}
          <Section3Shortage shortageSeries={shortageSeries} />

          {/* ─ Section 4: 三次② 全体 5年トレンド ─ */}
          <Section4Ter2Trend ter2Overall={overallSeries['tertiary-2']} />

          {/* ─ 関連リンク ─ */}
          <section style={{ marginTop: 32, padding: 16, background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 6 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginTop: 0, marginBottom: 8 }}>関連</h2>
            <ul style={{ fontSize: 15, lineHeight: 1.9, paddingLeft: 20, margin: 0 }}>
              <li>
                制度の仕組み（EIC Data 教材）:{' '}
                <a href="https://data.eic-jp.org/insight/imbalance-charge-structure?utm_source=bess-net&utm_medium=referral&utm_campaign=edu_cluster" target="_blank" rel="noopener noreferrer">
                  インバランス料金の仕組み ↗
                </a>
              </li>
              <li><Link href="/tools/balancing-revenue">需給調整 収益シナリオ（1年の収入の見込み・電源ごとの値段の比較）</Link></li>
              <li><Link href="/explainer/balancing-price-cap-10yen-explainer">需給調整市場の上限価格の解説</Link></li>
              <li><Link href="/buyer/balancing-market">需給調整市場 収益解説（Buyer 向け）</Link></li>
              <li><Link href="/explainer/balancing-market-indicators">需給調整市場の数字の読み方（募集量・応札量・不足率・落札単価）</Link></li>
              <li><Link href="/dashboard/market">マーケットデータ ダッシュボード</Link></li>
              <li><Link href="/tracker">業界トラッカー（補助金 / 系統 / AG / PF）</Link></li>
              <li>
                <a href={siteConfig.organization.url} target="_blank" rel="noopener noreferrer">
                  一般社団法人エネルギー情報センター
                </a>
                ／ 出典:{' '}
                {/* ★Lc-2 ■3: EPRX「サイトのご利用にあたって」３．リンクについて によりリンクはトップ。資料名は地の文で残す。 */}
                <a href={EPRX_TOP} target="_blank" rel="noopener noreferrer" style={{ marginLeft: 4 }}>
                  EPRX
                </a>
                「取引実績の取りまとめ結果」
              </li>
            </ul>
          </section>

          {/* 訂正履歴便（2026-10-16）: 記事末の「訂正履歴」。記録が無いときは何も出さない */}
          <CorrectionHistory path="/tracker/imbalance" />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

// ─── ヘルパー: 水平バー ────────────────────────────────────────────────────────
function HBar({ value, max, color, label, digits = 2 }: { value: number | null; max: number; color: string; label?: string; digits?: number }) {
  if (value === null) return <span style={{ fontSize: 15, color: '#aaa' }}>—</span>;
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ flex: 1, background: '#eee', borderRadius: 3, height: 16, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, background: color, height: '100%', borderRadius: 3, transition: 'width 0.3s' }} />
      </div>
      <span style={{ fontSize: 15, minWidth: 56, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
        {value.toFixed(digits)}{label}
      </span>
    </div>
  );
}

// ─── 2026年度上期の動き（年度の途中の値・src/lib/eprx-half.ts） ──────────────────
const f2 = (v: number | null | undefined) => (typeof v === 'number' ? v.toFixed(2) : '—');
const thBase = { padding: '8px 10px', borderBottom: '2px solid var(--color-border)', textAlign: 'right' as const, whiteSpace: 'nowrap' as const };
const tdBase = { padding: '8px 10px', textAlign: 'right' as const, whiteSpace: 'nowrap' as const, fontVariantNumeric: 'tabular-nums' as const };

function SectionHalf() {
  const b = (p: Product, m: string) => halfSourceMonths('battery', p)[m];
  const all = (p: Product, m: string) => halfAllMonths(p)[m];
  // 蓄電池の平均が、全部の電源の平均より低くなった商品（いちばん新しい月）
  const lower = PRODUCTS.filter((p) => {
    const x = b(p, HALF_LAST_MONTH);
    const y = all(p, HALF_LAST_MONTH);
    return typeof x === 'number' && typeof y === 'number' && x < y;
  });
  const shares = PRODUCTS.map((p) => ({ p, v: halfVolumeShare('battery', p) })).filter((x): x is { p: Product; v: number } => x.v !== null);
  const primaryMix = halfProductMix('battery', 'primary');
  return (
    <section id="half" style={{ marginBottom: 40, scrollMarginTop: 80 }}>
      <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>{HALF_LABEL}の動き：蓄電池の値段が大きく下がった</h2>
      <p style={{ fontSize: 15, lineHeight: 1.8, marginBottom: 12 }}>
        蓄電池が落札した値段の平均は、二次①・二次②・三次①で7月から、一次と複合で9月に、大きく下がりました。EPRX は、7月からの動きは入札のしかたの変化など、
        9月の動きは上限の価格の引き下げの影響と説明しています。
        {lower.length > 0 && `${HALF_LAST_MONTH_LABEL}は、${lower.map((p) => PRODUCT_SHORT[p]).join('・')}で、蓄電池の平均が全部の電源の平均より低くなりました。`}
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', minWidth: 640, borderCollapse: 'collapse', fontSize: 15 }}>
          <caption style={{ textAlign: 'left', fontSize: 14, color: 'var(--color-muted)', paddingBottom: 6 }}>
            月ごとの落札単価の平均（円/ΔkW・30分）
          </caption>
          <thead>
            <tr style={{ background: 'var(--color-bg)' }}>
              <th scope="col" style={{ ...thBase, textAlign: 'left' }}>商品</th>
              <th scope="col" style={{ ...thBase, textAlign: 'left' }}>電源</th>
              {HALF_MONTHS.map((m) => <th key={m} scope="col" style={thBase}>{m}</th>)}
            </tr>
          </thead>
          <tbody>
            {PRODUCTS.map((p) => (
              <Fragment key={p}>
                <tr>
                  <th scope="rowgroup" rowSpan={2} style={{ ...tdBase, textAlign: 'left', fontWeight: 600, borderBottom: '1px solid var(--color-border)' }}>{PRODUCT_SHORT[p]}</th>
                  <th scope="row" style={{ ...tdBase, textAlign: 'left', fontWeight: 600 }}>蓄電池</th>
                  {HALF_MONTHS.map((m) => <td key={m} style={{ ...tdBase, fontWeight: 600 }}>{f2(b(p, m))}</td>)}
                </tr>
                <tr style={{ borderBottom: '1px solid var(--color-border)', color: 'var(--color-muted)' }}>
                  <th scope="row" style={{ ...tdBase, textAlign: 'left', fontWeight: 400 }}>全部の電源</th>
                  {HALF_MONTHS.map((m) => <td key={m} style={tdBase}>{f2(all(p, m))}</td>)}
                </tr>
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      {shares.length > 0 && (
        <p style={{ fontSize: 15, lineHeight: 1.8, marginTop: 12, marginBottom: 0 }}>
          <strong>だれが落札したか:</strong> {HALF_LABEL}に落札された量のうち、蓄電池の割合は{' '}
          {shares.map(({ p, v }) => `${PRODUCT_SHORT[p]} ${v} %`).join('、')} です。
          {primaryMix !== null && `蓄電池が落札した量の ${primaryMix} %は、一次調整力でした。`}
        </p>
      )}
      <p style={{ fontSize: 13, color: 'var(--color-muted)', lineHeight: 1.8, marginTop: 8, marginBottom: 0 }}>
        出典: EPRX{HALF_DOC}の表とグラフ（全部の電源 {HALF_PAGES.all}、蓄電池 {HALF_PAGES.source}、量の割合 {HALF_PAGES.volume}）を転記・加工。
        量の割合は、複合商品で落札した分をそれぞれの商品に振り分けた集計です。通年の資料が公表されると、値が変わることがあります。
      </p>
    </section>
  );
}

// ─── Section 1: 全体 落札単価 ─────────────────────────────────────────────────
function Section1Overall({ overallSeries }: { overallSeries: Record<Product, CatalogJson> }) {
  // 新しい順（狭い画面では右の列が隠れるため）
  const cols = PRODUCTS.map((p) => [halfAllMean(p), getPoint(overallSeries[p], '2025'), getPoint(overallSeries[p], '2024')]);
  const maxVal = Math.max(...cols.flat().filter((v): v is number => v !== null), 1);
  const th = { padding: '8px 12px', textAlign: 'left' as const, borderBottom: '2px solid var(--color-border)' };

  return (
    <section style={{ marginBottom: 40 }}>
      <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>① 全部の電源の落札単価（商品ごと・年度ごと）</h2>
      <p style={{ fontSize: 15, color: 'var(--color-muted)', marginBottom: 16 }}>
        {/* ★Lc-3: Lc-2 の取りこぼし。EPRX の実在名は「取引実績の取りまとめ結果」（同社ページの <title>/<h1> で実測）。 */}
        単位: 円/ΔkW・30分 ／ 出典: EPRX「取引実績の取りまとめ結果」の PDF を転記・加工
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
          <thead>
            <tr style={{ background: 'var(--color-bg)' }}>
              <th style={{ ...th, width: 90, whiteSpace: 'nowrap' }}>商品</th>
              <th style={{ ...th, minWidth: 180 }}>{HALF_LABEL}</th>
              <th style={{ ...th, minWidth: 180 }}>2025年度</th>
              <th style={{ ...th, minWidth: 180 }}>2024年度</th>
            </tr>
          </thead>
          <tbody>
            {PRODUCTS.map((p, i) => (
              <tr key={p} style={{ borderBottom: '1px solid var(--color-border)' }}>
                <td style={{ padding: '10px 12px', fontWeight: 600, whiteSpace: 'nowrap' }}>{PRODUCT_SHORT[p]}</td>
                {cols[i].map((v, j) => (
                  <td key={j} style={{ padding: '10px 12px' }}>
                    <HBar value={v} max={maxVal} color={['#2f6fb0', '#6aa6e0', '#9cc4ea'][j]} label=" 円" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ─── Section 2: 蓄電池 落札単価 ───────────────────────────────────────────────
function Section2Battery({ batterySeries }: { batterySeries: Record<Product, CatalogJson> }) {
  const heads = [HALF_LAST_MONTH_LABEL, HALF_LABEL, '2025年度', '2024年度'];
  const cols = Object.fromEntries(
    PRODUCTS.map((p) => [
      p,
      [halfSourceMonths('battery', p)[HALF_LAST_MONTH], halfSourceMean('battery', p), getPoint(batterySeries[p], '2025'), getPoint(batterySeries[p], '2024')],
    ]),
  ) as Record<Product, (number | null)[]>;
  // 三次②だけ値段が 1 桁高いので、棒の基準を分ける（同じ基準だと、ほかの商品の動きが見えない）
  const maxOf = (ps: Product[]) => Math.max(...ps.flatMap((p) => cols[p]).filter((v): v is number => v !== null), 1);
  const maxT2 = maxOf(['tertiary-2']);
  const maxMain = maxOf(PRODUCTS.filter((p) => p !== 'tertiary-2'));
  const th = { padding: '8px 12px', textAlign: 'left' as const, borderBottom: '2px solid var(--color-border)' };

  return (
    <section style={{ marginBottom: 40 }}>
      <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>② 蓄電池の落札単価（商品ごと・年度ごと）</h2>
      <p style={{ fontSize: 15, color: 'var(--color-muted)', marginBottom: 16 }}>
        単位: 円/ΔkW・30分 ／ 月ごとの平均を、当サイトが単純に平均した値です。棒の長さは、三次②とそれ以外の商品で基準を分けています。
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
          <thead>
            <tr style={{ background: 'var(--color-bg)' }}>
              <th style={{ ...th, width: 90, whiteSpace: 'nowrap' }}>商品</th>
              {heads.map((h) => <th key={h} style={{ ...th, minWidth: 160 }}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {PRODUCTS.map((p) => (
              <tr key={p} style={{ borderBottom: '1px solid var(--color-border)' }}>
                <td style={{ padding: '10px 12px', fontWeight: 600, whiteSpace: 'nowrap' }}>{PRODUCT_SHORT[p]}</td>
                {cols[p].map((v, j) => (
                  <td key={j} style={{ padding: '10px 12px' }}>
                    <HBar value={v} max={p === 'tertiary-2' ? maxT2 : maxMain} color={['#0f2d4f', '#2f6fb0', '#6aa6e0', '#9cc4ea'][j]} label=" 円" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: 15, marginTop: 8, color: 'var(--color-muted)', lineHeight: 1.7 }}>
        三次②は値段が高く見えますが、落札できるのはごくわずかです（{HALF_SHORT_LABEL}は、落札された量の {halfVolumeShare('battery', 'tertiary-2')} %）。
        {TER2_FY2024_RANGE && `2024年度の ${ter2Text(TER2_FY2024)} 円は、月によって ${TER2_FY2024_RANGE.min.toFixed(2)}〜${TER2_FY2024_RANGE.max.toFixed(2)} 円と大きく動いた値の平均です。`}
        2025年度は {ter2Text(TER2_FY2025)} 円でした。
        {HALF_SHORT_LABEL}に高い値段が続いたのは、地域によって売りが足りない時間に、高い値段の札が落札されたためだと、EPRX は説明しています。
      </p>
    </section>
  );
}

// ─── Section 3: 不足率 ────────────────────────────────────────────────────────
function Section3Shortage({ shortageSeries }: { shortageSeries: Record<Product, CatalogJson> }) {
  const cols = PRODUCTS.map((p) => [halfShortage(p), getPoint(shortageSeries[p], '2025'), getPoint(shortageSeries[p], '2024')]);
  const maxVal = Math.max(...cols.flat().filter((v): v is number => v !== null), 1);
  const th = { padding: '8px 12px', textAlign: 'left' as const, borderBottom: '2px solid var(--color-border)' };

  return (
    <section style={{ marginBottom: 40 }}>
      <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>③ 不足率（商品ごと・年度ごとと月ごと）</h2>
      <p style={{ fontSize: 15, color: 'var(--color-muted)', marginBottom: 4, lineHeight: 1.7 }}>
        {/* 指標の読み方便（2026-12-19）: 旧「調達量が必要量を下回った割合」を EPRX 年報の表の定義（調達不足量 / 募集量）に合わせた。
            募集量は必要量から市場外の調整力などを差し引いた量で、必要量と同じではない。 */}
        単位: % ／ 不足率＝調達不足量 / 募集量（EPRX「取引実績の取りまとめ結果」の定義）。2023年度と2024年度の間で定義が変わったため、2024年度から載せています。
      </p>
      <p style={{ fontSize: 15, padding: '6px 10px', background: 'rgba(0,102,204,0.06)', borderLeft: '3px solid var(--color-accent)', marginBottom: 16, lineHeight: 1.7 }}>
        不足率が高いのは、募集した量に対して売りが足りない商品です。足りない商品ほど高い値段の札も落札されやすく、足りてくると値段は下がりやすくなります。
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
          <thead>
            <tr style={{ background: 'var(--color-bg)' }}>
              <th style={{ ...th, width: 90, whiteSpace: 'nowrap' }}>商品</th>
              <th style={{ ...th, minWidth: 180 }}>{HALF_LABEL}</th>
              <th style={{ ...th, minWidth: 180 }}>2025年度</th>
              <th style={{ ...th, minWidth: 180 }}>2024年度</th>
            </tr>
          </thead>
          <tbody>
            {PRODUCTS.map((p, i) => (
              <tr key={p} style={{ borderBottom: '1px solid var(--color-border)' }}>
                <td style={{ padding: '10px 12px', fontWeight: 600, whiteSpace: 'nowrap' }}>{PRODUCT_SHORT[p]}</td>
                {cols[i].map((v, j) => (
                  <td key={j} style={{ padding: '10px 12px' }}>
                    <HBar value={v} max={maxVal} color={['#2f6fb0', '#6aa6e0', '#9cc4ea'][j]} label="%" digits={1} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ShortageMonthly />
    </section>
  );
}

// ─── Section 3 の月次: 不足率の月次ヒートマップ（指標の読み方便・2026-12-19） ──────────────
// EIC カタログの不足率は年次のみ（FY2024・FY2025 の 2 点）。EPRX 年報（2025年度版）の各商品のページにある
// 不足率の表（4月〜3月・年間・当年度と前年度の 2 行）を src/data/eprx-monthly-shortage.json に転記し、
// 年間＝カタログの年次であることを verify:eprx-shortage で毎ビルド照合する（ずれたら警告）。
// 色: 1 色相（青）の明→暗 5 段（dataviz 参照パレットの sequential 100/250/400/550/700）。数字は全セルに出す（表そのものが表の代替）。
// 文字色: 段ごとに地色とのコントラストが 4.5:1 以上になる側に固定（明るい 3 段は #191919・暗い 2 段は #ffffff）。
// 罫線: --color-border は未定義（枠線便で直す予定）なので、この表は定義済みの --color-line と白の間隔（各セル 1px＝隣と合わせ 2px）を使う。
// border-collapse は separate（collapse だと横スクロール時に固定列の罫線の下から流れたセルが透ける・375px で実測）。
type ShortageFy = 'FY2025' | 'FY2024';
type ShortageMonthlyJson = {
  products: Record<Product, {
    pdf_page: number;
    note: string | null;
    years: Record<ShortageFy, { months: Record<string, number>; annual: number }>;
  }>;
};
const SHORTAGE_MONTHLY = shortageMonthly as unknown as ShortageMonthlyJson;
const SHORTAGE_FYS: { key: ShortageFy; label: string }[] = [
  { key: 'FY2025', label: '2025年度' },
  { key: 'FY2024', label: '2024年度' },
];
const SHORTAGE_MONTHS = ['4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月', '1月', '2月', '3月'];
const HEAT_STEPS = [
  { from: 0, to: 20, bg: '#cce3fd', fg: '#191919' },
  { from: 20, to: 40, bg: '#84b9f3', fg: '#191919' },
  { from: 40, to: 60, bg: '#338ced', fg: '#191919' },
  { from: 60, to: 80, bg: '#1b64be', fg: '#ffffff' },
  { from: 80, to: 100, bg: '#0e3d7e', fg: '#ffffff' },
];
const heatOf = (v: number) => HEAT_STEPS.find((h) => v < h.to) ?? HEAT_STEPS[HEAT_STEPS.length - 1];
const heatLabel = (i: number) => {
  const h = HEAT_STEPS[i];
  if (i === 0) return `${h.to}% 未満`;
  if (i === HEAT_STEPS.length - 1) return `${h.from}% 以上`;
  return `${h.from}〜${h.to}%`;
};

/** 月ごとの表の行（新しい年度から）。2026年度は上期の 6 か月だけ（src/lib/eprx-half.ts・下期は空欄） */
type ShortageRow = { key: string; label: string; months: Record<string, number | null>; total: number; totalLabel: string };
const shortageRowsOf = (p: Product): ShortageRow[] => [
  { key: 'half', label: HALF_SHORT_LABEL.replace('上期', ''), months: halfShortageMonths(p), total: halfShortage(p), totalLabel: '上期' },
  ...SHORTAGE_FYS.map(({ key, label }) => {
    const y = SHORTAGE_MONTHLY.products[p].years[key];
    return { key, label, months: y.months, total: y.annual, totalLabel: '年間' };
  }),
];

function ShortageMonthly() {
  const pages = PRODUCTS.map((p) => SHORTAGE_MONTHLY.products[p].pdf_page).sort((a, b) => a - b).join('・');
  const noteText = PRODUCTS.map((p) => SHORTAGE_MONTHLY.products[p].note).find((n): n is string => !!n)?.replace(/^※/, '');
  const withNote = PRODUCTS.filter((p) => SHORTAGE_MONTHLY.products[p].note);
  const withoutNote = PRODUCTS.filter((p) => !SHORTAGE_MONTHLY.products[p].note);
  const cellBase = { padding: '6px 4px', textAlign: 'center' as const, border: '1px solid #fff', fontVariantNumeric: 'tabular-nums' as const };
  const stickyHead = { position: 'sticky' as const, background: '#fff', zIndex: 1, textAlign: 'left' as const, border: '1px solid #fff' };
  return (
    <div id="shortage-monthly" style={{ marginTop: 28, scrollMarginTop: 80 }}>
      <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 4 }}>月次の推移（4月〜3月）</h3>
      <p style={{ fontSize: 15, color: 'var(--color-muted)', marginBottom: 8, lineHeight: 1.7 }}>
        単位: % ／ EPRX が公表する「取引実績の取りまとめ結果」（以下、年報）の各商品の不足率の表を転記しています。
        色が濃い月ほど不足率が高い（募集量に対して落札が足りなかった）月です。右端は上の表と同じ値で、2026年度は{HALF_LABEL.replace(/^.*（|）$/g, '')}の分です。
      </p>
      <div aria-hidden="true" style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px', alignItems: 'center', fontSize: 13, color: 'var(--color-muted)', marginBottom: 8 }}>
        {HEAT_STEPS.map((h, i) => (
          <span key={h.from} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span style={{ display: 'inline-block', width: 14, height: 14, borderRadius: 3, background: h.bg, boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.06)' }} />
            {heatLabel(i)}
          </span>
        ))}
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', minWidth: 860, borderCollapse: 'separate', borderSpacing: 0, fontSize: 14, background: '#fff' }}>
          <caption style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}>
            需給調整市場 6 商品の不足率（%）の月次。2026年度上期・2025年度・2024年度、4月〜3月と年間。
          </caption>
          <thead>
            <tr>
              <th scope="col" style={{ ...stickyHead, left: 0, width: 64, padding: '6px 8px', borderBottom: '2px solid var(--color-line)' }}>商品</th>
              <th scope="col" style={{ ...stickyHead, left: 64, width: 84, padding: '6px 8px', borderBottom: '2px solid var(--color-line)' }}>年度</th>
              {SHORTAGE_MONTHS.map((m) => (
                <th key={m} scope="col" style={{ padding: '6px 4px', textAlign: 'center', fontWeight: 600, borderBottom: '2px solid var(--color-line)' }}>{m}</th>
              ))}
              <th scope="col" style={{ padding: '6px 4px', textAlign: 'center', fontWeight: 700, borderBottom: '2px solid var(--color-line)', borderLeft: '2px solid var(--color-line)' }}>年間・上期</th>
            </tr>
          </thead>
          <tbody>
            {PRODUCTS.map((p, pi) => (
              <Fragment key={p}>
                {shortageRowsOf(p).map(({ key, label, months, total, totalLabel }, yi, rows) => {
                  const groupTop = yi === 0 && pi > 0 ? { borderTop: '8px solid #fff' } : {};
                  return (
                    <tr key={key}>
                      {yi === 0 && (
                        <th scope="rowgroup" rowSpan={rows.length} style={{ ...stickyHead, ...groupTop, left: 0, width: 64, padding: '6px 8px', fontWeight: 600, verticalAlign: 'middle' }}>
                          {PRODUCT_SHORT[p]}
                        </th>
                      )}
                      <th scope="row" style={{ ...stickyHead, ...groupTop, left: 64, width: 84, padding: '6px 8px', fontWeight: 400, fontSize: 13, color: yi === 0 ? 'var(--color-text)' : 'var(--color-muted)' }}>
                        {label}
                      </th>
                      {SHORTAGE_MONTHS.map((m) => {
                        const v = months[m];
                        if (typeof v !== 'number') {
                          return <td key={m} title={`${PRODUCT_LABELS[p]}・${label} ${m}: まだ公表されていません`} style={{ ...cellBase, ...groupTop, color: 'var(--color-muted)' }}>—</td>;
                        }
                        const h = heatOf(v);
                        return (
                          <td key={m} title={`${PRODUCT_LABELS[p]}・${label} ${m}: ${v.toFixed(1)}%`} style={{ ...cellBase, ...groupTop, background: h.bg, color: h.fg }}>
                            {v.toFixed(1)}
                          </td>
                        );
                      })}
                      <td title={`${PRODUCT_LABELS[p]}・${label} ${totalLabel}: ${total.toFixed(1)}%`} style={{ ...cellBase, ...groupTop, background: heatOf(total).bg, color: heatOf(total).fg, fontWeight: 700, borderLeft: '2px solid var(--color-line)' }}>
                        {total.toFixed(1)}
                      </td>
                    </tr>
                  );
                })}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <ul style={{ fontSize: 13, color: 'var(--color-muted)', lineHeight: 1.8, paddingLeft: 18, marginTop: 8, marginBottom: 0 }}>
        <li>不足率＝調達不足量 / 募集量（年報の表の見出しのとおり）。</li>
        {noteText && (
          <li>
            年報の注記「{noteText}」は {withNote.map((p) => PRODUCT_SHORT[p]).join('・')} のページにあります
            {withoutNote.length > 0 && <>（{withoutNote.map((p) => PRODUCT_SHORT[p]).join('・')} のページにはこの注記がありません）</>}。
          </li>
        )}
        <li>2024年度の行も 2025年度版の年報の同じ表から転記しています（2024年度版の年報の表は整数表示で、算出の注記も異なるため混ぜていません）。</li>
        <li>
          出典: EPRX「取引実績の取りまとめ結果」の 2025年度版 PDF（p.{pages}）と、2026年度は{HALF_DOC}（{HALF_PAGES.shortage}）を転記・加工。
          2024年度・2025年度の年間の値は、上の年度ごとの表（EIC カタログ）と一致することを機械で照合しています。
        </li>
        <li>
          募集量・応札量・不足率・落札単価の読み方は、解説
          「<Link href="/explainer/balancing-market-indicators">需給調整市場の数字の読み方</Link>」にまとめています。
        </li>
      </ul>
    </div>
  );
}

// ─── Section 4: 三次② 全体 5年トレンド ───────────────────────────────────────
function Section4Ter2Trend({ ter2Overall }: { ter2Overall: CatalogJson }) {
  const annual = ter2Overall.points.filter((p) => p.value !== null) as { date: string; value: number }[];
  if (annual.length === 0) return null;
  const pts = [
    ...annual.map((p) => ({ key: p.date, label: `${p.date.slice(0, 4)}年度`, value: p.value })),
    { key: 'half', label: HALF_SHORT_LABEL, value: halfAllMean('tertiary-2') },
  ];
  const maxVal = Math.max(...pts.map((p) => p.value), 1);

  return (
    <section style={{ marginBottom: 40 }}>
      <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>④ 三次調整力②の落札単価の移り変わり（全部の電源）</h2>
      <p style={{ fontSize: 15, color: 'var(--color-muted)', marginBottom: 16, lineHeight: 1.7 }}>
        単位: 円/ΔkW・30分 ／ 三次②は、需給調整市場でいちばん早く始まった商品です（2021年4月）。
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {pts.map((pt) => (
          <div key={pt.key} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 15, fontWeight: 600, minWidth: 110 }}>{pt.label}</span>
            <div style={{ flex: 1, background: '#eee', borderRadius: 3, height: 22, overflow: 'hidden' }}>
              <div style={{
                width: `${Math.round((pt.value / maxVal) * 100)}%`,
                background: '#4a90d9',
                height: '100%',
                borderRadius: 3,
              }} />
            </div>
            <span style={{ fontSize: 15, minWidth: 60, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
              {pt.value.toFixed(2)} 円
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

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

// ─── Lc-2 ■4(b): 三次② の値の焼き込みを解消 ──────────────────────────────────
// 109.43 が metadata.description・openGraph.description・本文注記の 3 箇所に文字列で入っていた（#121 型の多重管理）。
// 同じ意味の値を 3 箇所で別々に持つと、カタログが改訂されたときに片方だけ古くなる（FY2025 は実際に
// 旧・上期暫定 33.52 → 19.31 へ改訂された前例がある）。カタログ参照に寄せる。
// ★getPoint は関数宣言なので巻き上げられ、この位置から呼べる（定義は下方 102 行付近）。
const TER2_FY2024 = getPoint(priceBatteryTer2 as unknown as CatalogJson, '2024-04');
const TER2_FY2025 = getPoint(priceBatteryTer2 as unknown as CatalogJson, '2025-04');
const ter2Text = (v: number | null) => (v === null ? '—' : v.toFixed(2));

export const metadata: Metadata = {
  // #88: 手書き「| 蓄電所ネット」を除去（template が自動付与・本番二重を実測し修正 2026-07-15）
  title: '需給調整市場 約定価格トラッカー（商品別・年次）',
  description:
    `需給調整市場（調整力）の商品別・年次約定価格を業界中立で可視化。① 6商品 全体落札単価 ② 蓄電池の商品別落札単価（三次② FY2024=${ter2Text(TER2_FY2024)} 円/ΔkW・30分）③ 6商品 不足率（年次・月次）。出典: EPRX（電力需給調整力取引所）。`,
  alternates: { canonical: '/tracker/imbalance' },
  openGraph: {
    title: '需給調整市場 約定価格トラッカー | 蓄電所ネット',
    description: `EPRX 公表の調整力 約定価格（商品別・年次）を可視化。蓄電池三次② FY2024=${ter2Text(TER2_FY2024)} 円/ΔkW・30分。`,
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

// ─── FY ラベル変換 ─────────────────────────────────────────────────────────────
function fyLabel(dateStr: string): string {
  // "2024-04-01" → "FY2024"
  const year = parseInt(dateStr.slice(0, 4), 10);
  return `FY${year}`;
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
          <div className="section-label" style={{ color: '#0c6', fontWeight: 700 }}>★ 当サイト独自 · 商品別 年次トラッカー</div>
          <h1 className="section-title">需給調整市場 約定価格トラッカー</h1>
          <p className="section-desc" style={{ marginBottom: 8, lineHeight: 1.7 }}>
            電力需給調整力取引所 (EPRX) が公表する調整力の<strong>商品別・年次 約定価格</strong>と<strong>不足率</strong>（年次・月次）を可視化。
            系統用蓄電池の収益源として注目される需給調整市場（三次調整力②）の動向を業界中立で追跡。
          </p>
          {updatedAt && (
            <p style={{ fontSize: 15, color: 'var(--color-muted)', marginBottom: 16 }}>
              {/* ★Lc-2: 資料名を実在の名称に是正。EPRX の公表ページは「取引実績の取りまとめ結果」
                  （https://www.eprx.or.jp/information/summary.php の <title>/<h1> で 2026-09-20 実測）。
                  「調整力の取引結果まとめ」は当サイトの言い換えで、EPRX 側に存在しない名称だった。 */}
              データ更新: {updatedAt.slice(0, 10)} ／ 出典: 一般社団法人 電力需給調整力取引所（EPRX）「取引実績の取りまとめ結果」を加工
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
              <strong>⚠ 読み方の注意（L-EIC-018）:</strong>{' '}
              蓄電池の落札単価は「<strong>約定したときの単価水準</strong>」（volume 非加重の約定時平均）であり、
              「単価 × 市場全量」で総収益を試算することはできません（高単価は小ボリュームの約定に乗る）。
              また本データは「<strong>調整力 約定価格</strong>」（EPRX 公表）です。
              実需給差分に基づく「インバランス料金」とは異なるデータです。
            </p>
          </section>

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
              <li><Link href="/tools/balancing-revenue">需給調整 収益シナリオ（蓄電池 vs VPP vs 揚水 比較）</Link></li>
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
function HBar({ value, max, color, label }: { value: number | null; max: number; color: string; label?: string }) {
  if (value === null) return <span style={{ fontSize: 15, color: '#aaa' }}>—</span>;
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ flex: 1, background: '#eee', borderRadius: 3, height: 16, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, background: color, height: '100%', borderRadius: 3, transition: 'width 0.3s' }} />
      </div>
      <span style={{ fontSize: 15, minWidth: 56, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
        {value.toFixed(2)}{label}
      </span>
    </div>
  );
}

// ─── Section 1: 全体 落札単価 ─────────────────────────────────────────────────
function Section1Overall({ overallSeries }: { overallSeries: Record<Product, CatalogJson> }) {
  const fy24vals = PRODUCTS.map((p) => getPoint(overallSeries[p], '2024'));
  const fy25vals = PRODUCTS.map((p) => getPoint(overallSeries[p], '2025'));
  const allVals = [...fy24vals, ...fy25vals].filter((v): v is number => v !== null);
  const maxVal = Math.max(...allVals, 1);

  return (
    <section style={{ marginBottom: 40 }}>
      <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>① 全体 落札単価（商品別・年次）</h2>
      <p style={{ fontSize: 15, color: 'var(--color-muted)', marginBottom: 16 }}>
        {/* ★Lc-3: Lc-2 の取りこぼし。EPRX の実在名は「取引実績の取りまとめ結果」（同社ページの <title>/<h1> で実測）。 */}
        単位: 円/ΔkW・30min ／ 出典: EPRX「取引実績の取りまとめ結果」の年次 PDF を転記・加工
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
          <thead>
            <tr style={{ background: 'var(--color-bg)' }}>
              <th style={{ padding: '8px 12px', textAlign: 'left', borderBottom: '2px solid var(--color-border)', width: 120 }}>商品</th>
              <th style={{ padding: '8px 12px', textAlign: 'left', borderBottom: '2px solid var(--color-border)', minWidth: 200 }}>FY2024（確定）</th>
              <th style={{ padding: '8px 12px', textAlign: 'left', borderBottom: '2px solid var(--color-border)', minWidth: 200 }}>FY2025（通年）</th>
            </tr>
          </thead>
          <tbody>
            {PRODUCTS.map((p) => {
              const v24 = getPoint(overallSeries[p], '2024');
              const v25 = getPoint(overallSeries[p], '2025');
              return (
                <tr key={p} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '10px 12px', fontWeight: 600 }}>{PRODUCT_SHORT[p]}</td>
                  <td style={{ padding: '10px 12px' }}>
                    <HBar value={v24} max={maxVal} color="#4a90d9" label=" 円" />
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    <HBar value={v25} max={maxVal} color="#7ab8f5" label=" 円" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ─── Section 2: 蓄電池 落札単価 ───────────────────────────────────────────────
function Section2Battery({ batterySeries }: { batterySeries: Record<Product, CatalogJson> }) {
  const fy24vals = PRODUCTS.map((p) => getPoint(batterySeries[p], '2024'));
  const fy25vals = PRODUCTS.map((p) => getPoint(batterySeries[p], '2025'));
  const allVals = [...fy24vals, ...fy25vals].filter((v): v is number => v !== null);
  const maxVal = Math.max(...allVals, 1);

  return (
    <section style={{ marginBottom: 40 }}>
      <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>② 蓄電池 落札単価（商品別・年次）</h2>
      <p style={{ fontSize: 15, color: 'var(--color-muted)', marginBottom: 4 }}>
        単位: 円/ΔkW・30min ／ FY2024 以降のデータ（EPRX 公表値）
      </p>
      <p style={{ fontSize: 15, padding: '6px 10px', background: 'rgba(0,102,204,0.06)', borderLeft: '3px solid var(--color-accent)', marginBottom: 16 }}>
        ⚠ L-EIC-018: 蓄電池単価は約定時の単価水準（volume 非加重）。総収益 ≠ 単価 × 全量。
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
          <thead>
            <tr style={{ background: 'var(--color-bg)' }}>
              <th style={{ padding: '8px 12px', textAlign: 'left', borderBottom: '2px solid var(--color-border)', width: 120 }}>商品</th>
              <th style={{ padding: '8px 12px', textAlign: 'left', borderBottom: '2px solid var(--color-border)', minWidth: 220 }}>FY2024（確定）</th>
              <th style={{ padding: '8px 12px', textAlign: 'left', borderBottom: '2px solid var(--color-border)', minWidth: 220 }}>FY2025（通年）</th>
              <th style={{ padding: '8px 12px', textAlign: 'left', borderBottom: '2px solid var(--color-border)', width: 80 }}>前年比</th>
            </tr>
          </thead>
          <tbody>
            {PRODUCTS.map((p) => {
              const v24 = getPoint(batterySeries[p], '2024');
              const v25 = getPoint(batterySeries[p], '2025');
              const isTer2 = p === 'tertiary-2';
              const ratio = v24 && v25 ? (v25 / v24 - 1) * 100 : null;
              return (
                <tr key={p} style={{
                  borderBottom: '1px solid var(--color-border)',
                  background: isTer2 ? 'rgba(255,100,0,0.05)' : undefined,
                }}>
                  <td style={{ padding: '10px 12px', fontWeight: 600 }}>
                    {PRODUCT_SHORT[p]}
                    {isTer2 && <span style={{ marginLeft: 6, fontSize: 12, padding: '2px 5px', background: '#f60', color: 'white', borderRadius: 3 }}>注目</span>}
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    <HBar value={v24} max={maxVal} color={isTer2 ? '#e06020' : '#4a90d9'} label=" 円" />
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    <HBar value={v25} max={maxVal} color={isTer2 ? '#f09060' : '#7ab8f5'} label=" 円" />
                  </td>
                  <td style={{ padding: '10px 12px', fontSize: 15 }}>
                    {ratio !== null ? (
                      <span style={{ color: ratio > 0 ? '#090' : '#c00', fontWeight: 600 }}>
                        {ratio > 0 ? '▲' : '▼'}{Math.abs(ratio).toFixed(0)}%
                      </span>
                    ) : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: 15, marginTop: 8, color: 'var(--color-muted)' }}>
        {/* ★Lc-2 ■4(b): 109.43 / 19.31 をカタログ参照に。
            「旧・上期暫定値 33.52 円」だけは現カタログに存在しない歴史的値のため文字列のまま残す
            （改訂前の値は再生成されない＝動的参照にできない。#123 の時点明示として残す）。 */}
        ※ 三次②（三次調整力②）FY2024={ter2Text(TER2_FY2024)} 円 は他商品の 10〜15 倍水準。FY2025 通年は {ter2Text(TER2_FY2025)} 円に低下（EPRX 2026年6月18日公表の通年確報。旧・上期暫定値 33.52 円から改訂）。
        蓄電池の単価優位は小ボリューム・高値での約定構造を反映しています（L-EIC-018）。
      </p>
    </section>
  );
}

// ─── Section 3: 不足率 ────────────────────────────────────────────────────────
function Section3Shortage({ shortageSeries }: { shortageSeries: Record<Product, CatalogJson> }) {
  const fy24vals = PRODUCTS.map((p) => getPoint(shortageSeries[p], '2024'));
  const fy25vals = PRODUCTS.map((p) => getPoint(shortageSeries[p], '2025'));
  const allVals = [...fy24vals, ...fy25vals].filter((v): v is number => v !== null);
  const maxVal = Math.max(...allVals, 1);

  return (
    <section style={{ marginBottom: 40 }}>
      <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>③ 不足率（商品別・年次と月次）</h2>
      <p style={{ fontSize: 15, color: 'var(--color-muted)', marginBottom: 4 }}>
        {/* 指標の読み方便（2026-12-19）: 旧「調達量が必要量を下回った割合」を EPRX 年報の表の定義（調達不足量 / 募集量）に合わせた。
            募集量は必要量から市場外の調整力などを差し引いた量で、必要量と同じではない。 */}
        単位: % ／ 不足率＝調達不足量 / 募集量（EPRX「取引実績の取りまとめ結果」の定義）。FY2024 以降（定義が 2023〜2024 で変更、FY2024 以降のみ収録）。
      </p>
      <p style={{ fontSize: 15, padding: '6px 10px', background: 'rgba(220,0,0,0.04)', borderLeft: '3px solid #c00', marginBottom: 16 }}>
        不足率が高い商品 = 調達不足が頻発 → 参入余地・高単価形成の背景。
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
          <thead>
            <tr style={{ background: 'var(--color-bg)' }}>
              <th style={{ padding: '8px 12px', textAlign: 'left', borderBottom: '2px solid var(--color-border)', width: 120 }}>商品</th>
              <th style={{ padding: '8px 12px', textAlign: 'left', borderBottom: '2px solid var(--color-border)', minWidth: 200 }}>FY2024（確定）</th>
              <th style={{ padding: '8px 12px', textAlign: 'left', borderBottom: '2px solid var(--color-border)', minWidth: 200 }}>FY2025（通年）</th>
              <th style={{ padding: '8px 12px', textAlign: 'left', borderBottom: '2px solid var(--color-border)', width: 80 }}>YoY</th>
            </tr>
          </thead>
          <tbody>
            {PRODUCTS.map((p) => {
              const v24 = getPoint(shortageSeries[p], '2024');
              const v25 = getPoint(shortageSeries[p], '2025');
              const high = v24 !== null && v24 >= 50;
              const ratio = v24 && v25 ? (v25 / v24 - 1) * 100 : null;
              return (
                <tr key={p} style={{
                  borderBottom: '1px solid var(--color-border)',
                  background: high ? 'rgba(200,0,0,0.04)' : undefined,
                }}>
                  <td style={{ padding: '10px 12px', fontWeight: 600 }}>
                    {PRODUCT_SHORT[p]}
                    {high && <span style={{ marginLeft: 6, fontSize: 12, padding: '2px 5px', background: '#c00', color: 'white', borderRadius: 3 }}>高不足</span>}
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    <HBar value={v24} max={maxVal} color={high ? '#c44' : '#4a90d9'} label="%" />
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    <HBar value={v25} max={maxVal} color={high ? '#d88' : '#7ab8f5'} label="%" />
                  </td>
                  <td style={{ padding: '10px 12px', fontSize: 15 }}>
                    {ratio !== null ? (
                      <span style={{ color: ratio > 0 ? '#c00' : '#090', fontWeight: 600 }}>
                        {ratio > 0 ? '▲' : '▼'}{Math.abs(ratio).toFixed(0)}%
                      </span>
                    ) : '—'}
                  </td>
                </tr>
              );
            })}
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
        単位: % ／ EPRX が年度ごとに公表する「取引実績の取りまとめ結果」（以下、年報）の各商品の不足率の表を転記しています。
        色が濃い月ほど不足率が高い（募集量に対して落札が足りなかった）月です。年間は上の年次の表と同じ値です。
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
            需給調整市場 6 商品の不足率（%）の月次。2025年度と2024年度、4月〜3月と年間。
          </caption>
          <thead>
            <tr>
              <th scope="col" style={{ ...stickyHead, left: 0, width: 64, padding: '6px 8px', borderBottom: '2px solid var(--color-line)' }}>商品</th>
              <th scope="col" style={{ ...stickyHead, left: 64, width: 84, padding: '6px 8px', borderBottom: '2px solid var(--color-line)' }}>年度</th>
              {SHORTAGE_MONTHS.map((m) => (
                <th key={m} scope="col" style={{ padding: '6px 4px', textAlign: 'center', fontWeight: 600, borderBottom: '2px solid var(--color-line)' }}>{m}</th>
              ))}
              <th scope="col" style={{ padding: '6px 4px', textAlign: 'center', fontWeight: 700, borderBottom: '2px solid var(--color-line)', borderLeft: '2px solid var(--color-line)' }}>年間</th>
            </tr>
          </thead>
          <tbody>
            {PRODUCTS.map((p, pi) => (
              <Fragment key={p}>
                {SHORTAGE_FYS.map(({ key, label }, yi) => {
                  const y = SHORTAGE_MONTHLY.products[p].years[key];
                  const groupTop = yi === 0 && pi > 0 ? { borderTop: '8px solid #fff' } : {};
                  return (
                    <tr key={key}>
                      {yi === 0 && (
                        <th scope="rowgroup" rowSpan={SHORTAGE_FYS.length} style={{ ...stickyHead, ...groupTop, left: 0, width: 64, padding: '6px 8px', fontWeight: 600, verticalAlign: 'middle' }}>
                          {PRODUCT_SHORT[p]}
                        </th>
                      )}
                      <th scope="row" style={{ ...stickyHead, ...groupTop, left: 64, width: 84, padding: '6px 8px', fontWeight: 400, fontSize: 13, color: yi === 0 ? 'var(--color-text)' : 'var(--color-muted)' }}>
                        {label}
                      </th>
                      {SHORTAGE_MONTHS.map((m) => {
                        const v = y.months[m];
                        const h = heatOf(v);
                        return (
                          <td key={m} title={`${PRODUCT_LABELS[p]}・${label} ${m}: ${v.toFixed(1)}%`} style={{ ...cellBase, ...groupTop, background: h.bg, color: h.fg }}>
                            {v.toFixed(1)}
                          </td>
                        );
                      })}
                      <td title={`${PRODUCT_LABELS[p]}・${label} 年間: ${y.annual.toFixed(1)}%`} style={{ ...cellBase, ...groupTop, background: heatOf(y.annual).bg, color: heatOf(y.annual).fg, fontWeight: 700, borderLeft: '2px solid var(--color-line)' }}>
                        {y.annual.toFixed(1)}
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
          出典: EPRX「取引実績の取りまとめ結果」の 2025年度版 PDF（p.{pages}）を転記・加工。
          年間の値が上の年次の表（EIC カタログ）と一致することを、ビルドのたびに機械で照合しています。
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
  const pts = ter2Overall.points.filter((p) => p.value !== null) as { date: string; value: number }[];
  if (pts.length === 0) return null;
  const maxVal = Math.max(...pts.map((p) => p.value), 1);

  return (
    <section style={{ marginBottom: 40 }}>
      <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>④ 三次調整力② 全体 落札単価 — 5年トレンド</h2>
      <p style={{ fontSize: 15, color: 'var(--color-muted)', marginBottom: 16 }}>
        単位: 円/ΔkW・30min ／ 蓄電池参入前後の需給構造変化を可視化
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {pts.map((pt) => (
          <div key={pt.date} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 15, fontWeight: 600, minWidth: 70 }}>{fyLabel(pt.date)}</span>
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

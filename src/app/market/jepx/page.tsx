/**
 * /market/jepx — JEPX ハブ (依頼AN + EIC Data 統合 R7-1)
 *
 * 設計 (CLAUDE.md §0 鉄則完全準拠):
 *   - 鉄則 #2: SSR 外部 API 0
 *       実データは src/data/eic/*.json (build 時 precompute) を import
 *       下半分（直近 30 日の動きと、値差の試算）は、prebuild の生成物 src/lib/generated/jepx-dashboard.json
 *       （scripts/precompute-jepx-dashboard.ts が JEPX の日次 50 系列から作る）を読む。
 *       ★2026-12-07（模擬データの置き換えの便）: それまでは src/data/jepx-history の作りものの数字で動いていた。
 *         本物の日次の値に替えた。模擬データをページに戻さない（scripts/verify-jepx-dashboard.ts が確かめる）。
 *   - 鉄則 #3: 単一 URL
 *   - 鉄則 #4: ピーク負荷 0 req/分
 */

import Link from 'next/link';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import JEPXDashboard from '@/components/JEPXDashboard';
import JepxRealData from '@/components/JepxRealData';
import { siteConfig } from '@/lib/site-config';
// データと計算方法の便（2026-12-08）: 引用の書き方の 1 行とコピーのボタン
import CiteThisPage from '@/components/CiteThisPage';
// 模擬データの置き換えの便（2026-12-07）: 下半分のデータは prebuild の生成物（build:jepx-dashboard）
import dashGenerated from '@/lib/generated/jepx-dashboard.json';
import type { JepxDashData } from '@/lib/jepx-dashboard';
import { getIndicatorsByIdPrefix, getSeriesMany } from '@/lib/eic-data';
import { EIC_DATA_DISCLAIMER } from '@/lib/cite-helpers';
// Ck-1a ■2-12: 実行日（JST）をここで 1 回だけ決めて表示部品へ渡す
import { todayJst } from '@/lib/eic-date';

export const revalidate = 86400;

export const metadata: Metadata = {
  title: 'JEPX スポット価格ハブ（日次10系列 × ヒートマップ）｜蓄電池アービトラージ',
  description:
    'JEPX スポット価格の当サイト独自ハブ。9エリア + システムプライスの日次データを EIC Data (data.eic-jp.org) 経由で取得。ヒートマップ、アービトラージ計算機、引用機能つき。無料公開・登録不要。',
  // 英語版の 2 本目（2026-12-12）: 英語版（/en/market/jepx）と hreflang で結ぶ
  alternates: { canonical: '/market/jepx', languages: { ja: '/market/jepx', en: '/en/market/jepx' } },
  openGraph: {
    title: 'JEPX スポット価格ハブ（日次10系列 × ヒートマップ）｜蓄電池アービトラージ',
    description: 'JEPX 10 系列の日次の値・エリア × 日のヒートマップ・値差の試算',
    type: 'website',
    images: ['/og-image.png'],
  },
};

export default async function JEPXHubPage() {
  // EIC Data の JEPX スポット 10 系列を build 時データから読込 (SSR 外部 fetch 0)
  // ★Ck-1b ■1: 前方一致は 'jepx-spot-'。'jepx-' だと 2026-09-21 にカタログへ入った派生 30 系列
  //   （jepx-spread-{top4,top8,range}-* ・aggregation: derived）も吸い込み、本文が「40 系列」・
  //   HTML が 10.49MB になっていた（見出しは「10 系列」のまま）。派生系列はこのページには出さない。
  //   ※「aggregation !== 'derived' で除く」案は不可: 同じ条件は meti-renewables-share（/dashboard/market で表示中）も
  //     落としてしまう（derived は JEPX 派生 30 件のほかに 15 件あり、うち 1 件が表示系列）。
  const indicators = await getIndicatorsByIdPrefix('jepx-spot-');
  const series = await getSeriesMany(indicators.map((ind) => ind.id));
  const runDate = todayJst();
  const latestUpdate = series[0]?.meta.updated_at?.slice(0, 10) ?? runDate;
  // 下半分のデータ（直近 30 日・そろった直近 12 か月）。ビルドのときに作った小さな生成物
  const dash = dashGenerated as unknown as JepxDashData;

  // JSON-LD Dataset (EIC Data 経由の実データを明示)
  const datasetJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: 'JEPX スポット価格 (日次、10 系列)',
    description:
      '日本卸電力取引所 (JEPX) のスポット市場日次平均価格、9 エリア + システムプライス。EIC Data (data.eic-jp.org) 経由で配信。',
    url: 'https://bess-net.jp/market/jepx',
    isBasedOn: {
      '@type': 'Dataset',
      name: 'EIC Data JEPX 10 系列',
      url: 'https://data.eic-jp.org/catalog?domain=power',
    },
    publisher: {
      '@type': 'Organization',
      name: siteConfig.organization.name,
      url: siteConfig.organization.url,
    },
    creator: {
      '@type': 'Organization',
      name: '日本卸電力取引所 (JEPX)',
      url: 'https://www.jepx.jp/',
    },
    license: 'https://www.jepx.jp/disclaimer/',
    keywords: ['JEPX', 'スポット価格', '電力市場', 'アービトラージ', '蓄電池'],
    temporalCoverage: `2012-04-01/${latestUpdate}`,
    isAccessibleForFree: true,
  };

  // JSON-LD SoftwareApplication (アービトラージ計算機)
  const appJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'JEPX アービトラージ計算機',
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'Web',
    description: '直近 30 日の JEPX スポット価格（日ごとの高い 8 コマ・安い 8 コマの平均）から、蓄電池の売りと買いの差額を試算（上限の目安）',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'JPY' },
    url: 'https://bess-net.jp/market/jepx',
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'トップ', item: 'https://bess-net.jp/' },
      { '@type': 'ListItem', position: 2, name: 'JEPX ハブ', item: 'https://bess-net.jp/market/jepx' },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datasetJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <SiteHeader />
      <main className="section">
        {/* Tier 1 UI 改善 #5: max-w-[1320px] (data.eic-jp.org Phase B-C 統一規約) */}
        <div className="section-inner" style={{ maxWidth: 1320 }}>
          <p className="article-breadcrumb">
            <Link href="/">トップ</Link> / JEPX ハブ
            {/* 英語版の 2 本目（2026-12-12）: 英語版へ */}
            <span style={{ float: 'right' }}>
              <Link href="/en/market/jepx" hrefLang="en" lang="en">
                English
              </Link>
            </span>
          </p>
          <div className="section-label">当サイト独自 · スポット市場ハブ</div>
          <h1 className="section-title">JEPX スポット価格 ハブ</h1>
          {/* Tier 1 UI 改善 #1: 本文 text-base lg:text-lg (16-18px) */}
          <p className="section-desc text-base lg:text-lg" style={{ marginBottom: 16, lineHeight: 1.7 }}>
            JEPX スポット市場を <strong>9 エリア + システムプライス</strong> の日次データ ({series.length > 0 ? `${series.length} 系列、約 ${series[0]?.points.length.toLocaleString()} pt × 系列` : '集計中'}) で可視化。
            データは <strong><a href="https://data.eic-jp.org/catalog?domain=power" target="_blank" rel="noopener noreferrer">EIC Data</a></strong> 経由で取得、引用可能 (APA / BibTeX / Chicago)。
            当サイト独自のスポット価格ハブ、無料公開・登録不要。
          </p>

          {/* 週次メモの便（2026-12-06）: 週ごとのまとめへの入口 */}
          <p style={{ fontSize: 15, marginTop: 0, marginBottom: 16, lineHeight: 1.7 }}>
            週ごとのまとめ（エリア別の平均と、蓄電池の目線の値差）は{' '}
            <Link href="/market/weekly" style={{ color: 'var(--color-blue)', textDecoration: 'underline' }}>JEPX 週次マーケットメモ</Link>
            、月ごとのまとめは{' '}
            <Link href="/market/monthly" style={{ color: 'var(--color-blue)', textDecoration: 'underline' }}>蓄電所マーケット月報</Link>
            {' '}へ。
          </p>

          {/* 実データセクション (EIC Data) */}
          <JepxRealData series={series} runDate={runDate} />

          {/* 模擬データの置き換えの便（2026-12-07）: 作りものの数字（30 分単位の見本）をやめ、本物の日次の値に替えた */}
          <section style={{ marginTop: 40, marginBottom: 16 }}>
            <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>直近 30 日の動きと、値差の試算</h2>
            <p style={{ fontSize: 15, color: 'var(--color-muted)', marginTop: 0, marginBottom: 16, lineHeight: 1.7 }}>
              上の表と同じ JEPX の公表値から、直近 30 日ぶんの日ごとの値（日平均・高い 8 コマの平均・安い 8 コマの平均・値差）と、月ごとの平均を並べます。
              「値差の試算」は、容量と往復効率を入れて、その日の高い時間と安い時間の売りと買いの差額を計算します（上限の目安で、実際の収益ではありません）。
            </p>
          </section>
          <JEPXDashboard data={dash} />

          <CiteThisPage siteName={siteConfig.name} title="JEPX スポット価格ハブ" orgName={siteConfig.organization.name} url={`${siteConfig.url}/market/jepx`} runDate={runDate} />

          <section style={{ marginTop: 32, padding: 16, background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 6 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginTop: 0, marginBottom: 8 }}>関連</h2>
            <ul style={{ fontSize: 15, lineHeight: 1.8, paddingLeft: 20, margin: 0 }}>
              {/* 週次メモの便（2026-12-06）: 週ごとのまとめへの入口 */}
              <li><Link href="/market/weekly">JEPX 週次マーケットメモ（週ごとのエリア別の平均と値差）</Link></li>
              {/* 月報の便（2026-12-07）: 月ごとのまとめへの入口 */}
              <li><Link href="/market/monthly">蓄電所マーケット月報（月ごとのまとめ）</Link></li>
              <li><Link href="/tools/irr-simulator">蓄電池 IRR シミュレーター</Link></li>
              <li><Link href="/tools/capacity-market-bid">容量市場応札試算 (OCCTO実データ連携)</Link></li>
              {/* 週次メモの便（2026-12-06）: 下の 2 本は 404 だった（/explainer/spot-market・/glossary/jepx。2026-12-06 22:36 に本番で確認）。実在するページへ */}
              <li><Link href="/explainer/jepx-arbitrage">解説: JEPXと蓄電池：アービトラージで稼ぐ仕組み</Link></li>
              <li><Link href="/glossary/spot-market">用語集: スポット市場</Link></li>
              <li><Link href="/glossary/japan-electric-power-exchange">用語集: JEPX</Link></li>
              <li>
                制度の仕組み（EIC Data 教材）:{' '}
                <a href="https://data.eic-jp.org/insight/how-to-read-area-prices?utm_source=bess-net&utm_medium=referral&utm_campaign=edu_cluster" target="_blank" rel="noopener noreferrer">
                  エリアプライスと市場分断の読み方 ↗
                </a>
              </li>
              <li><a href="https://data.eic-jp.org/" target="_blank" rel="noopener noreferrer">EIC Data（一次データソース）</a></li>
              <li><a href="https://data.eic-jp.org/markets" target="_blank" rel="noopener noreferrer">EIC Data › マーケット（エネルギー×金融の時系列）</a></li>
              <li><a href="https://data.eic-jp.org/watch" target="_blank" rel="noopener noreferrer">EIC Data › Watch（マーケットモニター）</a></li>
            </ul>
          </section>

          <p style={{ fontSize: 15, color: 'var(--color-muted)', marginTop: 16, lineHeight: 1.7 }}>
            {EIC_DATA_DISCLAIMER}
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

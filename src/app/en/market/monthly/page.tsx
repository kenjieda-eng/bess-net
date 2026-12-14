/**
 * /en/market/monthly — 蓄電所マーケット月報の英語版の入口（英語版の 3 本目・2026-12-12）
 *
 * - 日本語版（/market/monthly）と同じ生成物の数を英語で並べる（訳さない・新しい計算はしない）。最新号と、これまでの号の一覧。
 * - 日本語版と hreflang で結ぶ（alternates.languages）。月の読みものは日本語版の号へ案内する。
 */
import Link from 'next/link';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { MarketMonthlyIssueEn, MarketMonthlyReadingEn, MarketMonthlyRelatedEn, MarketMonthlySiteEn, MarketMonthlySourceEn } from '@/components/MarketMonthlyEn';
import { MARKET_MONTHLY, MARKET_MONTHLY_SITE, marketMonthlyIssue, marketMonthlyMonths, marketMonthlySite } from '@/lib/market-monthly-data';
import { fmt2 } from '@/lib/market-weekly';
import { ymEn } from '@/lib/market-weekly-en';
import { MONTHLY_TITLE_EN, issueLabelEn } from '@/lib/market-monthly-en';
import { siteConfig } from '@/lib/site-config';

const TITLE = `${MONTHLY_TITLE_EN} | JEPX spot prices by month`;
const latestMonth = marketMonthlyMonths()[0] ?? null;
const DESCRIPTION =
  'A monthly summary of Japan Electric Power Exchange (JEPX) spot prices: averages for the system price and the 9 areas, and the intraday spread from a battery storage point of view (the price difference between the expensive and cheap hours of the day). Figures are calculated by this site from JEPX published values.' +
  (latestMonth ? ` Latest issue: ${issueLabelEn(latestMonth)}.` : '');

// 題名の後ろは英語のサイト名（全体の template「| 蓄電所ネット」の代わり）。X のカードも英語の題名と説明にする
export const metadata: Metadata = {
  title: { absolute: `${TITLE} | ${siteConfig.nameEn}` },
  description: DESCRIPTION,
  alternates: { canonical: '/en/market/monthly', languages: { ja: '/market/monthly', en: '/en/market/monthly' } },
  openGraph: { title: TITLE, description: DESCRIPTION, type: 'website', locale: 'en_US', siteName: siteConfig.nameEn, url: `${siteConfig.url}/en/market/monthly`, images: ['/og-image.png'] },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: ['/og-image.png'] },
};

export default function MarketMonthlyHubPageEn() {
  const months = marketMonthlyMonths();
  const latest = latestMonth ? marketMonthlyIssue(latestMonth) : null;
  const latestSite = latestMonth ? marketMonthlySite(latestMonth) : null;

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${siteConfig.url}/` },
      { '@type': 'ListItem', position: 2, name: MONTHLY_TITLE_EN, item: `${siteConfig.url}/en/market/monthly` },
    ],
  };
  const pageJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: MONTHLY_TITLE_EN,
    description: DESCRIPTION,
    url: `${siteConfig.url}/en/market/monthly`,
    inLanguage: 'en',
    publisher: { '@type': 'Organization', name: siteConfig.organization.name, url: siteConfig.organization.url },
    isAccessibleForFree: true,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(pageJsonLd) }} />
      <SiteHeader />
      <main className="section" lang="en">
        <div className="section-inner" style={{ maxWidth: 960 }}>
          <p className="article-breadcrumb">
            <Link href="/">Home</Link> / {MONTHLY_TITLE_EN}
            <span style={{ float: 'right' }}>
              <Link href="/market/monthly" hrefLang="ja" lang="ja">
                日本語
              </Link>
            </span>
          </p>
          <div className="section-label">Spot market · Monthly</div>
          <h1 className="section-title" style={{ marginBottom: 12 }}>
            {MONTHLY_TITLE_EN}
          </h1>
          <p className="mw-page-lead">
            A monthly summary of JEPX spot prices. Each issue shows, in the same format every month, the monthly averages for the system price and the 9 areas and the intraday spread from a battery storage point of view. Figures are calculated by this site from JEPX published values. The rest of this site is in Japanese.
          </p>
          {/* 月報の名前の便（2026-12-14）: 前の名前で探す人のための 1 行 */}
          <p className="mw-small" style={{ marginBottom: 24 }}>Formerly “Battery Storage Market Monthly”. The issue URLs are unchanged.</p>

          {latest && latestMonth ? (
            <>
              <h2 className="mw-issue-title">
                Latest issue: {ymEn(latestMonth)} deliveries
                <span className="mw-issue-permalink">
                  <Link href={`/en/market/monthly/${latestMonth}`}>Page for this issue</Link>
                </span>
              </h2>
              <MarketMonthlyIssueEn issue={latest} level={3} issueMonths={months} jaHref={`/market/monthly/${latestMonth}`} />
              {latestSite ? <MarketMonthlySiteEn site={latestSite} level={3} runDate={MARKET_MONTHLY_SITE.run_date} jaHref={`/market/monthly/${latestMonth}`} /> : null}
            </>
          ) : (
            <p className="mw-empty">There are no issues yet. An issue appears on the day after a month ends, once prices for all days of the month are available.</p>
          )}

          {months.length > 0 ? (
            <section className="mw-section">
              <h2 className="mw-h">All issues</h2>
              <ul className="mw-back-list">
                {months.map((m) => {
                  const issue = marketMonthlyIssue(m);
                  return (
                    <li key={m}>
                      <Link href={`/en/market/monthly/${m}`}>{issueLabelEn(m)}</Link>
                      {issue ? <span className="mw-back-meta">System price average {fmt2(issue.report.system.spot)} JPY/kWh</span> : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          <MarketMonthlyReadingEn />
          <MarketMonthlySourceEn noticeLines={MARKET_MONTHLY.notice_lines} runDate={MARKET_MONTHLY.run_date} />
          <MarketMonthlyRelatedEn jaHref="/market/monthly" />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

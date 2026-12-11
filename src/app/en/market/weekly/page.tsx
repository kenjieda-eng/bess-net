/**
 * /en/market/weekly — JEPX 週次マーケットメモの英語版の入口（最新号と、これまでの号の一覧）（英語版の便・2026-12-11）
 *
 * - 日本語版（/market/weekly）と同じ生成物（src/lib/generated/market-weekly.json）を読む。数字は同じ。SSR で外部を読まない（鉄則 #2）。
 * - 英語の文は src/lib/market-weekly-en.ts の定型（翻訳しない・理由と見通しは書かない）。
 * - 日本語版と英語版は hreflang で結ぶ（alternates.languages）。
 */
import Link from 'next/link';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { MarketWeeklyIssueEn, MarketWeeklyReadingEn, MarketWeeklyRelatedEn, MarketWeeklySourceEn } from '@/components/MarketWeeklyEn';
import { MARKET_WEEKLY, marketWeeklyIssue, marketWeeklyWeeks } from '@/lib/market-weekly-data';
import { fmt2 } from '@/lib/market-weekly';
import { weekRangeEn } from '@/lib/market-weekly-en';
import { siteConfig } from '@/lib/site-config';

const TITLE = 'JEPX Weekly Market Memo | Spot prices by area and intraday spreads';
const latestMonday = marketWeeklyWeeks()[0] ?? null;
const DESCRIPTION =
  'A weekly summary of Japan Electric Power Exchange (JEPX) spot prices for each Monday-to-Sunday delivery week: averages for the 9 areas and the system price, and intraday spreads from a battery storage point of view. Figures are calculated by this site from JEPX published values.' +
  (latestMonday ? ` Latest issue: delivery week ${weekRangeEn(latestMonday)}.` : '');

// 題名の後ろは英語のサイト名（全体の template「| 蓄電所ネット」の代わり）。X のカードも英語の題名と説明にする
export const metadata: Metadata = {
  title: { absolute: `${TITLE} | ${siteConfig.nameEn}` },
  description: DESCRIPTION,
  alternates: { canonical: '/en/market/weekly', languages: { ja: '/market/weekly', en: '/en/market/weekly' } },
  openGraph: { title: TITLE, description: DESCRIPTION, type: 'website', locale: 'en_US', siteName: siteConfig.nameEn, url: `${siteConfig.url}/en/market/weekly`, images: ['/og-image.png'] },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: ['/og-image.png'] },
};

export default function MarketWeeklyHubPageEn() {
  const weeks = marketWeeklyWeeks();
  const latest = latestMonday ? marketWeeklyIssue(latestMonday) : null;

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${siteConfig.url}/` },
      { '@type': 'ListItem', position: 2, name: 'JEPX Weekly Market Memo', item: `${siteConfig.url}/en/market/weekly` },
    ],
  };
  const pageJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'JEPX Weekly Market Memo',
    description: DESCRIPTION,
    url: `${siteConfig.url}/en/market/weekly`,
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
            <Link href="/">Home</Link> / JEPX Weekly Market Memo
            <span style={{ float: 'right' }}>
              <Link href="/market/weekly" hrefLang="ja" lang="ja">
                日本語
              </Link>
            </span>
          </p>
          <div className="section-label">Spot market · Weekly</div>
          <h1 className="section-title" style={{ marginBottom: 12 }}>
            JEPX Weekly Market Memo
          </h1>
          <p className="mw-page-lead">
            A weekly summary of Japan Electric Power Exchange (JEPX) spot prices for each Monday-to-Sunday delivery week. It shows the averages for the 9 areas and the system price, and the intraday spread (the price difference between the expensive and cheap hours of a day) from a battery storage point of view, in the same format every week. Figures are calculated by this site from JEPX published values. The rest of this site is in Japanese.
          </p>

          {latest && latestMonday ? (
            <>
              <h2 className="mw-issue-title">
                Latest issue: delivery week {weekRangeEn(latestMonday)}
                <span className="mw-issue-permalink">
                  <Link href={`/en/market/weekly/${latestMonday}`}>Page for this issue</Link>
                </span>
              </h2>
              <MarketWeeklyIssueEn issue={latest} level={3} issueWeeks={weeks} />
            </>
          ) : (
            <p className="mw-empty">There are no issues yet. The first issue appears once 7 days (Monday to Sunday) of prices are available.</p>
          )}

          {weeks.length > 0 ? (
            <section className="mw-section">
              <h2 className="mw-h">All issues</h2>
              <ul className="mw-back-list">
                {weeks.map((m) => {
                  const issue = marketWeeklyIssue(m);
                  return (
                    <li key={m}>
                      <Link href={`/en/market/weekly/${m}`}>{weekRangeEn(m)}</Link>
                      {issue ? <span className="mw-back-meta">System price weekly average {fmt2(issue.report.system.spot)} JPY/kWh</span> : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          <MarketWeeklyReadingEn />
          <MarketWeeklySourceEn noticeLines={MARKET_WEEKLY.notice_lines} weatherNoticeLines={MARKET_WEEKLY.weather_notice_lines ?? []} runDate={MARKET_WEEKLY.run_date} />
          <MarketWeeklyRelatedEn jaHref="/market/weekly" />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

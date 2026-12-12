/**
 * /en/market/monthly/[month] — 蓄電所マーケット月報の英語版の 1 号（[month] は受渡の月・YYYY-MM）（英語版の 3 本目・2026-12-12）
 *
 * - 号は日本語版と同じ生成物にある月だけ。dynamicParams=false で、無い月は 404（日本語版と同じ）。
 * - 静的なページ。数字はビルドのたびに生成物から読み直す。SSR で外部を読まない（鉄則 #2）。
 * - 日本語版の号（/market/monthly/[month]）と hreflang で結ぶ。
 */
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { MarketMonthlyIssueEn, MarketMonthlyReadingEn, MarketMonthlyRelatedEn, MarketMonthlySiteEn, MarketMonthlySourceEn } from '@/components/MarketMonthlyEn';
import { MARKET_MONTHLY, MARKET_MONTHLY_SITE, marketMonthlyIssue, marketMonthlyMonths, marketMonthlySite } from '@/lib/market-monthly-data';
import { fmt2 } from '@/lib/market-weekly';
import type { MarketMonthlyIssueData } from '@/lib/market-monthly';
import { WEEKLY_AREA_LABEL_EN, areasEn, ymEn, ymdEn } from '@/lib/market-weekly-en';
import { MONTHLY_TITLE_EN, issueLabelEn, monthHeadlineEn } from '@/lib/market-monthly-en';
import { siteConfig } from '@/lib/site-config';

export const dynamicParams = false;

export function generateStaticParams(): { month: string }[] {
  return marketMonthlyMonths().map((month) => ({ month }));
}

/** 題名。後ろ半分は代表値と前の月との差（数字は号の表の値） */
function titleOf(month: string, issue: MarketMonthlyIssueData): string {
  return `${MONTHLY_TITLE_EN}, ${issueLabelEn(month)} | JEPX ${monthHeadlineEn(issue.report.system)}`;
}

/** 説明文。数字は号の表の値だけ（生成物から） */
function descriptionOf(month: string, issue: MarketMonthlyIssueData): string {
  const r = issue.report;
  const top = r.top8Rank.find((x) => x.top8 !== null);
  return (
    `JEPX spot prices for deliveries in ${ymEn(month)}. The system price averaged ${fmt2(r.system.spot)} JPY/kWh; ` +
    `by area, from ${areasEn(r.lowestAreas)} ${fmt2(r.lowest.spot)} JPY to ${areasEn(r.highestAreas)} ${fmt2(r.highest.spot)} JPY.` +
    (top ? ` The 4-hour spread was largest in ${WEEKLY_AREA_LABEL_EN[top.area]} at ${fmt2(top.top8)} JPY.` : '') +
    ' Figures are calculated by this site from JEPX published values.'
  );
}

export function generateMetadata({ params }: { params: { month: string } }): Metadata {
  const issue = marketMonthlyIssue(params.month);
  if (!issue) return {};
  const title = titleOf(params.month, issue);
  const description = descriptionOf(params.month, issue);
  // 題名の後ろは英語のサイト名（全体の template「| 蓄電所ネット」の代わり）。X のカードも英語の題名と説明にする
  return {
    title: { absolute: `${title} | ${siteConfig.nameEn}` },
    description,
    alternates: {
      canonical: `/en/market/monthly/${params.month}`,
      languages: { ja: `/market/monthly/${params.month}`, en: `/en/market/monthly/${params.month}` },
    },
    openGraph: { title, description, type: 'article', locale: 'en_US', siteName: siteConfig.nameEn, url: `${siteConfig.url}/en/market/monthly/${params.month}`, images: ['/og-image.png'] },
    twitter: { card: 'summary_large_image', title, description, images: ['/og-image.png'] },
  };
}

export default function MarketMonthlyIssuePageEn({ params }: { params: { month: string } }) {
  const { month } = params;
  const issue = marketMonthlyIssue(month);
  if (!issue) notFound();
  const site = marketMonthlySite(month);

  const months = marketMonthlyMonths(); // 新しい順
  const idx = months.indexOf(month);
  const newer = idx > 0 ? months[idx - 1] : null;
  const older = idx >= 0 && idx < months.length - 1 ? months[idx + 1] : null;
  const label = issueLabelEn(month);
  const url = `${siteConfig.url}/en/market/monthly/${month}`;
  const jaHref = `/market/monthly/${month}`;

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${siteConfig.url}/` },
      { '@type': 'ListItem', position: 2, name: MONTHLY_TITLE_EN, item: `${siteConfig.url}/en/market/monthly` },
      { '@type': 'ListItem', position: 3, name: label, item: url },
    ],
  };
  const pageJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: `${MONTHLY_TITLE_EN}, ${label}`,
    description: descriptionOf(month, issue),
    url,
    inLanguage: 'en',
    temporalCoverage: `${issue.report.firstDay}/${issue.report.lastDay}`,
    isPartOf: { '@type': 'CollectionPage', name: MONTHLY_TITLE_EN, url: `${siteConfig.url}/en/market/monthly` },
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
            <Link href="/">Home</Link> / <Link href="/en/market/monthly">{MONTHLY_TITLE_EN}</Link> / {label}
            <span style={{ float: 'right' }}>
              <Link href={jaHref} hrefLang="ja" lang="ja">
                日本語
              </Link>
            </span>
          </p>
          <div className="section-label">Spot market · Monthly</div>
          <h1 className="section-title" style={{ marginBottom: 12 }}>
            {MONTHLY_TITLE_EN}, {label}
          </h1>
          <p className="mw-page-lead">
            JEPX spot prices for deliveries in {ymEn(month)}: the monthly averages and the intraday spread from a battery storage point of view. Figures are calculated by this site from JEPX published values.
          </p>

          <MarketMonthlyIssueEn issue={issue} level={2} issueMonths={months} jaHref={jaHref} />
          {site ? <MarketMonthlySiteEn site={site} level={2} runDate={MARKET_MONTHLY_SITE.run_date} jaHref={jaHref} /> : null}

          <nav className="mw-issue-nav" aria-label="Previous and next issues">
            {older ? (
              <Link href={`/en/market/monthly/${older}`} className="mw-issue-nav-link">
                ← Previous issue ({ymEn(older)})
              </Link>
            ) : (
              <span />
            )}
            <Link href="/en/market/monthly" className="mw-issue-nav-link">
              All issues
            </Link>
            {newer ? (
              <Link href={`/en/market/monthly/${newer}`} className="mw-issue-nav-link">
                Next issue ({ymEn(newer)}) →
              </Link>
            ) : (
              <span />
            )}
          </nav>

          <MarketMonthlyReadingEn />
          <MarketMonthlySourceEn noticeLines={MARKET_MONTHLY.notice_lines} runDate={MARKET_MONTHLY.run_date} />
          <section className="mw-section">
            <h2 className="mw-h">How to cite</h2>
            <p className="mw-source-line">
              {siteConfig.nameEn} (bess-net.jp), &quot;{MONTHLY_TITLE_EN}, {label}&quot;, {url} (compiled on {ymdEn(MARKET_MONTHLY.run_date)}).
            </p>
          </section>
          <MarketMonthlyRelatedEn jaHref={jaHref} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

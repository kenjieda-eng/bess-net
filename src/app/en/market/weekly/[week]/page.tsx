/**
 * /en/market/weekly/[week] — JEPX 週次マーケットメモの英語版の 1 号（[week] は受渡日の月曜・YYYY-MM-DD）（英語版の便・2026-12-11）
 *
 * - 号は日本語版と同じ生成物にある週だけ。dynamicParams=false で、無い週は 404（日本語版と同じ）。
 * - 静的なページ（revalidate なし）。数字はビルドのたびに生成物から読み直す。SSR で外部を読まない（鉄則 #2）。
 * - 日本語版の号（/market/weekly/[week]）と hreflang で結ぶ。
 */
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { MarketWeeklyIssueEn, MarketWeeklyReadingEn, MarketWeeklyRelatedEn, MarketWeeklySourceEn } from '@/components/MarketWeeklyEn';
import { MARKET_WEEKLY, marketWeeklyIssue, marketWeeklyWeeks } from '@/lib/market-weekly-data';
import { fmt2, type MarketWeeklyIssueData } from '@/lib/market-weekly';
import { areasEn, systemHeadlineEn, weekRangeEn, ymdEn } from '@/lib/market-weekly-en';
import { siteConfig } from '@/lib/site-config';

export const dynamicParams = false;

export function generateStaticParams(): { week: string }[] {
  return marketWeeklyWeeks().map((week) => ({ week }));
}

/** 題名。後ろ半分は代表値と前の週との差（数字は号の表の値） */
function titleOf(week: string, issue: MarketWeeklyIssueData): string {
  return `JEPX Weekly Market Memo, ${weekRangeEn(week)} | ${systemHeadlineEn(issue.report.system)}`;
}

/** 説明文。数字は号の表の値だけ（生成物から） */
function descriptionOf(week: string, issue: MarketWeeklyIssueData): string {
  const w = issue.report;
  const top = w.top8Rank.find((r) => r.top8 !== null);
  return (
    `JEPX spot prices for the delivery week ${weekRangeEn(week)}. The system price averaged ${fmt2(w.system.spot)} JPY/kWh; ` +
    `by area, from ${areasEn(w.lowestAreas)} ${fmt2(w.lowest.spot)} JPY to ${areasEn(w.highestAreas)} ${fmt2(w.highest.spot)} JPY.` +
    (top ? ` The 4-hour spread was largest in ${areasEn(top.label)} at ${fmt2(top.top8)} JPY.` : '') +
    ' Figures are calculated by this site from JEPX published values.'
  );
}

export function generateMetadata({ params }: { params: { week: string } }): Metadata {
  const issue = marketWeeklyIssue(params.week);
  if (!issue) return {};
  const title = titleOf(params.week, issue);
  const description = descriptionOf(params.week, issue);
  // 題名の後ろは英語のサイト名（全体の template「| 蓄電所ネット」の代わり）。X のカードも英語の題名と説明にする
  return {
    title: { absolute: `${title} | ${siteConfig.nameEn}` },
    description,
    alternates: {
      canonical: `/en/market/weekly/${params.week}`,
      languages: { ja: `/market/weekly/${params.week}`, en: `/en/market/weekly/${params.week}` },
    },
    openGraph: {
      title,
      description,
      type: 'article',
      locale: 'en_US',
      siteName: siteConfig.nameEn,
      url: `${siteConfig.url}/en/market/weekly/${params.week}`,
      images: ['/og-image.png'],
    },
    twitter: { card: 'summary_large_image', title, description, images: ['/og-image.png'] },
  };
}

export default function MarketWeeklyIssuePageEn({ params }: { params: { week: string } }) {
  const { week } = params;
  const issue = marketWeeklyIssue(week);
  if (!issue) notFound();

  const weeks = marketWeeklyWeeks(); // 新しい順
  const idx = weeks.indexOf(week);
  const newer = idx > 0 ? weeks[idx - 1] : null;
  const older = idx >= 0 && idx < weeks.length - 1 ? weeks[idx + 1] : null;
  const range = weekRangeEn(week);
  const url = `${siteConfig.url}/en/market/weekly/${week}`;

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${siteConfig.url}/` },
      { '@type': 'ListItem', position: 2, name: 'JEPX Weekly Market Memo', item: `${siteConfig.url}/en/market/weekly` },
      { '@type': 'ListItem', position: 3, name: range, item: url },
    ],
  };
  const pageJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: `JEPX Weekly Market Memo, ${range}`,
    description: descriptionOf(week, issue),
    url,
    inLanguage: 'en',
    temporalCoverage: `${issue.report.monday}/${issue.report.sunday}`,
    isPartOf: { '@type': 'CollectionPage', name: 'JEPX Weekly Market Memo', url: `${siteConfig.url}/en/market/weekly` },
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
            <Link href="/">Home</Link> / <Link href="/en/market/weekly">JEPX Weekly Market Memo</Link> / {range}
            <span style={{ float: 'right' }}>
              <Link href={`/market/weekly/${week}`} hrefLang="ja" lang="ja">
                日本語
              </Link>
            </span>
          </p>
          <div className="section-label">Spot market · Weekly</div>
          <h1 className="section-title" style={{ marginBottom: 12 }}>
            JEPX Weekly Market Memo, {range}
          </h1>
          <p className="mw-page-lead">
            JEPX spot prices for the delivery week {range} (Monday to Sunday): averages by area and the intraday spread from a battery storage point of view. Figures are calculated by this site from JEPX published values.
          </p>

          <MarketWeeklyIssueEn issue={issue} level={2} issueWeeks={weeks} />

          <nav className="mw-issue-nav" aria-label="Previous and next issues">
            {older ? (
              <Link href={`/en/market/weekly/${older}`} className="mw-issue-nav-link">
                ← Previous issue ({weekRangeEn(older)})
              </Link>
            ) : (
              <span />
            )}
            <Link href="/en/market/weekly" className="mw-issue-nav-link">
              All issues
            </Link>
            {newer ? (
              <Link href={`/en/market/weekly/${newer}`} className="mw-issue-nav-link">
                Next issue ({weekRangeEn(newer)}) →
              </Link>
            ) : (
              <span />
            )}
          </nav>

          <MarketWeeklyReadingEn />
          <MarketWeeklySourceEn noticeLines={MARKET_WEEKLY.notice_lines} weatherNoticeLines={MARKET_WEEKLY.weather_notice_lines ?? []} runDate={MARKET_WEEKLY.run_date} />
          <section className="mw-section">
            <h2 className="mw-h">How to cite</h2>
            <p className="mw-source-line">
              {siteConfig.nameEn} (bess-net.jp), &quot;JEPX Weekly Market Memo, {range}&quot;, {url} (compiled on {ymdEn(MARKET_WEEKLY.run_date)}).
            </p>
          </section>
          <MarketWeeklyRelatedEn jaHref={`/market/weekly/${week}`} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

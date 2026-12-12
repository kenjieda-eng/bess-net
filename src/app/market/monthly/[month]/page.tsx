/**
 * /market/monthly/[month] — 蓄電所マーケット月報の 1 号（[month] は受渡日の月・YYYY-MM）（2026-12-06 のチーム議論 §0 結論 3・月報の便）
 *
 * - 号は prebuild の生成物（src/lib/generated/market-monthly.json）にある月だけ。dynamicParams=false で、無い月は 404。
 * - 静的なページ（revalidate なし）。数字はビルドのたびに生成物から読み直す。SSR で外部を読まない（鉄則 #2）。
 */
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { MarketMonthlyIssue, MarketMonthlyReading, MarketMonthlyRelated, MarketMonthlySite, MarketMonthlySource } from '@/components/MarketMonthly';
import { MARKET_MONTHLY, MARKET_MONTHLY_SITE, marketMonthlyIssue, marketMonthlyMonths, marketMonthlySite } from '@/lib/market-monthly-data';
import { issueLabel, monthLabel, type MarketMonthlyIssueData } from '@/lib/market-monthly';
import { fmt2, systemHeadline } from '@/lib/market-weekly';
import { siteConfig } from '@/lib/site-config';
// データと計算方法の便（2026-12-08）: 引用の書き方の 1 行とコピーのボタン
import CiteThisPage from '@/components/CiteThisPage';

export const dynamicParams = false;

export function generateStaticParams(): { month: string }[] {
  return marketMonthlyMonths().map((month) => ({ month }));
}

/** 題名。後ろ半分は代表値と前の月との差（市場のページの直しの便 2026-12-08・数字は号の表の値） */
function titleOf(month: string, issue: MarketMonthlyIssueData): string {
  return `蓄電所マーケット月報 ${issueLabel(month)}｜JEPX ${systemHeadline(issue.report.system, '前の月')}`;
}

/** 説明文。数字は号の表の値だけ（生成物から） */
function descriptionOf(month: string, issue: MarketMonthlyIssueData): string {
  const r = issue.report;
  const top = r.top8Rank.find((x) => x.top8 !== null);
  return (
    `${monthLabel(month)}の受渡分の JEPX スポット価格。システムプライスの月平均は ${fmt2(r.system.spot)} 円/kWh、` +
    `エリア別は${r.highestAreas.join('・')} ${fmt2(r.highest.spot)} 円〜${r.lowestAreas.join('・')} ${fmt2(r.lowest.spot)} 円。` +
    (top ? `4 時間ぶんの値差は${top.label}の ${fmt2(top.top8)} 円が最も大きい。` : '') +
    '数字は JEPX の公表値から当サイトが集計。'
  );
}

export function generateMetadata({ params }: { params: { month: string } }): Metadata {
  const issue = marketMonthlyIssue(params.month);
  if (!issue) return {};
  const title = titleOf(params.month, issue);
  const description = descriptionOf(params.month, issue);
  return {
    title,
    description,
    // 英語版の 3 本目（2026-12-12）: 英語版の同じ号と hreflang で結ぶ
    alternates: {
      canonical: `/market/monthly/${params.month}`,
      languages: { ja: `/market/monthly/${params.month}`, en: `/en/market/monthly/${params.month}` },
    },
    openGraph: { title, description, type: 'article', images: ['/og-image.png'] },
  };
}

export default function MarketMonthlyIssuePage({ params }: { params: { month: string } }) {
  const { month } = params;
  const issue = marketMonthlyIssue(month);
  if (!issue) notFound();
  const site = marketMonthlySite(month);

  const months = marketMonthlyMonths(); // 新しい順
  const idx = months.indexOf(month);
  const newer = idx > 0 ? months[idx - 1] : null;
  const older = idx >= 0 && idx < months.length - 1 ? months[idx + 1] : null;
  const label = issueLabel(month);
  const url = `${siteConfig.url}/market/monthly/${month}`;

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'トップ', item: `${siteConfig.url}/` },
      { '@type': 'ListItem', position: 2, name: '蓄電所マーケット月報', item: `${siteConfig.url}/market/monthly` },
      { '@type': 'ListItem', position: 3, name: label, item: url },
    ],
  };
  const pageJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: `蓄電所マーケット月報 ${label}`,
    description: descriptionOf(month, issue),
    url,
    temporalCoverage: `${issue.report.firstDay}/${issue.report.lastDay}`,
    isPartOf: { '@type': 'CollectionPage', name: '蓄電所マーケット月報', url: `${siteConfig.url}/market/monthly` },
    publisher: { '@type': 'Organization', name: siteConfig.organization.name, url: siteConfig.organization.url },
    isAccessibleForFree: true,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(pageJsonLd) }} />
      <SiteHeader />
      <main className="section">
        <div className="section-inner" style={{ maxWidth: 960 }}>
          <p className="article-breadcrumb">
            <Link href="/">トップ</Link> / <Link href="/market/monthly">蓄電所マーケット月報</Link> / {label}
            <span style={{ float: 'right' }}>
              <Link href={`/en/market/monthly/${month}`} hrefLang="en" lang="en">
                English
              </Link>
            </span>
          </p>
          <div className="section-label">スポット市場 · 月次</div>
          <h1 className="section-title" style={{ marginBottom: 12 }}>
            蓄電所マーケット月報 {label}
          </h1>
          <p className="mw-page-lead">
            {monthLabel(month)}の受渡分の JEPX スポット価格を、月の平均と、蓄電池の目線の値差でまとめました。数字は JEPX の公表値から当サイトが集計しています。
          </p>

          <MarketMonthlyIssue issue={issue} level={2} issueMonths={months} />
          {site ? <MarketMonthlySite site={site} level={2} runDate={MARKET_MONTHLY_SITE.run_date} /> : null}

          <nav className="mw-issue-nav" aria-label="前後の号">
            {older ? (
              <Link href={`/market/monthly/${older}`} className="mw-issue-nav-link">
                ← 前の号（{issueLabel(older)}）
              </Link>
            ) : (
              <span />
            )}
            <Link href="/market/monthly" className="mw-issue-nav-link">
              号の一覧
            </Link>
            {newer ? (
              <Link href={`/market/monthly/${newer}`} className="mw-issue-nav-link">
                次の号（{issueLabel(newer)}）→
              </Link>
            ) : (
              <span />
            )}
          </nav>

          <MarketMonthlyReading />
          <MarketMonthlySource noticeLines={MARKET_MONTHLY.notice_lines} runDate={MARKET_MONTHLY.run_date} />
          <CiteThisPage siteName={siteConfig.name} title={`蓄電所マーケット月報 ${label}`} orgName={siteConfig.organization.name} url={url} runDate={MARKET_MONTHLY.run_date} />
          <MarketMonthlyRelated />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

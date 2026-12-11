/**
 * /market/weekly/[week] — JEPX 週次マーケットメモの 1 号（[week] は受渡日の月曜・YYYY-MM-DD）（2026-12-06 のチーム議論・週次メモの便）
 *
 * - 号は prebuild の生成物（src/lib/generated/market-weekly.json）にある週だけ。dynamicParams=false で、無い週は 404。
 * - 静的なページ（revalidate なし）。数字はビルドのたびに生成物から読み直す。SSR で外部を読まない（鉄則 #2）。
 */
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { MarketWeeklyIssue, MarketWeeklyReading, MarketWeeklyRelated, MarketWeeklySource } from '@/components/MarketWeekly';
import { MARKET_WEEKLY, marketWeeklyIssue, marketWeeklyWeeks } from '@/lib/market-weekly-data';
import { fmt2, systemHeadline, weekRangeLabel, type MarketWeeklyIssueData } from '@/lib/market-weekly';
import { siteConfig } from '@/lib/site-config';
// データと計算方法の便（2026-12-08）: 引用の書き方の 1 行とコピーのボタン
import CiteThisPage from '@/components/CiteThisPage';

export const dynamicParams = false;

export function generateStaticParams(): { week: string }[] {
  return marketWeeklyWeeks().map((week) => ({ week }));
}

/** 題名。後ろ半分は代表値と前の週との差（市場のページの直しの便 2026-12-08・数字は号の表の値） */
function titleOf(week: string, issue: MarketWeeklyIssueData): string {
  return `JEPX 週次マーケットメモ ${weekRangeLabel(week)}｜${systemHeadline(issue.report.system, '前の週')}`;
}

/** 説明文。数字は号の表の値だけ（生成物から） */
function descriptionOf(week: string, issue: MarketWeeklyIssueData): string {
  const w = issue.report;
  const top = w.top8Rank.find((r) => r.top8 !== null);
  return (
    `${weekRangeLabel(week)}の受渡分の JEPX スポット価格。システムプライスの週平均は ${fmt2(w.system.spot)} 円/kWh、` +
    `エリア別は${w.highestAreas.join('・')} ${fmt2(w.highest.spot)} 円〜${w.lowestAreas.join('・')} ${fmt2(w.lowest.spot)} 円。` +
    (top ? `4 時間ぶんの値差は${top.label}の ${fmt2(top.top8)} 円が最も大きい。` : '') +
    '数字は JEPX の公表値から当サイトが集計。'
  );
}

export function generateMetadata({ params }: { params: { week: string } }): Metadata {
  const issue = marketWeeklyIssue(params.week);
  if (!issue) return {};
  const title = titleOf(params.week, issue);
  const description = descriptionOf(params.week, issue);
  return {
    title,
    description,
    // 英語版の便（2026-12-11）: 英語版の号と hreflang で結ぶ
    alternates: { canonical: `/market/weekly/${params.week}`, languages: { ja: `/market/weekly/${params.week}`, en: `/en/market/weekly/${params.week}` } },
    openGraph: { title, description, type: 'article', images: ['/og-image.png'] },
  };
}

export default function MarketWeeklyIssuePage({ params }: { params: { week: string } }) {
  const { week } = params;
  const issue = marketWeeklyIssue(week);
  if (!issue) notFound();

  const weeks = marketWeeklyWeeks(); // 新しい順
  const idx = weeks.indexOf(week);
  const newer = idx > 0 ? weeks[idx - 1] : null;
  const older = idx >= 0 && idx < weeks.length - 1 ? weeks[idx + 1] : null;
  const range = weekRangeLabel(week);
  const url = `${siteConfig.url}/market/weekly/${week}`;

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'トップ', item: `${siteConfig.url}/` },
      { '@type': 'ListItem', position: 2, name: 'JEPX 週次マーケットメモ', item: `${siteConfig.url}/market/weekly` },
      { '@type': 'ListItem', position: 3, name: range, item: url },
    ],
  };
  const pageJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: `JEPX 週次マーケットメモ ${range}`,
    description: descriptionOf(week, issue),
    url,
    temporalCoverage: `${issue.report.monday}/${issue.report.sunday}`,
    isPartOf: { '@type': 'CollectionPage', name: 'JEPX 週次マーケットメモ', url: `${siteConfig.url}/market/weekly` },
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
            <Link href="/">トップ</Link> / <Link href="/market/weekly">JEPX 週次マーケットメモ</Link> / {range}
            <span style={{ float: 'right' }}>
              <Link href={`/en/market/weekly/${week}`} hrefLang="en" lang="en">
                English
              </Link>
            </span>
          </p>
          <div className="section-label">スポット市場 · 週次</div>
          <h1 className="section-title" style={{ marginBottom: 12 }}>
            JEPX 週次マーケットメモ {range}
          </h1>
          <p className="mw-page-lead">
            {range}（月曜〜日曜）の受渡分の JEPX スポット価格を、エリア別の平均と、蓄電池の目線の値差でまとめました。数字は JEPX の公表値から当サイトが集計しています。
          </p>

          <MarketWeeklyIssue issue={issue} level={2} issueWeeks={weeks} />

          <nav className="mw-issue-nav" aria-label="前後の号">
            {older ? (
              <Link href={`/market/weekly/${older}`} className="mw-issue-nav-link">
                ← 前の号（{weekRangeLabel(older)}）
              </Link>
            ) : (
              <span />
            )}
            <Link href="/market/weekly" className="mw-issue-nav-link">
              号の一覧
            </Link>
            {newer ? (
              <Link href={`/market/weekly/${newer}`} className="mw-issue-nav-link">
                次の号（{weekRangeLabel(newer)}）→
              </Link>
            ) : (
              <span />
            )}
          </nav>

          <MarketWeeklyReading />
          <MarketWeeklySource noticeLines={MARKET_WEEKLY.notice_lines} weatherNoticeLines={MARKET_WEEKLY.weather_notice_lines ?? []} runDate={MARKET_WEEKLY.run_date} />
          <CiteThisPage siteName={siteConfig.name} title={`JEPX 週次マーケットメモ ${range}`} orgName={siteConfig.organization.name} url={url} runDate={MARKET_WEEKLY.run_date} />
          <MarketWeeklyRelated />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

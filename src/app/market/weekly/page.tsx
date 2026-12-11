/**
 * /market/weekly — JEPX 週次マーケットメモの入口（最新号と、これまでの号の一覧）（2026-12-06 のチーム議論・週次メモの便）
 *
 * - 数字は prebuild の生成物（src/lib/generated/market-weekly.json）だけを読む。SSR で外部を読まない（鉄則 #2）。
 * - 静的なページ（revalidate なし）。毎朝の再ビルドで作り直され、7 日ぶんの値がそろった週の号が自動で増える。
 * - 号が 1 本も無いとき（始めたばかり・データが遅れている）は、その旨だけを出す。
 */
import Link from 'next/link';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { MarketWeeklyIssue, MarketWeeklyReading, MarketWeeklyRelated, MarketWeeklySource } from '@/components/MarketWeekly';
import { MARKET_WEEKLY, marketWeeklyIssue, marketWeeklyWeeks } from '@/lib/market-weekly-data';
import { fmt2, weekRangeLabel } from '@/lib/market-weekly';
import { siteConfig } from '@/lib/site-config';

const TITLE = 'JEPX 週次マーケットメモ｜スポット価格のエリア別の平均と値差';
const latestMonday = marketWeeklyWeeks()[0] ?? null;
const DESCRIPTION =
  'JEPX スポット市場の価格を、月曜から日曜の受渡分ごとに、9 エリアとシステムプライスの平均と、蓄電池の目線の値差（1 日の中の高い時間と安い時間の価格の差）でまとめます。数字は JEPX の公表値から当サイトが集計。' +
  (latestMonday ? `最新号は ${weekRangeLabel(latestMonday)}の受渡分。` : '');

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  // 英語版の便（2026-12-11）: 英語版（/en/market/weekly）と hreflang で結ぶ
  alternates: { canonical: '/market/weekly', languages: { ja: '/market/weekly', en: '/en/market/weekly' } },
  openGraph: { title: TITLE, description: DESCRIPTION, type: 'website', images: ['/og-image.png'] },
};

export default function MarketWeeklyHubPage() {
  const weeks = marketWeeklyWeeks();
  const latest = latestMonday ? marketWeeklyIssue(latestMonday) : null;

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'トップ', item: `${siteConfig.url}/` },
      { '@type': 'ListItem', position: 2, name: 'JEPX 週次マーケットメモ', item: `${siteConfig.url}/market/weekly` },
    ],
  };
  const pageJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'JEPX 週次マーケットメモ',
    description: DESCRIPTION,
    url: `${siteConfig.url}/market/weekly`,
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
            <Link href="/">トップ</Link> / JEPX 週次マーケットメモ
            <span style={{ float: 'right' }}>
              <Link href="/en/market/weekly" hrefLang="en" lang="en">
                English
              </Link>
            </span>
          </p>
          <div className="section-label">スポット市場 · 週次</div>
          <h1 className="section-title" style={{ marginBottom: 12 }}>
            JEPX 週次マーケットメモ
          </h1>
          <p className="mw-page-lead">
            JEPX スポット市場の価格を、月曜から日曜の受渡分ごとにまとめます。9 エリアとシステムプライスの平均と、蓄電池の目線の値差（1 日の中の高い時間と安い時間の価格の差）を、同じ形で並べます。数字は JEPX の公表値から当サイトが集計しています。
          </p>

          {latest && latestMonday ? (
            <>
              <h2 className="mw-issue-title">
                最新号: {weekRangeLabel(latestMonday)}の受渡分
                <span className="mw-issue-permalink">
                  <Link href={`/market/weekly/${latestMonday}`}>この号のページ</Link>
                </span>
              </h2>
              <MarketWeeklyIssue issue={latest} level={3} issueWeeks={weeks} />
            </>
          ) : (
            <p className="mw-empty">号はまだありません。月曜から日曜の 7 日ぶんの値がそろうと、最初の号が出ます。</p>
          )}

          {weeks.length > 0 ? (
            <section className="mw-section">
              <h2 className="mw-h">これまでの号</h2>
              <ul className="mw-back-list">
                {weeks.map((m) => {
                  const issue = marketWeeklyIssue(m);
                  return (
                    <li key={m}>
                      <Link href={`/market/weekly/${m}`}>{weekRangeLabel(m)}</Link>
                      {issue ? <span className="mw-back-meta">システムプライスの週平均 {fmt2(issue.report.system.spot)} 円/kWh</span> : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          <MarketWeeklyReading />
          <MarketWeeklySource noticeLines={MARKET_WEEKLY.notice_lines} weatherNoticeLines={MARKET_WEEKLY.weather_notice_lines ?? []} runDate={MARKET_WEEKLY.run_date} />
          <MarketWeeklyRelated />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

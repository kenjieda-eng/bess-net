/**
 * /market/monthly — 蓄電所マーケット月報の入口（最新号と、これまでの号の一覧）（2026-12-06 のチーム議論 §0 結論 3・月報の便）
 *
 * - 数字は prebuild の生成物（src/lib/generated/market-monthly.json）だけを読む。SSR で外部を読まない（鉄則 #2）。
 * - 静的なページ（revalidate なし）。毎朝の再ビルドで作り直され、月が終わった次の日に、その月の号が自動で増える。
 * - 号が 1 本も無いとき（データが遅れている）は、その旨だけを出す。
 */
import Link from 'next/link';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { MarketMonthlyIssue, MarketMonthlyReading, MarketMonthlyRelated, MarketMonthlySite, MarketMonthlySource } from '@/components/MarketMonthly';
import { MARKET_MONTHLY, MARKET_MONTHLY_SITE, marketMonthlyIssue, marketMonthlyMonths, marketMonthlySite } from '@/lib/market-monthly-data';
import { issueLabel, monthLabel } from '@/lib/market-monthly';
import { fmt2 } from '@/lib/market-weekly';
import { siteConfig } from '@/lib/site-config';

const TITLE = '蓄電所ネット月報｜JEPX スポット価格の月ごとのまとめ';
const latestMonth = marketMonthlyMonths()[0] ?? null;
const DESCRIPTION =
  'JEPX スポット市場の価格を、月ごとに、9 エリアとシステムプライスの平均と、蓄電池の目線の値差（1 日の中の高い時間と安い時間の価格の差）でまとめます。数字は JEPX の公表値から当サイトが集計。' +
  (latestMonth ? `最新号は${issueLabel(latestMonth)}。` : '');

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  // 英語版の 3 本目（2026-12-12）: 英語版（/en/market/monthly）と hreflang で結ぶ
  alternates: { canonical: '/market/monthly', languages: { ja: '/market/monthly', en: '/en/market/monthly' } },
  openGraph: { title: TITLE, description: DESCRIPTION, type: 'website', images: ['/og-image.png'] },
};

export default function MarketMonthlyHubPage() {
  const months = marketMonthlyMonths();
  const latest = latestMonth ? marketMonthlyIssue(latestMonth) : null;
  const latestSite = latestMonth ? marketMonthlySite(latestMonth) : null;

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'トップ', item: `${siteConfig.url}/` },
      { '@type': 'ListItem', position: 2, name: '蓄電所ネット月報', item: `${siteConfig.url}/market/monthly` },
    ],
  };
  const pageJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: '蓄電所ネット月報',
    description: DESCRIPTION,
    url: `${siteConfig.url}/market/monthly`,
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
            <Link href="/">トップ</Link> / 蓄電所ネット月報
            <span style={{ float: 'right' }}>
              <Link href="/en/market/monthly" hrefLang="en" lang="en">
                English
              </Link>
            </span>
          </p>
          <div className="section-label">スポット市場 · 月次</div>
          <h1 className="section-title" style={{ marginBottom: 12 }}>
            蓄電所ネット月報
          </h1>
          <p className="mw-page-lead">
            JEPX スポット市場の価格を、月ごとにまとめます。9 エリアとシステムプライスの月平均と、蓄電池の目線の値差（1 日の中の高い時間と安い時間の価格の差）を、毎月同じ形で並べます。数字は JEPX の公表値から当サイトが集計しています。
          </p>
          {/* 月報の名前の便（2026-12-14）: 前の名前で探す人のための 1 行 */}
          <p className="mw-small" style={{ marginBottom: 24 }}>「蓄電所マーケット月報」から名前を変えました（号の URL は前と同じです）。</p>

          {latest && latestMonth ? (
            <>
              <h2 className="mw-issue-title">
                最新号: {issueLabel(latestMonth)}（{monthLabel(latestMonth)}の受渡分）
                <span className="mw-issue-permalink">
                  <Link href={`/market/monthly/${latestMonth}`}>この号のページ</Link>
                </span>
              </h2>
              <MarketMonthlyIssue issue={latest} level={3} issueMonths={months} />
              {latestSite ? <MarketMonthlySite site={latestSite} level={3} runDate={MARKET_MONTHLY_SITE.run_date} /> : null}
            </>
          ) : (
            <p className="mw-empty">号はまだありません。月の全部の日の値がそろうと、月が終わった次の日に号が出ます。</p>
          )}

          {months.length > 0 ? (
            <section className="mw-section">
              <h2 className="mw-h">これまでの号</h2>
              <ul className="mw-back-list">
                {months.map((m) => {
                  const issue = marketMonthlyIssue(m);
                  return (
                    <li key={m}>
                      <Link href={`/market/monthly/${m}`}>{issueLabel(m)}</Link>
                      {issue ? <span className="mw-back-meta">システムプライスの月平均 {fmt2(issue.report.system.spot)} 円/kWh</span> : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          <MarketMonthlyReading />
          <MarketMonthlySource noticeLines={MARKET_MONTHLY.notice_lines} runDate={MARKET_MONTHLY.run_date} />
          <MarketMonthlyRelated />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

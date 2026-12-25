// /news 一覧ページ (Server Component)
// - microCMS から業界ニュース全件取得（編集部以外）
// - クライアントの NewsBrowser でフィルタ/検索/年絞り/ソート/ページング

import Link from 'next/link';
import type { Metadata } from 'next';
import { getIndustryNews } from '@/lib/microcms';
import {
  NEWS_HUB_CATEGORIES,
  newsCountByCategory,
  newsYearList,
} from '@/lib/news-utils';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import NewsArchiveNav from '@/components/NewsArchiveNav';
import NewsBrowser from './NewsBrowser';
import { getAllExplainerLite } from '@/lib/related-cards';
import { isFreshWeekly, latestPublishedAt, WEEKLY_FRESH_DAYS } from '@/lib/news-shelves';

export const revalidate = 300;

export const metadata: Metadata = {
  title: '蓄電池業界ニュース',
  description:
    '系統用蓄電池(BESS)・低圧リソース事業の業界ニュース。新規連系・運転開始・補助金・PF組成・制度改正・市場動向・人事・海外動向まで網羅。カテゴリ・年・キーワードで絞り込み可能。',
  alternates: { canonical: '/news' },
};

export default async function NewsListPage() {
  const items = await getIndustryNews();

  // N3: 既取得 items から導出（追加fetch/新規クライアント配布なし＝負荷中立）
  const byNewest = (a: { publishedAt: string }, b: { publishedAt: string }) =>
    new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
  // ニュースのページの直し便（2026-12-25）: 上の 2 つの枠を「新しいものだけ」にする。
  //  - 今週のまとめ = slug が news-weekly- の最新 1 本。ただし、いちばん新しい記事の日から WEEKLY_FRESH_DAYS 日より前のものは出さない
  //   （12/25 の時点で 9/25 のまとめが 3 か月出たままだった。日付は「今日」ではなく記事どうしで比べる＝ページに今日の日付を焼かない）。
  //  - 「編集部の深掘り」（slug が news- の最新 5 本）は、5 月と 1 月の記事が出たままだったので、「新しい解説」（公開日の新しい 5 本）に替える。
  //    解説の一覧が取れないときは、枠ごと出さない。
  const newestAt = latestPublishedAt(items);
  const weeklyLatest = items
    .filter((n) => n.slug.startsWith('news-weekly-'))
    .sort(byNewest)[0];
  const weeklyRoundup =
    weeklyLatest && isFreshWeekly(weeklyLatest.publishedAt, newestAt, WEEKLY_FRESH_DAYS) ? weeklyLatest : undefined;
  const newExplainers = (await getAllExplainerLite())
    .filter((e) => !!e.publishedAt)
    .sort((a, b) => ((a.publishedAt || '') < (b.publishedAt || '') ? 1 : (a.publishedAt || '') > (b.publishedAt || '') ? -1 : 0))
    .slice(0, 5);
  const newestDay = newestAt
    ? new Date(newestAt).toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo', year: 'numeric', month: 'long', day: 'numeric' })
    : '';

  // カテゴリ別・年別 SSRハブへのクロスリンク導線（件数>0 のみ）
  const catCounts = newsCountByCategory(items);
  const archiveCategories = NEWS_HUB_CATEGORIES.filter(
    (c) => (catCounts[c] || 0) > 0
  ).map((c) => ({ name: c, count: catCounts[c] || 0 }));
  const archiveYears = newsYearList(items);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: '業界ニュース一覧',
    description:
      '系統用蓄電池(BESS)・低圧リソース事業の業界ニュース一覧',
    numberOfItems: items.length,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SiteHeader />
      <main className="section">
        <div className="section-inner">
          <p className="article-breadcrumb">
            <Link href="/">トップ</Link> / ニュース
          </p>
          <div className="section-label">News</div>
          <h1 className="section-title">業界ニュース</h1>
          <p className="section-description">
            系統用蓄電池(BESS)・低圧リソース事業の業界ニュースを、編集部発で発信しています。
            カテゴリ・年・キーワードで絞り込み可能です。
          </p>
          {newestDay && (
            <p className="news-latest-day" style={{ fontSize: 14, color: 'var(--color-muted)', margin: '-12px 0 20px' }}>
              いちばん新しい記事: {newestDay}
            </p>
          )}

          {items.length === 0 ? (
            <div className="empty-state">
              <p>ニュース記事はまだ準備中です。</p>
            </div>
          ) : (
            <>
              {/* N3: 今週のまとめ（予約枠・記事が無い／古いなら非表示・日付は焼かない） */}
              {weeklyRoundup && (
                <section className="page-section news-shelf">
                  <h2 className="news-shelf-title">今週のまとめ</h2>
                  <ul className="lv-invest-rows">
                    <li>
                      <Link href={`/news/${weeklyRoundup.slug}`}>{weeklyRoundup.title}</Link>
                    </li>
                  </ul>
                </section>
              )}

              {/* 新しい解説（公開日の新しい 5 本）。2026-12-25 に「編集部の深掘り」（news- の最新 5 本）から替えた */}
              {newExplainers.length > 0 && (
                <section className="page-section news-shelf">
                  <h2 className="news-shelf-title">新しい解説</h2>
                  <ul className="lv-invest-rows">
                    {newExplainers.map((e) => (
                      <li key={e.slug}>
                        <Link href={`/explainer/${e.slug}`}>{e.title}</Link>
                      </li>
                    ))}
                  </ul>
                  <p style={{ fontSize: 14, marginTop: 8 }}>
                    <Link href="/explainer">解説の一覧へ</Link>
                  </p>
                </section>
              )}

              <NewsArchiveNav
                categories={archiveCategories}
                years={archiveYears}
              />
              <NewsBrowser items={items} />
            </>
          )}

          <p className="back-link">
            <Link href="/">← トップへ戻る</Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

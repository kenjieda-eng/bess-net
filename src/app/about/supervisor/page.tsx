/**
 * 監修者について（/about/supervisor・監修の便・2026-12-20）
 *
 * 解説の「監修: 江田健二」の名前から来るページ。経歴と著書は、サイトに既にある書き方
 * （src/components/StartTrustBlock.tsx・/info の各ページ）に合わせ、足していない。
 * 当サイトとの関係（運営元の理事・RAUL の代表）は、編集方針の「関係のある会社」へつなぐ。
 * 監修した解説の一覧は src/data/explainer-supervision.json から（題名は microCMS。取れないときは slug）。
 */
import Link from 'next/link';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { siteConfig } from '@/lib/site-config';
import { getAllExplainer } from '@/lib/microcms';
import { SUPERVISOR, SUPERVISION_ITEMS, jaDate, supervisorJsonLd } from '@/lib/explainer-supervision';

export const revalidate = 600;

export const metadata: Metadata = {
  title: '監修者について',
  description: `蓄電所ネットの解説記事の監修者、${SUPERVISOR.name}（${SUPERVISOR.roles.join('／')}）の紹介と、監修の範囲。`,
  alternates: { canonical: SUPERVISOR.profilePath },
};

export default async function SupervisorPage() {
  let titles = new Map<string, string>();
  if (SUPERVISION_ITEMS.length > 0) {
    try {
      const all = await getAllExplainer();
      titles = new Map(all.map((e) => [e.slug, e.title]));
    } catch {
      // 題名が取れないときは slug で出す（一覧そのものは出す）
    }
  }
  const items = [...SUPERVISION_ITEMS].sort((a, b) => (a.checkedOn < b.checkedOn ? 1 : a.checkedOn > b.checkedOn ? -1 : a.slug.localeCompare(b.slug)));
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: `${siteConfig.url}${SUPERVISOR.profilePath}`,
    inLanguage: 'ja-JP',
    mainEntity: {
      ...supervisorJsonLd(),
      affiliation: { '@type': 'Organization', name: siteConfig.organization.name, url: siteConfig.organization.url },
    },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SiteHeader />
      <main className="page">
        <div className="page-inner">
          <p className="article-breadcrumb">
            <Link href="/">トップ</Link> / <Link href="/about">蓄電所ネットについて</Link> / 監修者について
          </p>
          <h1 className="page-title">監修者について</h1>

          <section className="page-section">
            <h2>{SUPERVISOR.name}</h2>
            <ul>
              {SUPERVISOR.roles.map((r) => (
                <li key={r}>{r}</li>
              ))}
              <li>{SUPERVISOR.books}があります。</li>
            </ul>
          </section>

          <section className="page-section">
            <h2>監修の範囲</h2>
            <p>
              解説記事を公開する前と、内容を直して出し直す前に、記事の要点（題名・最初の 2 文・主な数字とその出典・前の版から変えた点）を確認します。
              確認した記事には、題名の下に「監修: {SUPERVISOR.name}」と確認した日を出します。確認していない記事には出しません。
            </p>
            <p>
              数字と制度の記述には出典を付け、誤りが見つかったときは記事の末尾の「訂正履歴」に残します（<Link href="/editorial-policy">編集方針</Link>）。
            </p>
          </section>

          <section className="page-section">
            <h2>蓄電所ネットとの関係</h2>
            <p>
              {SUPERVISOR.name}は、蓄電所ネットの運営元（{siteConfig.organization.name}）の理事で、RAUL株式会社の代表取締役を務めています。
              詳しくは編集方針の「<Link href="/editorial-policy#related-company">関係のある会社</Link>」をご覧ください。
            </p>
          </section>

          <section className="page-section">
            <h2>監修した解説記事</h2>
            {items.length === 0 ? (
              <p>2027年1月から、監修した記事を順にここに載せます。</p>
            ) : (
              <ul>
                {items.map((i) => (
                  <li key={i.slug}>
                    <Link href={`/explainer/${i.slug}`}>{titles.get(i.slug) ?? i.slug}</Link>
                    {`（${jaDate(i.checkedOn)} 確認）`}
                  </li>
                ))}
              </ul>
            )}
          </section>

        </div>
      </main>
      <SiteFooter />
    </>
  );
}

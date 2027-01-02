// /projects/prefecture — 都道府県別の蓄電所一覧の入口（県別の蓄電所一覧便・2027-01）
//
// 47 都道府県を地方ごとに並べ、蓄電所のある県だけを県のページ（/projects/prefecture/<県>）へつなぐ。
// 件数は取得した一覧から毎回数える（文に焼き込まない）。県の決め方は /projects と同じ関数（prefOf・#119）。
import type { Metadata } from 'next';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { getAllProjects, type Project } from '@/lib/microcms';
import { LIST_EXCLUDED_PROJECT_SLUGS } from '@/lib/projects-excluded';
import { siteConfig } from '@/lib/site-config';
import { projectsPrefPagePath } from '@/lib/projects-list';
import { prefCounts, regionRows } from '@/lib/projects-pref';

export const revalidate = 600;

const TITLE = '都道府県別の蓄電所一覧（系統用蓄電池）';
const DESCRIPTION =
  '全国の蓄電所（系統用蓄電池）を都道府県別に一覧にしています。県ごとに、計画中・建設中・稼働中の蓄電所の名前・所在地・出力・容量・事業者・運転開始の時期を、公表された情報をもとに掲載しています。';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${siteConfig.url}/projects/prefecture` },
  openGraph: { title: TITLE, description: DESCRIPTION, type: 'website', images: ['/og-image.png'] },
};

export default async function ProjectsPrefectureIndexPage() {
  // microCMS が取れないときは throw（前に作ったページを出し続ける）
  const all: Project[] = (await getAllProjects()).filter((p) => !LIST_EXCLUDED_PROJECT_SLUGS.has(p.slug));
  const { counts, unplaced } = prefCounts(all);
  const regions = regionRows(counts);
  const withProjects = Object.values(counts).filter((n) => n > 0).length;

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'トップ', item: `${siteConfig.url}/` },
      { '@type': 'ListItem', position: 2, name: '蓄電所一覧', item: `${siteConfig.url}/projects` },
      { '@type': 'ListItem', position: 3, name: '都道府県別', item: `${siteConfig.url}/projects/prefecture` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <SiteHeader />
      <main className="section">
        <div className="section-inner">
          <p className="article-breadcrumb">
            <Link href="/">トップ</Link> / <Link href="/projects">蓄電所一覧</Link> / 都道府県別
          </p>

          <h1 className="page-title">都道府県別の蓄電所一覧</h1>
          <p className="page-lead" data-projects-pref-index={all.length}>
            全国の蓄電所（系統用蓄電池）{all.length}件のうち、所在地の都道府県が分かるものを、{withProjects}都道府県に分けて一覧にしています。県の名前を選ぶと、その県の蓄電所の一覧を開きます。
          </p>

          {regions.map((r) => (
            <section key={r.key} className="grid-section">
              <h2 className="grid-section-h2">{r.label}</h2>
              <ul className="grid-prefecture-grid">
                {r.prefs.map(({ pref, count }) => (
                  <li key={pref} className="grid-prefecture-cell">
                    {count > 0 ? (
                      <Link href={projectsPrefPagePath(pref)} className="grid-prefecture-link">
                        <strong>{pref}</strong>
                        <span className="grid-prefecture-count">{count} 件</span>
                      </Link>
                    ) : (
                      // 蓄電所の掲載が無い県はリンクにしない（県のページが無い）
                      <span className="grid-prefecture-link" style={{ color: 'var(--color-muted)', cursor: 'default' }} data-pref-empty={pref}>
                        <strong style={{ fontWeight: 400 }}>{pref}</strong>
                        <span className="grid-prefecture-count">掲載なし</span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}

          {unplaced > 0 && (
            <p className="grid-source-note">
              所在地の都道府県が 1 つに決まっていないもの（{unplaced}件）は、県の一覧には入れていません。
              <Link href="/projects" style={{ marginLeft: 4 }}>全国の蓄電所一覧</Link>にあります。
            </p>
          )}
          <p className="grid-source-note">
            ※ 本DBは各社プレスリリース・公開資料・電力会社の公表情報に基づき構造化したものです。最新情報は事業者の公式情報でご確認ください。
          </p>

          <section className="page-section news-shelf" style={{ marginBottom: 20 }}>
            <h2 className="news-shelf-title" style={{ fontSize: 16 }}>あわせて見る</h2>
            <ul className="lv-invest-rows">
              <li><Link href="/projects">全国の蓄電所一覧（絞り込み・並べ替え・CSV）</Link></li>
              <li><Link href="/grid/prefecture">都道府県別の変電所一覧（系統の空き容量）</Link></li>
              <li><Link href="/tracker/pf">蓄電所の追加・更新の履歴</Link></li>
            </ul>
          </section>

          <p className="back-link">
            <Link href="/projects">← 全国の蓄電所一覧へ戻る</Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

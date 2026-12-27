// /news/[slug] 詳細ページ (Server Component) - patch_v11
// 用語自動リンク・関連用語バッジ・関連事業者バッジを追加
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import CorrectionHistory from '@/components/CorrectionHistory';
import RelatedTermBadges from '@/components/RelatedTermBadges';
import RelatedOperatorBadges from '@/components/RelatedOperatorBadges';
import NewsNextStepBlock from '@/components/NewsNextStepBlock';
import {
  getNewsBySlugWithRelations,
  getIndustryNewsSlugs,
  getLinkableTargets,
  getAllProjectsLite,
} from '@/lib/microcms';
import { linkifyHTML } from '@/lib/linkify';
import { getRelatedEntities, buildMentions, htmlToPlain } from '@/lib/related-cards';
import { buildNewsProjectSection } from '@/lib/news-projects';
import { fmtMW, fmtMWh, fmtTotal } from '@/lib/projects-list';
import { isExcludedNews } from '@/lib/news-excluded';
import { isOnTopicNewsArticle } from '@/lib/news-topic-gate';
import { siteConfig } from '@/lib/site-config';
import { canonicalizeTermLinks } from '@/lib/glossary-301';
import { addContactUtmToHtml } from '@/lib/contact-link';
import NextStepBox from '@/components/NextStepBox';
import { newsNextStep } from '@/lib/next-step';
import { wrapArticleTables } from '@/lib/article-tables';

export const revalidate = 600;

export async function generateStaticParams() {
  try {
    return await getIndustryNewsSlugs();
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const news = await getNewsBySlugWithRelations(params.slug);
  if (!news) return {};
  // N4: 深掘り(news-)記事はメタtitleの中間サフィックスを除去し「 | 蓄電所ネット」1回に正規化（#88）。
  // PR転載(pr-/その他legacy slug)は現行どおり不変。microCMS の title field は一切変更しない。
  const isEditorial = news.slug.startsWith('news-');
  const metaTitle = isEditorial
    ? news.title.replace(/\s*[｜|]\s*(?:蓄電池)?業界ニュース\s*$/u, '').trim()
    : `${news.title}｜蓄電池業界ニュース`;
  return {
    title: metaTitle,
    description: news.lead,
    alternates: { canonical: `/news/${news.slug}` },
    // off-topic PR（news-excluded）は noindex（ページは残置＝404にしない・一覧/sitemapからは除外）
    ...(isExcludedNews(params.slug) ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: news.title,
      description: news.lead,
      type: 'article',
      publishedTime: news.publishedAt,
      modifiedTime: news.revisedAt,
    },
    twitter: {
      card: 'summary_large_image',
      title: news.title,
      description: news.lead,
    },
  };
}

export default async function NewsDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const news = await getNewsBySlugWithRelations(params.slug);
  if (!news) notFound();

  // P0 主題ゲート（news分析2026-07-18）: 蓄電池と無関係な記事は詳細ページも404
  // （取得済み title+lead+tags+body で判定＝precompute と同一テキスト・追加フェッチなし。
  //   誤除外は NEWS_TOPIC_ALLOWLIST で復帰＝完全可逆）
  if (
    !isOnTopicNewsArticle({
      slug: news.slug,
      title: news.title,
      lead: news.lead,
      tags: news.tags,
      body: news.body,
    })
  )
    notFound();

  // 関連用語（Glossary[]）。301 元を指す参照は宛先へ付け替える（追修便③ ■6・canonicalizeTermLinks）
  const relatedTerms = canonicalizeTermLinks(
    (news.relatedTerms ?? []).map((g) => ({
      term: g.term,
      slug: g.slug,
    }))
  );

  // 関連事業者（Operator[]）
  const relatedOperators = (news.relatedOperators ?? []).map((o) => ({
    name: o.name,
    slug: o.slug,
  }));

  // 依頼W.5: news 本文は glossary + operators のみリンク（projects 除外、汎用 name の連鎖防止）
  const linkableTargets = (await getLinkableTargets()).filter(
    (t) => t.type === 'operator' || t.type === 'glossary'
  );
  // 入口の掃除と計測便（2026-10-17）: 本文の相談のリンク（eic-jp.org/contact）の href に UTM（表示の文字はそのまま）
  const bodyHtml = addContactUtmToHtml(
    linkifyHTML(news.body || '', linkableTargets, {
      firstOnly: true,
      selfUrl: `/news/${news.slug}`,
    }),
    { campaign: 'news_detail', position: 'body' },
  );

  // 依頼Y: 関連エンティティ抽出（operators / projects / explainer）
  const related = await getRelatedEntities({
    baseSlug: news.slug,
    baseType: 'news',
    baseBodyHtml: news.body || '',
    baseTitle: news.title,
    // ニュースのページの直し便（2026-12-25）: 関連解説は、題名とタグの決まり → 用語集の用語 → 都道府県 → category の既定で選ぶ
    newsContext: { lead: news.lead, tags: news.tags, category: (news.category && news.category[0]) || '' },
    wantTypes: ['operator', 'project', 'explainer'],
    limit: { operator: 5, project: 5, explainer: 2 },
  });

  // ニュースのページの直し便・その 2（2026-12-25）: 「蓄電所一覧で見る」
  //  - 記事に名前が出てくる蓄電所のページへのリンク（これまでの「関連プロジェクト」＝名前の全部が出てくるもの、も先頭に入れる）
  //  - 記事を出した会社・本文に出てくる事業者の名前で、蓄電所一覧を検索したときの件数と出力の合計（リンク先の一覧の行の数と同じ数え方）
  const projectSection = buildNewsProjectSection(
    {
      title: news.title,
      lead: news.lead,
      bodyPlain: htmlToPlain(news.body || ''),
      sourceName: news.sourceName,
      // 2026-12-27: 記事と同じ発表を出典にしている蓄電所の行を先頭に出す（名前が説明の形の行は、名前では当てられないため）
      sourceUrl: news.sourceUrl,
      operatorNames: related.operators.map((o) => o.name),
      linkedSlugs: related.projects.map((p) => p.slug),
    },
    await getAllProjectsLite(),
  );
  // 蓄電所一覧が取れなかったときは、これまでの「関連プロジェクト」の中身をそのまま出す
  const projectCards =
    projectSection.cards.length > 0
      ? projectSection.cards
      : related.projects.map((p) => ({ slug: p.slug, name: p.name, place: '', outputMw: null, capacityMwh: null, status: '' }));

  const cat = (news.category && news.category[0]) || '';
  const nextStep = newsNextStep(
    news.slug,
    news.category,
    [news.title, news.lead, news.tags, news.body, news.sourceName],
    related.explainers,
    isExcludedNews(news.slug),
  );
  const dateStr = news.publishedAt
    ? new Date(news.publishedAt).toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
      })
    : '';

  // 依頼Y: JSON-LD mentions
  const mentions = buildMentions({
    operators: related.operators,
    projects: projectCards.map((p) => ({ slug: p.slug, name: p.name })),
    news: [],
    explainers: related.explainers,
  });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: news.title,
    description: news.lead,
    datePublished: news.publishedAt,
    dateModified: news.revisedAt,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${siteConfig.url}/news/${news.slug}`,
    },
    author: { '@type': 'Organization', name: '蓄電所ネット' },
    publisher: {
      '@type': 'Organization',
      name: siteConfig.organization.name,
      url: siteConfig.organization.url,
    },
    mentions: mentions.length > 0 ? mentions : undefined,
    inLanguage: 'ja-JP',
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SiteHeader />
      <main className="section">
        <article className="section-inner article-detail">
          <p className="article-breadcrumb">
            <Link href="/">トップ</Link> / <Link href="/news">ニュース</Link>
            {cat && ` / ${cat}`}
          </p>
          {cat && <span className="article-category">{cat}</span>}
          <h1 className="article-title">{news.title}</h1>
          <p className="article-meta">
            公開日：{dateStr}
            {news.revisedAt && (
              <>
                {' '}/ 最終更新：
                {new Date(news.revisedAt).toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo' })}
              </>
            )}
          </p>
          <p className="article-lead">{news.lead}</p>
          <div
            className="article-body"
            dangerouslySetInnerHTML={{ __html: wrapArticleTables(bodyHtml) }}
          />

          {/* 関連事業者バッジ（既存：microCMS リレーション） */}
          {relatedOperators.length > 0 && (
            <RelatedOperatorBadges operators={relatedOperators} />
          )}

          {/* 関連用語バッジ（既存：microCMS リレーション） */}
          {relatedTerms.length > 0 && <RelatedTermBadges terms={relatedTerms} />}

          {/* 依頼Y: 本文中で言及された関連事業者（テキストマッチで抽出） */}
          {related.operators.length > 0 && (
            <section className="page-section">
              <h3 className="related-h3">本文で言及された事業者</h3>
              <ul className="related-operator-badges">
                {related.operators.map((o) => (
                  <li key={o.slug}>
                    <Link
                      href={`/operators/${o.slug}`}
                      className="related-operator-badge"
                    >
                      {o.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* 蓄電所一覧で見る（2026-12-25・その 2。それまでの「関連プロジェクト」を広げた） */}
          {(projectCards.length > 0 || projectSection.searches.length > 0) && (
            <section className="page-section news-projects-section">
              <h3 className="related-h3">蓄電所一覧で見る</h3>
              <ul className="lv-invest-rows">
                {projectCards.map((p) => {
                  const meta = [
                    p.place,
                    p.outputMw != null || p.capacityMwh != null ? `${fmtMW(p.outputMw)}／${fmtMWh(p.capacityMwh)}` : '',
                    p.status,
                  ].filter(Boolean);
                  return (
                    <li key={p.slug}>
                      <Link href={`/projects/${p.slug}`}>
                        <span>
                          {p.name}
                          {meta.length > 0 && (
                            <span style={{ display: 'block', color: 'var(--color-muted)', fontSize: 13 }}>{meta.join('・')}</span>
                          )}
                        </span>
                      </Link>
                    </li>
                  );
                })}
                {projectSection.searches.map((s) => (
                  <li key={`q-${s.q}`}>
                    <Link href={`/projects?q=${encodeURIComponent(s.q)}`}>
                      <span>
                        蓄電所一覧を「{s.q}」で検索
                        <span style={{ display: 'block', color: 'var(--color-muted)', fontSize: 13 }}>
                          {s.count.toLocaleString('en-US')} 件
                          {s.mwCount > 0 ? `・出力の合計 ${fmtTotal(s.mw)} MW（出力の分かる ${s.mwCount.toLocaleString('en-US')} 件）` : ''}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* 依頼Y: 関連解説 */}
          {related.explainers.length > 0 && (
            <section className="page-section related-explainers-section">
              <h3 className="related-h3">関連解説</h3>
              <ul className="related-explainer-list">
                {related.explainers.map((e) => (
                  <li key={e.id} className="related-explainer-item">
                    <Link href={`/explainer/${e.slug}`}>
                      <span className="related-explainer-title">{e.title}</span>
                      {e.lead && (
                        <span className="related-explainer-lead">{e.lead}</span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Stage5: 低圧関連記事→低圧クラスタ導線（news分析P1・title条件・テンプレ1箇所、個別記事編集なし） */}
          {(news.title || '').includes('低圧') && (
            <section className="page-section">
              <h3 className="related-h3">関連ガイド</h3>
              <p style={{ fontSize: 15, lineHeight: 1.7 }}>
                <Link href="/lv" style={{ fontWeight: 600 }}>低圧蓄電所・低圧系統用蓄電池 総合ガイド</Link>
                <span style={{ color: 'var(--color-muted)' }}> ── 仕組み・収益・購入・参入を中立の立場で体系解説</span>
              </p>
            </section>
          )}

          {/* N1: このニュースの先へ（文脈誘導・追加fetchなし・title＋本文＋タグで判定） */}
          <NewsNextStepBlock title={news.title} body={news.body} tags={news.tags} />

          {/* 出典 */}
          {news.sourceUrl && (
            <section className="article-sources">
              <h3>出典</h3>
              <p>
                {news.sourceName && <span>{news.sourceName}</span>}
                {news.sourceName && <span> ／ </span>}
                <a
                  href={news.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {news.sourceUrl}
                </a>
              </p>
            </section>
          )}

          {/* 次の一歩便（2026-10-17）: 運営元からのご案内（出典の後）。判定は src/lib/next-step.ts の newsNextStep
              （投資・開発計画だけ・編集部と noindex は置かない・題・導入文・本文や関連解説のカードに EPRX の数値があれば置かない） */}
          {nextStep && <NextStepBox variant={nextStep} othersProject />}

          {/* タグ */}
          {news.tags && (
            <section className="article-tags">
              <h3>タグ</h3>
              <p>{news.tags}</p>
            </section>
          )}

          {/* 訂正履歴便（2026-10-16）: 記事末の「訂正履歴」。記録が無いページには何も出さない */}
          <CorrectionHistory path={`/news/${params.slug}`} />

          <p className="back-link">
            <Link href="/news">← ニュース一覧へ戻る</Link>
          </p>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}

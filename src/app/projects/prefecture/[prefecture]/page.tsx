// /projects/prefecture/[prefecture] — 都道府県別の蓄電所一覧（県別の蓄電所一覧便・2027-01）
//
// ねらい: 「◯◯県 蓄電所」「◯◯市 蓄電池」で探す人の入口。変電所の県のページ（/grid/prefecture/<県>）と同じ型。
// - 県の決め方・状態の並び・調査中・合計は /projects と同じ関数（src/lib/projects-list.ts・src/lib/projects-pref.ts・#119）。
// - 件数・合計・市町村は、取得した一覧から毎回数える（文に焼き込まない）。
// - 蓄電所が 1 件も無い県・47 都道府県の名前でない文字は 404。
// - ★非 ASCII のパラメータは generateStaticParams で「生値」を返し、ページ側で decodeURIComponent する（#101）。
// - microCMS が取れないときは throw（前に作ったページを出し続ける。空で 404 にしない）。
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import NextStepBox from '@/components/NextStepBox';
import { getAllProjects, type Project } from '@/lib/microcms';
import { LIST_EXCLUDED_PROJECT_SLUGS } from '@/lib/projects-excluded';
import { contactUrl } from '@/lib/contact-link';
import { jstDay, jaDayLabel } from '@/lib/page-dates';
import { siteConfig } from '@/lib/site-config';
import { codCellText } from '@/lib/projects-cod';
import { fmtMW, fmtMWh, fmtTotal, groupByStatus, prefOf, projectsPrefHref, projectsPrefPagePath } from '@/lib/projects-list';
import {
  buildProjectsPrefDescription,
  buildProjectsPrefTitle,
  cityLine,
  prefCounts,
  prefFacts,
  projectsOfPref,
  sameRegionPrefs,
} from '@/lib/projects-pref';
import { subsidyCountForPref } from '@/lib/grid-meta';
import substationsIndex from '@/data/substations/index.json';

// 変電所の県のページがある県と件数（build 時の precompute・runtime fetch 0）。
// /grid/prefecture の入口のページがリンクを出すのと同じ summary.by_prefecture を読む（＝入口にある県にだけつなぐ）
const GRID_PREF_COUNT: Record<string, number> =
  (substationsIndex as unknown as { summary?: { by_prefecture?: Record<string, number> } }).summary?.by_prefecture ?? {};

export const revalidate = 600;

type PageParams = { params: { prefecture: string } };

/** /projects と同じ集合（一覧除外を除く） */
async function loadListed(): Promise<Project[]> {
  const items = await getAllProjects();
  return items.filter((p) => !LIST_EXCLUDED_PROJECT_SLUGS.has(p.slug));
}

function decodePref(raw: string): string | null {
  try {
    return prefOf(decodeURIComponent(raw));
  } catch {
    return null;
  }
}

export async function generateStaticParams(): Promise<{ prefecture: string }[]> {
  try {
    const { counts } = prefCounts(await loadListed());
    // 生値を返す（Next.js が自分でエンコードする・#101）
    return Object.keys(counts)
      .filter((p) => counts[p] > 0)
      .map((p) => ({ prefecture: p }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const pref = decodePref(params.prefecture);
  if (!pref) return {};
  const items = projectsOfPref(await loadListed(), pref);
  if (items.length === 0) return {};
  const facts = prefFacts(items);
  const title = buildProjectsPrefTitle(pref, facts);
  const description = buildProjectsPrefDescription(pref, facts);
  return {
    title,
    description,
    alternates: { canonical: `${siteConfig.url}${projectsPrefPagePath(pref)}` },
    openGraph: { title, description, type: 'website', images: ['/og-image.png'] },
  };
}

const numStyle = (v: number | null | undefined) =>
  v === 0
    ? { color: 'var(--color-muted)', fontStyle: 'italic' as const, fontVariantNumeric: 'tabular-nums' as const }
    : { fontVariantNumeric: 'tabular-nums' as const, fontWeight: 600 };

export default async function ProjectsPrefecturePage({ params }: PageParams) {
  const pref = decodePref(params.prefecture);
  if (!pref) notFound();

  const all = await loadListed();
  const items = projectsOfPref(all, pref);
  if (items.length === 0) notFound();

  const facts = prefFacts(items);
  const groups = groupByStatus(items);
  const { counts } = prefCounts(all);
  const neighbors = sameRegionPrefs(pref, counts);
  const latestDay = jstDay(facts.latestRevised);
  const gridCount = GRID_PREF_COUNT[pref] ?? 0;
  const subsidyCount = subsidyCountForPref(pref);
  const path = projectsPrefPagePath(pref);

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'トップ', item: `${siteConfig.url}/` },
      { '@type': 'ListItem', position: 2, name: '蓄電所一覧', item: `${siteConfig.url}/projects` },
      { '@type': 'ListItem', position: 3, name: '都道府県別', item: `${siteConfig.url}/projects/prefecture` },
      { '@type': 'ListItem', position: 4, name: pref, item: `${siteConfig.url}${path}` },
    ],
  };
  // 表と同じ並び（状態の順 → 調査中を最後・出力の大きい順）
  const ordered = groups.flatMap((g) => g.items);
  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${pref}の蓄電所一覧`,
    numberOfItems: ordered.length,
    itemListElement: ordered.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: p.name,
      url: `${siteConfig.url}/projects/${p.slug}`,
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />
      <SiteHeader />
      <main className="section">
        <div className="section-inner" style={{ maxWidth: 1320 }}>
          <p className="article-breadcrumb">
            <Link href="/">トップ</Link> / <Link href="/projects">蓄電所一覧</Link> /{' '}
            <Link href="/projects/prefecture">都道府県別</Link> / {pref}
          </p>

          <h1 className="page-title">{pref}の蓄電所一覧（{facts.count}件）</h1>
          <p className="page-lead">
            {pref}にある系統用蓄電池（蓄電所）のうち、公表された情報で所在地を確かめられたものを一覧にしています。計画中・建設中・稼働中を分けて載せています。
          </p>

          {/* 答えが先の要約。数字は下の表と同じ一覧から数える（焼き込まない） */}
          <section className="grid-answer-box" aria-labelledby="pref-answer-title" data-projects-pref={pref}>
            <h2 id="pref-answer-title" className="grid-answer-title">{pref}の蓄電所の要約</h2>
            <dl className="grid-answer-facts">
              <div>
                <dt>掲載件数</dt>
                <dd>{facts.count}件</dd>
              </div>
              {facts.statuses.map((s) => (
                <div key={s.status}>
                  <dt>{s.status}</dt>
                  <dd>{s.count}件</dd>
                </div>
              ))}
              {facts.mwCount > 0 && (
                <div>
                  <dt>合計出力</dt>
                  <dd>{fmtTotal(facts.totalMw)} MW（{facts.mwCount}件分）</dd>
                </div>
              )}
              {facts.mwhCount > 0 && (
                <div>
                  <dt>合計容量</dt>
                  <dd>{fmtTotal(facts.totalMwh)} MWh（{facts.mwhCount}件分）</dd>
                </div>
              )}
            </dl>
            {facts.cities.length > 0 && (
              <p className="grid-answer-sub">市町村ごとの件数: {cityLine(facts, facts.cities.length)}</p>
            )}
            {latestDay && (
              <p className="grid-answer-date">
                最終更新: {jaDayLabel(latestDay)}
                <Link href="/tracker/pf" style={{ marginLeft: 12 }}>追加・更新の履歴 →</Link>
              </p>
            )}
          </section>

          {groups.map((g) => (
            <section key={g.status} className="project-status-section">
              <h2 className={`subsidy-status-title status-${g.status === '稼働中' ? 'open' : g.status === '建設中' ? 'upcoming' : 'closed'}`}>
                {g.status}（{g.items.length}件）
              </h2>
              <div className="subsidy-table-wrapper">
                <table className="subsidy-table projects-table">
                  <thead>
                    <tr>
                      <th>プロジェクト名</th>
                      <th>所在地</th>
                      <th>出力</th>
                      <th>容量</th>
                      <th>事業者</th>
                      <th>運転開始</th>
                    </tr>
                  </thead>
                  <tbody>
                    {g.items.map((p) => (
                      <tr key={p.slug} data-slug={p.slug}>
                        <td className="projects-td-name">
                          <Link href={`/projects/${p.slug}`} className="subsidy-link">
                            {p.name}
                          </Link>
                        </td>
                        <td data-label="所在地">
                          {p.prefecture}
                          {p.city && ` ${p.city}`}
                        </td>
                        <td data-label="出力" className={`tabular-nums projects-td-num ${p.outputMw === 0 ? 'cell-investigating' : ''}`} style={numStyle(p.outputMw)}>
                          {fmtMW(p.outputMw)}
                        </td>
                        <td data-label="容量" className={`tabular-nums projects-td-num ${p.capacityMwh === 0 ? 'cell-investigating' : ''}`} style={numStyle(p.capacityMwh)}>
                          {fmtMWh(p.capacityMwh)}
                        </td>
                        <td data-label="事業者">{p.operator || '—'}</td>
                        <td data-label="運転開始">{codCellText({ status: (p.status && p.status[0]) || '', cod: p.cod })}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}

          {facts.investigating > 0 && (
            <p className="page-meta" style={{ marginTop: 0, marginBottom: 12, paddingTop: 0, borderTop: 'none' }}>
              ※ 出力 0 MW または容量 0 MWh のもの（{facts.investigating}件）は「調査中」として扱い、合計に入れていません。情報をお持ちの方は{' '}
              <a href={contactUrl({ campaign: 'projects_pref', position: 'feedback' })} target="_blank" rel="noopener noreferrer">編集部</a>{' '}
              までお寄せください。
            </p>
          )}
          <p className="page-meta" style={{ marginTop: 0, marginBottom: 24, paddingTop: 0, borderTop: 'none' }}>
            ※ 本DBは各社プレスリリース・公開資料・電力会社の公表情報に基づき構造化したものです。最新情報は事業者の公式情報でご確認ください。
          </p>

          <section className="page-section news-shelf" style={{ marginBottom: 20 }}>
            <h2 className="news-shelf-title" style={{ fontSize: 16 }}>{pref}の関連データ</h2>
            <ul className="lv-invest-rows">
              <li>
                <Link href={projectsPrefHref(pref)}>{pref}の蓄電所を条件で絞り込む・並べ替える・CSV で保存する（全国の一覧）</Link>
              </li>
              {gridCount > 0 && (
                <li>
                  <Link href={`/grid/prefecture/${encodeURIComponent(pref)}`}>{pref}の変電所の空き容量（{gridCount.toLocaleString('en-US')}件）</Link>
                </li>
              )}
              {subsidyCount > 0 && (
                <li>
                  <Link href="/subsidies">この県で使える補助金 {subsidyCount}件 → 補助金カレンダー</Link>
                </li>
              )}
              <li>
                <Link href={`/tools/grid-connection-check?prefecture=${encodeURIComponent(pref)}`}>系統連系診断（事業条件から可否の目安を確認）</Link>
              </li>
            </ul>
          </section>

          {neighbors.length > 0 && (
            <section className="page-section news-shelf" style={{ marginBottom: 20 }}>
              <h2 className="news-shelf-title" style={{ fontSize: 16 }}>近くの都道府県の蓄電所</h2>
              <ul className="lv-invest-rows">
                {neighbors.map((n) => (
                  <li key={n.pref}>
                    <Link href={projectsPrefPagePath(n.pref)}>{n.pref}の蓄電所一覧（{n.count}件）</Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* 運営元からのご案内（用地・開発案件）。ほかの会社の案件を載せるページなので othersProject の 1 行を付ける。
              このページには需給調整市場の数値を載せない（次の一歩便の決まり） */}
          <NextStepBox variant="land" othersProject />

          <p className="back-link">
            <Link href="/projects/prefecture">← 都道府県別の一覧へ戻る</Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

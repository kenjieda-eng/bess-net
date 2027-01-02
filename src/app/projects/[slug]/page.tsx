import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import CorrectionHistory from '@/components/CorrectionHistory';
import PageDates from '@/components/PageDates';
import {
  getProjectBySlug,
  getAllProjectSlugs,
  getLinkableTargets,
} from '@/lib/microcms';
import { linkifyHTML } from '@/lib/linkify';
import { isExcludedProject } from '@/lib/projects-excluded';
import { reconstructProjectBody, reliableSpecValue } from '@/lib/projects-body';
import { codLabel, isCodRealized, marketLabel } from '@/lib/projects-cod';
import { projectNextStep } from '@/lib/next-step';
import {
  getRelatedEntities,
  buildMentions,
  getNearbySubstations,
} from '@/lib/related-cards';
import { siteConfig } from '@/lib/site-config';
import { contactUrl } from '@/lib/contact-link';
import { wrapArticleTables } from '@/lib/article-tables';
import NextStepBox from '@/components/NextStepBox';
// 県別の蓄電所一覧便（2027-01）: パンくずの県を、県の蓄電所一覧のページへつなぐ（build 時の件数で、蓄電所が 1 件以上ある県だけ）
import { prefOf, projectsPrefPagePath } from '@/lib/projects-list';
import projectsPrefCount from '@/lib/generated/projects-pref-count.json';

const PREF_PROJECT_COUNT = projectsPrefCount as Record<string, number>;
/** 県の蓄電所一覧のページがあるときだけ、その道を返す（無ければ null＝文字のまま） */
function prefPagePathOf(prefecture: string | null | undefined): string | null {
  const pref = prefOf(prefecture);
  return pref && PREF_PROJECT_COUNT[pref] ? projectsPrefPagePath(pref) : null;
}

export const revalidate = 600;

export async function generateStaticParams() {
  try {
    return await getAllProjectSlugs();
  } catch {
    return [];
  }
}

/**
 * meta description の出力・容量の 1 項目（Ck2h §7）。
 * null・undefined は項目ごと省く（旧: 「出力—MW」）。0 は「調査中」と明示する（誤情報伝播の防止・従来どおり）。
 * 正の数の表記は従来どおり（「出力2MW」・空白なし）。正の数かどうかの判定は reliableSpecValue（#121）。
 */
function metaSpecItem(label: '出力' | '容量', v: number | null | undefined, unit: 'MW' | 'MWh'): string | null {
  if (v == null) return null;
  const r = reliableSpecValue(v);
  return r === null ? `${label}調査中` : `${label}${r}${unit}`;
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const item = await getProjectBySlug(params.slug);
  if (!item) return {};
  const spec = [metaSpecItem('出力', item.outputMw, 'MW'), metaSpecItem('容量', item.capacityMwh, 'MWh')]
    .filter((s): s is string => s !== null)
    .join('・');
  return {
    title: item.name,
    description: `${item.prefecture ?? ''}${item.city || ''}に所在する系統用蓄電池プロジェクト「${item.name}」の概要。${spec ? `${spec}。` : ''}`,
    alternates: { canonical: `https://bess-net.jp/projects/${params.slug}` },
    // 非プロジェクト（ニュース性）8件は noindex（ページは残す＝404にしない・非破壊）
    ...(isExcludedProject(params.slug) ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const item = await getProjectBySlug(params.slug);
  if (!item) notFound();

  const status = (item.status && item.status[0]) || 'その他';

  // Pj2-E（裁定A・案B）: 取込器テンプレの第1段落を field から再生成する。
  // 2026-05 の一括取込が body に所在地・諸元・ステータスを焼き込んだため、field を PATCH しても
  // 本文が追随しなかった。テンプレ指紋に一致する body だけを対象にし、以降はこの body を使う
  // （#119: 正規化は一箇所で掛ける。表示・linkify・関連エンティティ抽出はすべて同じ値を見る）。
  const body = reconstructProjectBody(item);

  // 依頼W.5: projects 本文は glossary + operators のみリンク（他 projects 除外、汎用 name の連鎖防止）
  const linkableTargets = (await getLinkableTargets()).filter(
    (t) => t.type === 'operator' || t.type === 'glossary'
  );
  const bodyHtml = linkifyHTML(body, linkableTargets, {
    firstOnly: true,
    selfUrl: `/projects/${item.slug}`,
  });

  // 依頼Y: 関連エンティティ抽出
  const related = await getRelatedEntities({
    baseSlug: item.slug,
    baseType: 'project',
    baseBodyHtml: body,
    baseTitle: item.name,
    baseName: item.operator || item.name,
    wantTypes: ['operator', 'news', 'explainer'],
    limit: { operator: 5, news: 3, explainer: 2 },
  });

  // 依頼AA Phase 4: 半径10km以内の substations（緯度経度なし project は早期return で空配列）
  const nearbySubstations = await getNearbySubstations({
    origin: { latitude: item.latitude, longitude: item.longitude },
    radiusKm: 10,
    limit: 5,
  }).catch(() => []);

  const mentions = buildMentions(related);

  // 信頼可能な数値のみ JSON-LD に出力 (0 は調査中扱いで省略、誤情報伝播防止)
  const reliableOutputMw = reliableSpecValue(item.outputMw) ?? undefined;
  const reliableCapacityMwh = reliableSpecValue(item.capacityMwh) ?? undefined;
  const dataNotice = (item.outputMw === 0 || item.capacityMwh === 0)
    ? ' (出力/容量は調査中。一次情報未確認のため当該数値は省略)'
    : '';
  const specSummary = reliableOutputMw && reliableCapacityMwh
    ? `出力 ${reliableOutputMw} MW / 容量 ${reliableCapacityMwh} MWh の系統用蓄電池プロジェクト`
    : '系統用蓄電池プロジェクト';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: item.name,
    description: `${item.prefecture ?? ''}${item.city || ''}に所在する${specSummary}「${item.name}」。${dataNotice}`,
    url: `https://bess-net.jp/projects/${item.slug}`,
    mentions: mentions.length > 0 ? mentions : undefined,
    publisher: {
      '@type': 'Organization',
      name: siteConfig.organization.name,
      url: siteConfig.organization.url,
    },
    // additionalProperty: 信頼可能な数値のみ
    ...(reliableOutputMw || reliableCapacityMwh
      ? {
          additionalProperty: [
            ...(reliableOutputMw
              ? [{ '@type': 'PropertyValue', name: 'outputMw', value: reliableOutputMw, unitText: 'MW' }]
              : []),
            ...(reliableCapacityMwh
              ? [{ '@type': 'PropertyValue', name: 'capacityMwh', value: reliableCapacityMwh, unitText: 'MWh' }]
              : []),
          ],
        }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SiteHeader />
      <main className="page">
        <div className="page-inner">
          <p className="article-breadcrumb">
            <Link href="/">トップ</Link> /{' '}
            <Link href="/projects">蓄電所一覧</Link>
            {item.prefecture &&
              (prefPagePathOf(item.prefecture) ? (
                <>
                  {' / '}
                  <Link href={prefPagePathOf(item.prefecture) as string}>{item.prefecture}</Link>
                </>
              ) : (
                ` / ${item.prefecture}`
              ))}
          </p>

          <h1 className="page-title">{item.name}</h1>
          <PageDates publishedAt={item.publishedAt} revisedAt={item.revisedAt} path={`/projects/${params.slug}`} />

          <div className="subsidy-status-badges">
            <span className={`badge badge-status-${status === '稼働中' ? 'open' : status === '建設中' ? 'upcoming' : 'closed'}`}>
              {status}
            </span>
            {/* 0 値は「調査中」と明示 (誤情報伝播防止) */}
            {item.outputMw != null && (
              <span className="badge badge-category" title={item.outputMw === 0 ? '公開情報が不足しており、現在調査中です' : undefined}>
                出力 {item.outputMw === 0 ? '調査中' : `${item.outputMw} MW`}
              </span>
            )}
            {item.capacityMwh != null && (
              <span className="badge badge-category" title={item.capacityMwh === 0 ? '公開情報が不足しており、現在調査中です' : undefined}>
                容量 {item.capacityMwh === 0 ? '調査中' : `${item.capacityMwh} MWh`}
              </span>
            )}
          </div>

          {/* 詳細ページ用 data disclaimer (依頼: /projects 精査修正 Phase C) */}
          {(item.outputMw === 0 || item.capacityMwh === 0) && (
            <section style={{
              marginBottom: 24, padding: 12,
              background: 'rgba(255,200,0,0.08)', border: '1px solid #c70',
              borderRadius: 6, fontSize: 15, lineHeight: 1.7,
            }} aria-label="データ品質に関するご案内">
              ※ このプロジェクトは<strong>「調査中」</strong>の項目があります (出力 or 容量)。
              公開情報が不足しているため、一次情報を確認次第順次更新します。
              情報をお持ちの方は <a href={contactUrl({ campaign: 'projects_detail', position: 'feedback' })} target="_blank" rel="noopener noreferrer">編集部</a> までお寄せください。
            </section>
          )}

          <dl className="info-list" style={{ marginBottom: 32 }}>
            {(item.prefecture || item.city) && (<>
              <dt>所在地</dt>
              <dd>{item.prefecture}{item.city && ` ${item.city}`}</dd>
            </>)}
            {item.operator && (<>
              <dt>事業者</dt>
              <dd>{item.operator}</dd>
            </>)}
            {item.epc && (<>
              <dt>EPC</dt>
              <dd>{item.epc}</dd>
            </>)}
            {item.cod && (<>
              {/* 金曜#6 追修便 ■2: 稼働中は「運転開始」、それ以外は「運転開始予定」（判定は projects-cod.ts に一本化） */}
              <dt>{codLabel(item)}</dt>
              <dd>{item.cod}</dd>
            </>)}
            {item.marketParticipation && item.marketParticipation.length > 0 && (<>
              {/* 小さな直し便（2026-11-08）: 稼働中は「市場参加」、それ以外は「参加予定の市場」（判定は codLabel と同じ projects-cod.ts） */}
              <dt>{marketLabel(item)}</dt>
              <dd>{item.marketParticipation.join(' / ')}</dd>
            </>)}
            {item.sourceUrl && (<>
              <dt>出典</dt>
              <dd>
                <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">
                  {item.sourceUrl}
                </a>
              </dd>
            </>)}
          </dl>

          {body && (
            <section className="page-section">
              <h2>プロジェクト詳細</h2>
              <div
                className="article-body"
                dangerouslySetInnerHTML={{ __html: wrapArticleTables(bodyHtml) }}
              />
            </section>
          )}

          {/* 依頼Y: 関連事業者 */}
          {related.operators.length > 0 && (
            <section className="page-section">
              <h3 className="related-h3">関連事業者</h3>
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

          {/* 依頼Y: 関連ニュース */}
          {related.news.length > 0 && (
            <section className="page-section related-news-section">
              <h3 className="related-h3">関連ニュース</h3>
              <ul className="related-news-list">
                {related.news.map((n) => {
                  const dateStr = n.publishedAt
                    ? new Date(n.publishedAt).toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo',
                        year: 'numeric',
                        month: 'numeric',
                        day: 'numeric',
                      })
                    : '';
                  const cat = (n.category && n.category[0]) || '';
                  return (
                    <li key={n.id} className="related-news-item">
                      <Link href={`/news/${n.slug}`}>
                        <span className="related-news-meta">
                          {cat && (
                            <span className="related-news-cat">{cat}</span>
                          )}
                          <span className="related-news-date">{dateStr}</span>
                        </span>
                        <span className="related-news-title">{n.title}</span>
                      </Link>
                    </li>
                  );
                })}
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

          {/* 依頼AA Phase 4: 接続変電所候補（半径10km、最大5件）
              緯度経度なし project または周辺に substation が無い場合 h3 ごと非表示 */}
          {nearbySubstations.length > 0 && (
            <section className="page-section">
              <h3 className="related-h3">接続変電所候補</h3>
              <p style={{ fontSize: 15, color: 'var(--color-muted)', marginBottom: 12 }}>
                {item.name} の半径 10km 以内に位置する変電所（距離が近い順、最大 5件）。
                ※ 緯度経度データがある変電所のみ表示しています。
              </p>
              <ul className="related-project-list">
                {nearbySubstations.map((s) => {
                  const meta: string[] = [];
                  if (s.voltage_primary_kv != null) meta.push(`${s.voltage_primary_kv}kV`);
                  if (s.cap_avail_mw != null) meta.push(`空容量 ${s.cap_avail_mw}MW`);
                  if (s.prefecture) meta.push(s.prefecture);
                  return (
                    <li key={s.slug} className="related-project-item">
                      <Link href={`/grid/${s.slug}`}>
                        <span className="related-project-name">{s.name}</span>
                        <span className="related-project-meta">
                          約 {s.distanceKm.toFixed(1)}km
                          {meta.length > 0 ? ' / ' + meta.join(' / ') : ''}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* 次の一歩便（2026-10-17）: 運営元からのご案内。稼働中（isCodRealized）なら introduce、それ以外は land。
              出典は情報欄の中（本文より前）にあるので、関連の群の後・免責の前に置く。noindex の除外案件（EXCLUDED_PROJECT_SLUGS）と、
              本文や関連解説・関連ニュースのカードに EPRX の数値があるページには置かない（src/lib/next-step.ts の projectNextStep） */}
          {(() => {
            const v = projectNextStep(
              isCodRealized(item),
              [item.name, body],
              [...related.explainers, ...related.news],
              isExcludedProject(params.slug),
            );
            return v ? <NextStepBox variant={v} othersProject /> : null;
          })()}

          <div className="page-section" style={{ background: 'var(--color-bg)', padding: 16, borderRadius: 8, fontSize: 15, color: 'var(--color-muted)' }}>
            <p style={{ margin: 0 }}>
              本ページは公開情報を構造化したものです。掲載企業の公式情報とは独立した情報として発信しています。
              掲載内容に関するご指摘は{' '}
              <a href={contactUrl({ campaign: 'projects_detail', position: 'feedback' })} target="_blank" rel="noopener noreferrer">
                お問い合わせ
              </a>{' '}
              よりご連絡ください。
            </p>
          </div>

          {/* 訂正履歴便（2026-10-16）: 記事末の「訂正履歴」。記録が無いページには何も出さない */}
          <CorrectionHistory path={`/projects/${params.slug}`} />

          <p className="back-link">
            <Link href="/projects">← 蓄電所一覧へ戻る</Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

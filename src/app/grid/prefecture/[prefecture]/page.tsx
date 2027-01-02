// /grid/prefecture/[prefecture] — 都道府県別変電所一覧（v25）
// generateStaticParams で全都道府県（約30件）を SSG。空容量大きい順にソート。
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import {
  getAvailablePrefectures,
  getSubstationsByPrefecture,
} from '@/lib/microcms';
import { siteConfig } from '@/lib/site-config';
import { formatDataDateLabelForAreas, latestPublishedForAreas } from '@/lib/grid-data-date';
// 落とし穴 #116 の恒久策(2026-08-16): 県一覧も build 時 precompute の静的データを使う
import { getPrefectureSubstationsStatic } from '@/lib/grid-static-lists';
import substationsIndex from '@/data/substations/index.json';
import {
  buildPrefTitle,
  buildPrefDescription,
  gridFacts,
  operatorLabelMulti,
  subsidyCountForPref,
} from '@/lib/grid-meta';

// Gr6/Gr8(2026-08-09): 県 → 件数・管轄エリア・事業者（precompute・runtime fetch 0）
type PrefMeta = { count: number; areas: string[]; operators: string[] };
const PREF_META: Record<string, PrefMeta> =
  (substationsIndex as { pref_meta?: Record<string, PrefMeta> }).pref_meta ?? {};

import projectsPrefCount from '@/lib/generated/projects-pref-count.json';
import { n1StatusFromRow } from '@/lib/n1-status-label';
// 名称非公開の 23 件は「名称非公開の変電所（事業者・No.）」で出す（小さな直し便・2026-11-05）
import { substationShownName } from '@/lib/substation-undisclosed';
// アクセス議論 §11 案 A・B（2026-12）: 変電所名で探す（一覧の li を読むだけ）・この県の蓄電所案件は県の蓄電所一覧のページへ
//   （県別の蓄電所一覧便 2027-01: 行き先を /projects?pref=… から /projects/prefecture/<県> に替えた。件数が 1 件以上の県にだけ出す）
import SubstationNameSearch from '@/components/SubstationNameSearch';
import { projectsPrefPagePath } from '@/lib/projects-list';
import { KYUSHU_PREFECTURES, KYUSHU_PREFECTURE_NOTE } from '@/lib/kyushu-prefecture';
// 関西の算出値が負の空容量は 0 と表示・合計（小さな直し便・2026-11-07・導出は grid-avail.ts の 1 か所）
import { shownAvailMw, negativeAvailCalc, formatStatNumber, NEGATIVE_AVAIL_MARK, NEGATIVE_AVAIL_LIST_NOTE } from '@/lib/grid-avail';

// Gr4(2026-08-08): 県別プロジェクト件数（precompute・runtime 0・0件の県は非表示）
const PREF_PROJECT_COUNT = projectsPrefCount as Record<string, number>;

export const revalidate = 3600;

type PageParams = { params: { prefecture: string } };

export async function generateStaticParams(): Promise<{ prefecture: string }[]> {
  try {
    const prefs = await getAvailablePrefectures();
    // ★ 生（デコード済み）の都道府県名を返す。Next.js が静的パス生成時に
    //   自動でエンコードするため、ここで encodeURIComponent すると二重
    //   エンコードになりルート不一致 → 直リンク 404（全47都道府県）。
    //   ページ側は decodeURIComponent(params.prefecture) で受ける。
    return prefs.map((p) => ({ prefecture: p }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: PageParams): Promise<Metadata> {
  const decoded = decodeURIComponent(params.prefecture);
  // Gr6(2026-08-09): 管轄する一般送配電事業者名と件数を title/description に出す。
  // ※47県の title は従来すべて同一テンプレートで、CTR差（三重3.16% vs 静岡0.82%）は
  //   title では説明できない（順位も 6.57 vs 6.56 でほぼ同一）。本変更は
  //   「◯◯電力 空き容量」という検索語への当たり判定を増やすためのもの。
  const meta = PREF_META[decoded];
  const operators = meta?.operators ?? [];
  const count = meta?.count ?? null;
  const title = buildPrefTitle(decoded, operators, count);
  // 検索の入口便（2026-10-30）: 件数・空きのある件数・最大の 1 件は、ページが表示する一覧（凍結除外済み）から作る
  const description = buildPrefDescription(
    decoded,
    operators,
    latestPublishedForAreas(meta?.areas ?? []),
    gridFacts(getPrefectureSubstationsStatic(decoded))
  );
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/grid/prefecture/${encodeURIComponent(decoded)}` },
    openGraph: { title, description, type: 'website' },
  };
}

export default async function PrefecturePage({ params }: PageParams) {
  const decoded = decodeURIComponent(params.prefecture);
  const subs = getPrefectureSubstationsStatic(decoded);
  if (subs.length === 0) notFound();

  // Gr6/Gr8: 管轄エリア・事業者（precompute の pref_meta）
  const prefMeta = PREF_META[decoded];
  const prefOperators = prefMeta?.operators ?? [];

  const positive = subs.filter((s) => (s.cap_avail_mw ?? 0) > 0).length;
  // 検索の入口便（2026-10-30）: 冒頭の要約（description と同じ事実・同じ一覧から）
  const facts = gridFacts(subs);
  const dataDateLabel = formatDataDateLabelForAreas(subs.map((s) => s.area || ''));
  const n1 = subs.filter((s) => s.n1_eligible === true).length;
  // 小さな直し便（2026-11-07）: 関西の算出値が負の変電所は 0 として足す（負のまま足すと合計が減っていた）
  const totalCap = subs.reduce((sum, s) => sum + (shownAvailMw(s) ?? 0), 0);
  const anyNegativeCalc = subs.some((s) => negativeAvailCalc(s) !== null);


  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'トップ', item: 'https://bess-net.jp/' },
      {
        '@type': 'ListItem',
        position: 2,
        name: '系統空き容量',
        item: 'https://bess-net.jp/grid',
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: '都道府県別',
        item: 'https://bess-net.jp/grid/prefecture',
      },
      {
        '@type': 'ListItem',
        position: 4,
        name: decoded,
        item: `https://bess-net.jp/grid/prefecture/${encodeURIComponent(decoded)}`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <SiteHeader />
      <main className="section">
        <div className="section-inner">
          <p className="article-breadcrumb">
            <Link href="/">トップ</Link> /{' '}
            <Link href="/grid">系統空き容量</Link> /{' '}
            <Link href="/grid/prefecture">都道府県別</Link> / {decoded}
          </p>

          <h1 className="page-title">{decoded}の変電所一覧（{subs.length}件）</h1>

          {/* アクセス議論 §11 案 A（2026-12）: 変電所の名前で検索して着いた人が、下の一覧からすぐ詳細へ進めるように。
              一覧そのものは変えない（入力欄の下に当たった行を出すだけ・JS が無ければ何もしない） */}
          {subs.length > 0 && <SubstationNameSearch listId="subs-list" prefecture={decoded} />}

          {/* 検索の入口便（2026-10-30）: 答えが先の要約。数字は下の一覧と同じ precompute から（焼き込まない）。
              データ基準日（公表日・取込日）は Gr2 是正（2026-08-08）の行をこの箱の中へ移した（出どころは同じ area_dates） */}
          <section className="grid-answer-box" aria-labelledby="grid-answer-title">
            <h2 id="grid-answer-title" className="grid-answer-title">{decoded}の変電所の要約</h2>
            <dl className="grid-answer-facts">
              <div>
                <dt>変電所</dt>
                <dd>{facts.count.toLocaleString()}件</dd>
              </div>
              <div>
                <dt>空きのある変電所</dt>
                <dd>{facts.positive.toLocaleString()}件</dd>
              </div>
              {PREF_PROJECT_COUNT[decoded] ? (
                <div>
                  <dt>この県の蓄電所案件</dt>
                  <dd>
                    <Link href={projectsPrefPagePath(decoded)}>{PREF_PROJECT_COUNT[decoded]}件 → プロジェクトDB</Link>
                  </dd>
                </div>
              ) : null}
            </dl>
            {facts.top.length > 0 && (
              <>
                <p className="grid-answer-sub">
                  空き容量の上位{facts.top.length}件
                  {facts.tieAtCutoff ? `（${facts.top[facts.top.length - 1].cap_avail_mw}MW は同じ値の変電所がほかにもあり、名前順で表示）` : ''}
                </p>
                <ol className="grid-answer-top">
                  {facts.top.map((s) => (
                    <li key={s.slug}>
                      <Link href={`/grid/${s.slug}`}>{substationShownName(s)}</Link>
                      <span className="grid-answer-meta">
                        {s.cap_avail_mw}MW{s.voltage_primary_kv != null ? `・${s.voltage_primary_kv}kV` : ''}
                      </span>
                    </li>
                  ))}
                </ol>
              </>
            )}
            {dataDateLabel && <p className="grid-answer-date">データ基準日: {dataDateLabel}</p>}
          </section>

          <p className="page-lead">
            蓄電所ネット 統合データベースから {decoded} の変電所{' '}
            {subs.length}件を空容量大きい順に一覧表示しています。連系検討の初期スクリーニングに。
          </p>
          {/* 九州の県の直し便(2026-11-18): 九州の県は推定を含む・確認中のものはこの一覧に入らない（/grid/kyushu と同じ文） */}
          {KYUSHU_PREFECTURES.has(decoded) && (
            <p className="grid-source-note" style={{ margin: '4px 0 16px' }}>
              📋 {KYUSHU_PREFECTURE_NOTE}
            </p>
          )}

          {/* Gr3+Gr4(2026-08-08): 逆ブリッジ＋県内案件リンク（ゼロfetch） */}
          <section className="page-section news-shelf" style={{ marginBottom: 20 }}>
            <h2 className="news-shelf-title" style={{ fontSize: 16 }}>このデータの読み方・関連</h2>
            <ul className="lv-invest-rows">
              <li><Link href="/explainer/grid-capacity-map-reading">解説: 空き容量マップの読み方</Link></li>
              <li><Link href="/glossary/grid-available-capacity">用語: 系統空き容量とは</Link></li>
              {PREF_PROJECT_COUNT[decoded] ? (
                <li>
                  <Link href={projectsPrefPagePath(decoded)}>この県の蓄電所案件 {PREF_PROJECT_COUNT[decoded]}件 → プロジェクトDB</Link>
                </li>
              ) : null}
              {/* Gr8(2026-08-09): この県で使える補助金（applicable_prefs 由来・0件は非表示） */}
              {subsidyCountForPref(decoded) > 0 ? (
                <li>
                  <Link href="/subsidies">
                    この県で使える補助金 {subsidyCountForPref(decoded)}件 → 補助金カレンダー
                  </Link>
                </li>
              ) : null}
              <li>
                <Link href="/tools/grid-connection-check">系統連系診断（事業条件から可否の目安を確認）</Link>
              </li>
              <li>
                {/* Gr11-①(2026-08-25): データに県の区分がある県は prefecture= を引き継いで検索を開く。
                    区分が無い県（関西の2府4県など）は従来どおりエリアで開く */}
                {subs.length > 0 && subs.some((x) => x.prefecture === decoded) ? (
                  <Link href={`/grid/search?prefecture=${encodeURIComponent(decoded)}&cap_avail_min=10`}>
                    {decoded}内で空容量10MW以上を検索（条件で絞り込む）
                  </Link>
                ) : (
                  <Link
                    href={`/grid/search?area=${encodeURIComponent(prefMeta?.areas?.[0] ?? '')}&cap_min=10`}
                  >
                    {operatorLabelMulti(prefOperators)}管内で空容量10MW以上を検索
                  </Link>
                )}
              </li>
            </ul>
          </section>

          <section className="grid-section">
            <h2 className="grid-section-h2">サマリ統計</h2>
            {/* 小さな直し便（2026-11-08）: 数は formatStatNumber（桁区切り・整数は小数なし）。合計空容量は「6130.0」の形だった */}
            <div className="grid-stats">
              <div className="grid-stat-card">
                <div className="grid-stat-num">{formatStatNumber(subs.length)}</div>
                <div className="grid-stat-label">変電所件数</div>
              </div>
              <div className="grid-stat-card">
                <div className="grid-stat-num">{formatStatNumber(positive)}</div>
                <div className="grid-stat-label">
                  空容量プラス（{Math.round((positive / subs.length) * 100)}%）
                </div>
              </div>
              <div className="grid-stat-card">
                <div className="grid-stat-num">{formatStatNumber(n1)}</div>
                <div className="grid-stat-label">
                  N-1電制適用可（{Math.round((n1 / subs.length) * 100)}%）
                </div>
              </div>
              <div className="grid-stat-card">
                <div className="grid-stat-num">{formatStatNumber(totalCap)}</div>
                <div className="grid-stat-label">合計空容量 (MW)</div>
              </div>
            </div>
          </section>

          {/* 系統連系診断CTA */}
          <section style={{
            margin: '8px 0 24px',
            padding: '16px 20px',
            background: 'linear-gradient(135deg, #eff6ff 0%, #f0fdf4 100%)',
            border: '2px solid #2563eb',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            flexWrap: 'wrap',
          }}>
            <div style={{ flex: 1, minWidth: '200px' }}>
              <p style={{ margin: '0 0 4px', fontSize: '15px', fontWeight: '700', color: '#1e40af' }}>
                ⚡ {decoded}の変電所で系統連系を診断する
              </p>
              <p style={{ margin: 0, fontSize: '15px', color: '#4b5563', lineHeight: 1.5 }}>
                連系候補変電所の特定・N-1電制の可否・接続コスト概算（平均エンゲージ92秒）
              </p>
            </div>
            <Link
              href={`/tools/grid-connection-check?prefecture=${encodeURIComponent(decoded)}`}
              style={{
                padding: '10px 20px',
                background: '#2563eb',
                color: 'white',
                textDecoration: 'none',
                borderRadius: '6px',
                fontWeight: '700',
                fontSize: '15px',
                whiteSpace: 'nowrap',
              }}
            >
              系統連系診断を始める →
            </Link>
          </section>

          <section className="grid-section">
            <h2 className="grid-section-h2">変電所一覧（空容量大きい順）</h2>
            {/* 案 A: 行ごとのページ内の印（#s-<slug>）と、名前で探す部品が読む data-name */}
            <ul className="grid-search-list" id="subs-list">
              {subs.map((s) => (
                <li key={s.slug} id={`s-${s.slug}`} data-name={substationShownName(s)} className="grid-search-item anchor-below-header">
                  <Link href={`/grid/${s.slug}`} className="grid-search-link">
                    <strong>{substationShownName(s)}</strong>
                    <span className="grid-search-meta">
                      {s.operator}
                      {' ／ '}
                      {s.area}エリア
                      {s.voltage_primary_kv != null &&
                        ` ／ ${s.voltage_primary_kv}kV`}
                      {shownAvailMw(s) != null
                        ? ` ／ 空容量 ${shownAvailMw(s)}MW${negativeAvailCalc(s) ? NEGATIVE_AVAIL_MARK : ''}`
                        : ' ／ 空容量 —'}
                      {(() => {
                        // N1b: 不可は従来どおり付記しない。未算定・公表なしは「不可」と区別して付記する
                        const st = n1StatusFromRow(s);
                        return st === 'ok' ? ' ／ N-1電制可' : st === 'undetermined' ? ' ／ N-1電制 未算定' : st === 'no_column' ? ' ／ N-1電制 公表なし' : null;
                      })()}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {anyNegativeCalc && <p className="grid-avail-list-note">{NEGATIVE_AVAIL_LIST_NOTE}</p>}
          </section>

          <p className="grid-source-note">
            データソース: {siteConfig.organization.name}{' '}
            編集部が、10送配電事業者の公開情報を整理。最新情報は各社の公式サイトをご確認ください。
            <Link href="/tracker/grid" className="grid-area-link" style={{ marginLeft: 8 }}>更新タイムライン →</Link>
          </p>

          <p className="back-link">
            <Link href="/grid/prefecture">← 都道府県別一覧へ戻る</Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

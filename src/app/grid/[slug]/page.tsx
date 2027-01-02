// /grid/[slug] 個別変電所 + エリアページの統合ルート — Phase 5
// slug の値で分岐:
//   - 'tohoku' / 'hokuriku' / 'shikoku' → エリアページ (AreaPage コンポーネント)
//   - それ以外 → 変電所詳細ページ
// データ提供元の明記は落とし穴45対応。
// Next.js は同階層に2つの動的ルート ([area] と [slug]) を共存させられないため、
// 既存 [slug] にエリア用ロジックを集約しています。
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import RelatedOperatorBadges from '@/components/RelatedOperatorBadges';
import RelatedNewsList from '@/components/RelatedNewsList';
import RelatedTermBadges from '@/components/RelatedTermBadges';
import HazardRiskCard from '@/components/HazardRiskCard';
import AreaPage from './AreaPage';
import { isFrozenSubstation, frozenSubstationNote } from '@/lib/substations-frozen';
import { AREA_META, AREA_JP_TO_SLUG } from './area-meta';
import { sourceFileName } from '@/lib/grid-source';
import { GRID_PAGE_RELATED_TERMS } from './related-terms';
// 変電所の詳細をビルド時の JSON から読む便（2026-11-04）: 実行時に microCMS を呼ばない（鉄則 #3・#102）。
// このページとその読み込み先は microcms.ts を値として import しない（verify:grid-detail-static が検査）
import {
  getSubstationDetailStatic,
  substationSlugsWithCoordsStatic,
  nearbyProjectsStatic,
} from '@/lib/grid-detail-static';
import { relatedOperatorsStatic } from '@/lib/grid-related-operators';
import { getRelatedNewsForSubstation } from '@/lib/related-news-substation';
import { siteConfig } from '@/lib/site-config';
import projectsPrefCount from '@/lib/generated/projects-pref-count.json';
import substationsIndex from '@/data/substations/index.json';
import { buildAreaTitle, buildAreaDescription, substationPageTitle, substationHeadingName, displaySubstationName, substationBasicSentence, gridFacts, areaHasMap } from '@/lib/grid-meta';
import { latestPublishedForAreas } from '@/lib/grid-data-date';
import { getAreaSubstationsStatic, substationNameQualifier, getListItemBySlug } from '@/lib/grid-static-lists';
// 名称非公開の 23 件: 表示名・noindex（小さな直し便・2026-11-05）
import { isUndisclosedSubstation, substationShownName } from '@/lib/substation-undisclosed';
// noindex は名称非公開と凍結（更新を停止した）の 2 種類だけ（小さな直し便・2026-11-07・判定は 1 か所）
import { isNoindexSubstation } from '@/lib/substation-noindex';
// 関西の算出値が負の空容量は 0 MW と表示し、計算値を一文で示す（小さな直し便・2026-11-07・データは変えない）
import { shownAvailMw, shownAvailUpperMw, negativeAvailCalc, negativeCalcOf, negativeAvailNote } from '@/lib/grid-avail';
import GridPrintButton from '@/components/GridPrintButton';
// Gr10追補(2026-08-11): 詳細ページも正規化モジュールを通す（独自ロジックを再実装しない）
import { normalizeSubstationPlace } from '@/lib/grid-prefecture';
import { kansaiPrefectureBasisLabel } from '@/lib/kansai-prefecture';
import { KYUSHU_PREFECTURE_PENDING_SENTENCE } from '@/lib/kyushu-prefecture';
import { PREF_PENDING_CELL } from '@/lib/grid-pref-pending';
// N1b: 個別ページ（2026-11-04〜 ビルド時の JSON）も一覧と同じ規則で区分する（#121・L-EIC-028: 取得側・表示側の全経路が同じ値を得る）
import { n1StatusOf, n1StatusLabel, n1StatusBadgeClass } from '@/lib/n1-status';
import { contactUrl } from '@/lib/contact-link';
import NextStepBox from '@/components/NextStepBox';
// アクセス議論 §11 案 B（2026-12）: この県の蓄電所案件は県で絞った一覧へ
import { projectsPrefPagePath } from '@/lib/projects-list';

// Gr6(2026-08-09): エリア別の変電所件数（precompute の area_dates から・runtime fetch 0）
const AREA_SUBSTATION_COUNT: Record<string, number> = Object.fromEntries(
  Object.entries(
    (substationsIndex as { area_dates?: Record<string, { count: number }> }).area_dates ?? {}
  ).map(([area, v]) => [area, v.count])
);

// Gr4(2026-08-08): 県別プロジェクト件数（precompute・runtime 0・0件は非表示）
const PREF_PROJECT_COUNT = projectsPrefCount as Record<string, number>;

// 変電所の詳細をビルド時の JSON から読む便（2026-11-04）: データはビルドの JSON だけ。作り直しは毎朝の再ビルド
// （.github/workflows/daily-rebuild.yml）で入れ替わるので、1 時間ごとの作り直しをやめる（作り直しで 429→404 に置き換わる穴を無くす）
export const revalidate = false;

// 落とし穴 #79 対策: 全 6,516 件 pre-build すると Vercel 45min timeout に
// 引っかかるため、緯度経度ありの substations（~1,081件、中部エリア）+ AREA_META
// のみを pre-build する。残りの substations は dynamicParams=true (Next.js default)
// により初回アクセス時に生成される（2026-11-04〜 ビルド時の JSON から作る・microCMS は読まない）。
export const dynamicParams = true;

export async function generateStaticParams() {
  // 'tokyo' は静的セグメント /grid/tokyo/page.tsx が担当（落とし穴 #57）。
  // ここで生成すると静的ルートと衝突するため除外する。
  const areaParams = Object.keys(AREA_META)
    .filter((slug) => slug !== 'tokyo')
    .map((slug) => ({ slug }));
  return [...areaParams, ...substationSlugsWithCoordsStatic()];
}

/** 数値整形（小数1桁、null 時 "情報なし"） */
function fmtNum(v: number | undefined | null, unit = ''): string {
  if (v === undefined || v === null || Number.isNaN(v)) return '情報なし';
  const n = typeof v === 'number' ? v : Number(v);
  if (Number.isNaN(n)) return '情報なし';
  // 整数なら整数、小数なら小数1桁
  const formatted = Number.isInteger(n) ? n.toString() : n.toFixed(1);
  return `${formatted}${unit}`;
}

/** 文字列フィールド（null/空 → "情報なし"） */
function fmtStr(v: string | undefined | null, fallback = '情報なし'): string {
  if (!v) return fallback;
  const s = String(v).trim();
  return s.length > 0 ? s : fallback;
}

/** 日付 ISO → YYYY-MM-DD */
function fmtDate(iso: string | undefined | null): string {
  if (!iso) return '情報なし';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '情報なし';
  return d.toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  });
}

/** N-1電制適用可否のラベル（N1b: 未算定・公表なしは src/data/n1-status.json の一覧で「不可」から分ける） */
function fmtN1(sub: { slug: string; n1_eligible?: boolean | null; last_updated?: string | null }): { label: string; className: string } {
  if (sub.n1_eligible !== true && sub.n1_eligible !== false) return { label: '情報なし', className: 'grid-badge' };
  const st = n1StatusOf(sub);
  return { label: n1StatusLabel(st), className: n1StatusBadgeClass(st) };
}

/** 一次セレクトを文字列で取り出す（select 系は配列） */
function firstOf(arr: string[] | undefined): string | undefined {
  return arr && arr.length > 0 ? arr[0] : undefined;
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  // エリアページ用メタデータ
  const area = AREA_META[params.slug];
  if (area) {
    // Gr6(2026-08-09): 「◯◯電力 空き容量」の検索語に当たるよう、事業者名を title に入れる。
    // サイト名は title 内に1回だけ入れるため titleTemplate を absolute で回避する。
    // 検索の入口便（2026-10-30）: title に「変電所一覧」（中部は「空き容量マップ」も）・description は件数と最大の 1 件が先
    const count = AREA_SUBSTATION_COUNT[area.areaJp] ?? null;
    const title = buildAreaTitle(area.areaJp, area.operator, count, areaHasMap(area.slug));
    const description = buildAreaDescription(
      area.areaJp,
      area.operator,
      latestPublishedForAreas([area.areaJp]),
      gridFacts(getAreaSubstationsStatic(area.areaJp))
    );
    return {
      title: { absolute: title },
      description,
      alternates: { canonical: `/grid/${area.slug}` },
      openGraph: { title, description, type: 'website', images: ['/og-image.png'] },
    };
  }

  const sub = await getSubstationDetailStatic(params.slug);
  if (!sub) return {};
  const operator = firstOf(sub.operator) || '';
  const vc = firstOf(sub.voltage_class) || '';
  // 小さな直し便（2026-11-07）: 関西の算出値が負なら 0（本文の「空容量」と同じ値・grid-avail.ts）
  const avail = shownAvailMw(sub);
  const availStr = avail !== null ? `${avail}MW` : '情報なし';
  // 検索の入口便（2026-10-30）: 題名に県と事業者の短い名。県は本文と同じ normalizeSubstationPlace を生値に 1 回だけ通す（#119）
  const place = normalizeSubstationPlace(sub.prefecture, Array.isArray(sub.area) ? sub.area[0] : (sub.area as unknown as string | undefined), sub.external_id);
  // 変電所の名前便（2026-11-02）: 題名・description は表示用の名前（基本情報の「変電所名」の欄は一次の表記のまま）。
  // 名称非公開は府県・事業者・No. を 1 つの括弧にまとめた名前（小さな直し便・2026-11-07: 事業者が 2 回出ていた）
  const undisclosed = isUndisclosedSubstation(sub);
  const displayName = undisclosed ? substationHeadingName(sub, place.prefecture) : displaySubstationName(sub);
  const descParen = [undisclosed ? '' : operator, vc].filter(Boolean).join('・');
  const desc = `${displayName}${descParen ? `（${descParen}）` : ''}の系統空き容量・連系条件・出力制御情報。空容量${availStr}。出典・最終更新日明記、蓄電所事業の検討材料に。`;
  const pageTitle = substationPageTitle(sub, place.prefecture, substationNameQualifier(sub.slug));
  return {
    // layout.tsx titleTemplate が自動付与（落とし穴 #86）
    title: pageTitle,
    // noindex は名称非公開の 23 件（名前で探されない・2026-11-05）と凍結のページ（公表元の今のデータに無く、更新を止めた・2026-11-07）。
    // canonical は今のまま。どちらもサイトマップに入れない（sitemap.ts も同じ関数）
    ...(isNoindexSubstation(sub) ? { robots: { index: false, follow: true } } : {}),
    description: desc.substring(0, 160),
    alternates: { canonical: `/grid/${sub.slug}` },
    openGraph: {
      title: pageTitle,
      description: desc.substring(0, 160),
      type: 'article',
      images: ['/og-image.png'],
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description: desc.substring(0, 160),
    },
  };
}

// 関連用語の固定リンク → ./related-terms.ts に集約（落とし穴 #59 対応：実在slug 検証済み）
const FIXED_RELATED_TERMS = GRID_PAGE_RELATED_TERMS;

export default async function GridSlugPage({
  params,
}: {
  params: { slug: string };
}) {
  // slug がエリアスラグなら AreaPage へディスパッチ
  const area = AREA_META[params.slug];
  if (area) {
    return <AreaPage meta={area} />;
  }

  const sub = await getSubstationDetailStatic(params.slug);
  if (!sub) notFound();

  const operatorName = firstOf(sub.operator);
  // Gr10追補(2026-08-11): 府県と設備区分を分離する。
  // ★これを通さないと、詳細ページだけ生値（「関西ローカル系」「沖縄本島66kV系・配変」）が残る。
  const place = normalizeSubstationPlace(
    sub.prefecture,
    Array.isArray(sub.area) ? sub.area[0] : (sub.area as unknown as string | undefined),
    sub.external_id
  );
  const areaJpForLinks = Array.isArray(sub.area) ? sub.area[0] : undefined;
  const idxTops = substationsIndex as {
    pref_top?: Record<string, Array<{ slug: string; name: string; cap: number | null; kv: number | null }>>;
    area_top?: Record<string, Array<{ slug: string; name: string; cap: number | null; kv: number | null }>>;
  };
  // Gr9-②: 同じ県の他の変電所。府県が確定しない関西は、代わりに同じエリアの空容量上位を出す。
  // ★「近隣」「周辺」「近くの」とは呼ばない（座標を持たないため物理的な近さを保証できない）。
  const othersSource = place.prefecture
    ? idxTops.pref_top?.[place.prefecture] ?? []
    : idxTops.area_top?.[areaJpForLinks ?? ''] ?? [];
  const othersHeading = place.prefecture
    ? `${place.prefecture}の他の変電所（空容量の大きい順）`
    : `${areaJpForLinks ?? ''}エリアで空容量の大きい変電所`;
  const samePrefOthers = othersSource
    .filter((o) => o.slug !== sub.slug)
    // ★新規リンクは合計6本以内に収める制約があるため、①の4本＋②の3本＋重複撤去1本で 6本とする
    .slice(0, 3);
  const areaName = firstOf(sub.area);
  const voltageClass = firstOf(sub.voltage_class);
  const ocPossibility = firstOf(sub.oc_possibility);
  const areaSlug = areaName ? AREA_JP_TO_SLUG[areaName] : undefined;
  // Ck-1 A2: 出典リンクは各社の公表ページ（area-meta の landingUrl）。ファイル名は文字で示す
  const sourcePageUrl = areaSlug ? AREA_META[areaSlug]?.landingUrl : undefined;
  const sourceFile = sourceFileName(sub.source_url);

  // 関連の事業者・ニュース・近くの案件（すべてビルド時の JSON。実行時の microCMS 0）
  const relatedNews = await getRelatedNewsForSubstation(place.prefecture || sub.name || '', 5);
  // 依頼AA Phase 4: 半径10km以内の projects（緯度経度のある変電所だけ・ビルド時に計算）
  const nearbyProjects = nearbyProjectsStatic(sub.slug);
  const relatedOpsBadges = relatedOperatorsStatic(operatorName);

  const displayName = displaySubstationName(sub);
  // 見出しの名前（h1・JSON-LD・パンくず）。名称非公開は府県・事業者・No. を 1 つの括弧に（小さな直し便・2026-11-07）。
  // h1 には同名を見分ける語も添える（凍結のページも入れて数える）
  const qualifier = substationNameQualifier(sub.slug);
  const ldName = substationHeadingName(sub, place.prefecture);
  const h1Name = substationHeadingName(sub, place.prefecture, qualifier);
  const basicSentence = substationBasicSentence(sub, operatorName);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Place',
    name: ldName,
    description: `${operatorName ?? ''} ${voltageClass ?? ''} 変電所`.trim(),
    address: place.prefecture
      ? {
          '@type': 'PostalAddress',
          addressRegion: place.prefecture,
          addressCountry: 'JP',
        }
      : undefined,
    publisher: {
      '@type': 'Organization',
      name: siteConfig.organization.name,
      url: siteConfig.organization.url,
    },
    isAccessibleForFree: true,
    // Ck-1 A2: 月次で 404 化する公表ファイルの URL を出さない。公表ページ（利用条件もここから辿れる）を指す
    ...(sourcePageUrl ? { isBasedOn: sourcePageUrl } : {}),
  };

  // BreadcrumbList JSON-LD: トップ > 系統空き容量 > {エリア}エリア > {都道府県} > {変電所名}（都道府県は本文の表と同じ place.prefecture・確定しない設備区分〔関西ローカル系・基幹系統〕は段を出さない・2026-10-30）
  const breadcrumbItems: { name: string; item: string }[] = [
    { name: 'トップ', item: 'https://bess-net.jp/' },
    { name: '系統空き容量', item: 'https://bess-net.jp/grid' },
  ];
  if (areaName && areaSlug) {
    breadcrumbItems.push({
      name: `${areaName}エリア`,
      item: `https://bess-net.jp/grid/${areaSlug}`,
    });
  }
  if (place.prefecture) {
    breadcrumbItems.push({
      name: place.prefecture,
      item: `https://bess-net.jp/grid/prefecture/${encodeURIComponent(place.prefecture)}`,
    });
  }
  breadcrumbItems.push({
    name: ldName,
    item: `https://bess-net.jp/grid/${sub.slug}`,
  });
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbItems.map((b, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: b.name,
      item: b.item,
    })),
  };

  // 数値の表示用
  const capTotal = fmtNum(sub.capacity_total_mw, ' MW');
  const capOp = fmtNum(sub.cap_operational_mw, ' MW');
  const flow = fmtNum(sub.forecast_flow_mw, ' MW');
  // 小さな直し便（2026-11-07）: 関西の算出値（運用容量 − |予想潮流|）が負なら 0 MW と出し、計算値を一文で添える。データは変えない
  const capAvail = fmtNum(shownAvailMw(sub), ' MW');
  const capAvailUpper = fmtNum(shownAvailUpperMw(sub), ' MW');
  const availNeg = negativeAvailCalc(sub);
  const upperNeg = negativeCalcOf(sub.cap_avail_upper_mw, sub);
  const n1Cap = fmtNum(sub.n1_capacity_mw, ' MW');
  const v1 = fmtNum(sub.voltage_primary_kv, ' kV');
  const v2 = fmtNum(sub.voltage_secondary_kv, ' kV');
  const units = fmtNum(sub.units, ' 台');

  const lastUpdated = fmtDate(sub.last_updated);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <SiteHeader />
      <main className="section">
        <article className="section-inner article-detail">
          <p className="article-breadcrumb">
            <Link href="/">トップ</Link> /{' '}
            <Link href="/grid">系統空き容量</Link>
            {areaName && (
              <>
                {' / '}
                {areaSlug ? (
                  <Link href={`/grid/${areaSlug}`}>{areaName}エリア</Link>
                ) : (
                  `${areaName}エリア`
                )}
              </>
            )}
            {place.prefecture && <>{' / '}<Link href={`/grid/prefecture/${encodeURIComponent(place.prefecture)}`}>{place.prefecture}</Link></>}
          </p>

          {/* ヘッダー */}
          <div className="grid-detail-header">
            <div className="grid-detail-tags">
              {operatorName && (
                <span className="grid-tag grid-tag-operator">{operatorName}</span>
              )}
              {areaName && (
                <span className="grid-tag grid-tag-area">{areaName}エリア</span>
              )}
              {voltageClass && (
                <span className="grid-tag grid-tag-voltage">{voltageClass}</span>
              )}
            </div>
            {/* Gr11-⑤(2026-08-25): 印刷ヘッダ（画面では非表示・印刷時のみ。値はデータ側から） */}
            <div className="grid-print-header">
              <div>出典: {operatorName ?? '送配電事業者'} の公表情報（公表日: {lastUpdated}）を蓄電所ネット編集部が整理</div>
              <div>当サイト取込日: {fmtDate(sub.fetched_at)}</div>
              <div>このページのURL: {siteConfig.url}/grid/{sub.slug}</div>
              <div>印刷日時: <span className="grid-print-datetime" /></div>
            </div>
            <h1 className="article-title">{h1Name}</h1>
            <p className="grid-detail-lead">
              {basicSentence}
              {operatorName ?? '事業者情報なし'} 管内
              {place.prefecture ? `・${place.prefecture}` : ''} の{voltageClass ?? '変電所'}
              。系統空き容量・出力制御の可能性・N-1電制適用可否などの公表情報を整理しています。
            </p>
            {/* 鮮度の明示 */}
            <p style={{ fontSize: '15px', color: 'var(--color-muted)', margin: '4px 0 0', textAlign: 'right' }}>
              データ最終更新：<strong>{lastUpdated}</strong>
              <span style={{ margin: '0 6px', opacity: 0.4 }}>|</span>
              <Link href="/tracker/grid" style={{ color: 'inherit', textDecoration: 'underline' }}>
                更新タイムライン
              </Link>
              <span style={{ margin: '0 6px', opacity: 0.4 }}>|</span>
              <GridPrintButton page="grid_detail" />
            </p>
          </div>

          {/* 凍結注記: 初期DOMに表示（#107）。文言は slug ごと（src/data/substations-frozen.json） */}
          {isFrozenSubstation(sub.slug) && (
            <div
              style={{
                margin: '12px 0 20px',
                padding: '12px 16px',
                background: '#fffbeb',
                border: '1px solid #f59e0b',
                borderRadius: 8,
                fontSize: 15,
                lineHeight: 1.8,
              }}
            >
              ⚠ {frozenSubstationNote(sub.slug)}
            </div>
          )}

          {/* Phase 4-pre: 中部 cb-* で緯度経度ありの場合、地図リンク (v21: ?focus= でマーカー自動センター) */}
          {sub.slug.startsWith('cb-') &&
            typeof sub.latitude === 'number' &&
            typeof sub.longitude === 'number' && (
              <div className="grid-map-cta" style={{ margin: '12px 0 20px' }}>
                <Link
                  href={`/grid/chubu/map?focus=${encodeURIComponent(sub.slug)}`}
                  className="grid-area-link"
                  style={{
                    display: 'inline-block',
                    padding: '8px 14px',
                    background: '#f0f9ff',
                    color: '#0066cc',
                    textDecoration: 'none',
                    borderRadius: '6px',
                    border: '1px solid #bfdbfe',
                    fontSize: '15px',
                  }}
                >
                  🗺 中部マップで位置を確認
                </Link>
              </div>
            )}

          {/* (a) 基本情報 */}
          <section className="grid-section">
            <h2 className="grid-section-h2">基本情報</h2>
            <dl className="grid-info-table">
              <dt>変電所名</dt>
              {/* 名称非公開は内部の番号を出さない（表示名）。ほかは一次の表記のまま */}
              <dd>{fmtStr(isUndisclosedSubstation(sub) ? displayName : sub.name)}</dd>
              <dt>送配電事業者</dt>
              <dd>{fmtStr(operatorName)}</dd>
              <dt>エリア</dt>
              <dd>{fmtStr(areaName)}</dd>
              {/* Gr10追補(2026-08-11): 生の原値を「都道府県」として出さない。
                  府県が確定しない社（関西電力送配電・沖縄電力）は「設備区分」として別行で出す。*/}
              <dt>都道府県</dt>
              {/* 関西の府県は公表図・住所の資料から決めたもの。根拠を一言添える（所在地を確かめたとは書かない・2026-11-07） */}
              {/* 九州（2026-11-18）: 確認中は「確認中」・収録の県は「（当サイトの推定）」を添える・供給余力マップで確かめた県は添えない */}
              <dd>
                {place.kyushuPrefectureStatus === 'pending'
                  ? PREF_PENDING_CELL
                  : place.kyushuPrefectureStatus === 'estimated' && place.prefecture
                    ? `${place.prefecture}（当サイトの推定）`
                    : place.prefecture && place.prefectureBasis
                      ? `${place.prefecture}（${kansaiPrefectureBasisLabel(place.prefectureBasis)}）`
                      : place.prefecture && place.prefectureNote
                        ? `${place.prefecture}（${place.prefectureNote}）`
                        : fmtStr(place.prefecture)}
              </dd>
              {place.facilityClass && (
                <>
                  <dt>設備区分</dt>
                  <dd>{place.facilityClass}</dd>
                </>
              )}
              <dt>電圧（一次）</dt>
              <dd>{v1}</dd>
              <dt>電圧（二次）</dt>
              <dd>{v2}</dd>
              <dt>電圧階級</dt>
              <dd>{fmtStr(voltageClass)}</dd>
              <dt>変圧器台数</dt>
              <dd>{units}</dd>
              {sub.external_id && (
                <>
                  <dt>公式変電所No</dt>
                  <dd>{sub.external_id}</dd>
                </>
              )}
            </dl>
            {place.kyushuPrefectureStatus === 'pending' && (
              <p className="grid-source-note" style={{ marginTop: 8 }}>{KYUSHU_PREFECTURE_PENDING_SENTENCE}</p>
            )}
            {/* アクセス議論 §11 案 C（2026-12-05）: 基幹系統の県の出典（所在地の言葉がある一次は、その言葉も出す） */}
            {place.prefectureSource && (
              <p className="grid-source-note" style={{ marginTop: 8 }}>
                都道府県の出典:{' '}
                <a href={place.prefectureSource.url} target="_blank" rel="noopener noreferrer">
                  {place.prefectureSource.title}（{place.prefectureSource.publisher}、{place.prefectureSource.date}）
                </a>
                {place.prefectureSource.place ? `。所在地の記載は「${place.prefectureSource.place}」。` : '。'}
              </p>
            )}
          </section>

          {/* (b) 系統空き容量 */}
          <section className="grid-section">
            <h2 className="grid-section-h2">系統空き容量</h2>
            <dl className="grid-info-table">
              <dt>設備容量（100%×台数）</dt>
              <dd>{capTotal}</dd>
              <dt>運用容量</dt>
              <dd>{capOp}</dd>
              <dt>運用容量制約要因</dt>
              <dd>{fmtStr(sub.op_constraint)}</dd>
              <dt>予想潮流</dt>
              <dd>
                {flow}
                {sub.forecast_flow_mw !== undefined &&
                sub.forecast_flow_mw !== null &&
                sub.forecast_flow_mw < 0 ? (
                  <span className="grid-note">（負＝逆潮流）</span>
                ) : null}
              </dd>
              <dt>空容量（当該設備）</dt>
              <dd>
                <strong>{capAvail}</strong>
                {availNeg && <span className="grid-avail-calc-note">{negativeAvailNote(availNeg)}</span>}
              </dd>
              <dt>空容量（上位系考慮）</dt>
              <dd>
                {capAvailUpper}
                {upperNeg && (
                  <span className="grid-avail-calc-note">
                    {availNeg && upperNeg.computed === availNeg.computed
                      ? `計算値は当該設備と同じ −${Math.abs(upperNeg.computed).toLocaleString('ja-JP', { maximumFractionDigits: 3 })} MW です。`
                      : negativeAvailNote(upperNeg)}
                  </span>
                )}
              </dd>
            </dl>
          </section>

          {/* (c) 出力制御 */}
          <section className="grid-section">
            <h2 className="grid-section-h2">出力制御</h2>
            <dl className="grid-info-table">
              <dt>平常時出力制御の可能性</dt>
              <dd>
                {ocPossibility ? (
                  <span
                    className={`grid-badge ${
                      ocPossibility === '有り'
                        ? 'grid-badge-warn'
                        : 'grid-badge-info'
                    }`}
                  >
                    {ocPossibility}
                  </span>
                ) : (
                  '情報なし'
                )}
              </dd>
              <dt>対象設備（当該設備）</dt>
              <dd>{fmtStr(sub.oc_target_self)}</dd>
              <dt>対象設備（上位系）</dt>
              <dd>{fmtStr(sub.oc_target_upper)}</dd>
            </dl>
          </section>

          {/* (d) ノンファーム接続 / N-1電制 */}
          <section className="grid-section">
            <h2 className="grid-section-h2">ノンファーム接続・N-1電制</h2>
            <dl className="grid-info-table">
              <dt>N-1電制適用可</dt>
              <dd>
                <span className={fmtN1(sub).className}>{fmtN1(sub).label}</span>
              </dd>
              <dt>N-1電制適用可能量</dt>
              <dd>{n1Cap}</dd>
              <dt>ノンファーム接続適用可否</dt>
              <dd>
                <span
                  className={`grid-badge ${
                    sub.non_firm_eligible === true
                      ? 'grid-badge-ok'
                      : 'grid-badge-info'
                  }`}
                >
                  {sub.non_firm_eligible === true
                    ? '対象'
                    : sub.non_firm_eligible === false
                    ? '対象外'
                    : '情報なし'}
                </span>
              </dd>
            </dl>
          </section>

          {/* (e) 系統増強計画 */}
          {sub.reinforcement_plan && sub.reinforcement_plan.trim() && (
            <section className="grid-section">
              <h2 className="grid-section-h2">系統増強計画</h2>
              <p className="grid-prose">{sub.reinforcement_plan}</p>
            </section>
          )}

          {/* 備考 */}
          {sub.notes && sub.notes.trim() && (
            <section className="grid-section">
              <h2 className="grid-section-h2">備考</h2>
              <p className="grid-prose">{sub.notes}</p>
            </section>
          )}

          {/* 災害リスク参考情報（67番 Phase 3 / reinfolib JSON 参照、SSRリクエスト追加なし） */}
          <HazardRiskCard slug={params.slug} />

          {/* Gr4(2026-08-08): この県の蓄電所案件（precompute件数・0件の県は非表示・ゼロfetch） */}
          {place.prefecture && PREF_PROJECT_COUNT[place.prefecture] ? (
            <section className="page-section news-shelf">
              <h2 className="news-shelf-title" style={{ fontSize: 16 }}>この県の蓄電所案件</h2>
              <ul className="lv-invest-rows">
                <li>
                  <Link href={projectsPrefPagePath(place.prefecture)}>
                    {place.prefecture}の蓄電所案件 {PREF_PROJECT_COUNT[place.prefecture]}件 → プロジェクトDB
                  </Link>
                </li>
              </ul>
            </section>
          ) : null}

          {/* Gr9-①(2026-08-09): この条件で探す。
              変電所詳細から /grid/search・県ページへ抜ける導線が1本も無く、1,487ページが行き止まりだった。
              値はフォームの select 実値（area=日本語・operator=正式社名）と一致させる。属性が無い行は出さない。*/}
          <section className="page-section news-shelf">
            <h2 className="news-shelf-title" style={{ fontSize: 16 }}>この条件で探す</h2>
            <ul className="lv-invest-rows">
              {/* Gr10追補: 府県が確定するならその県ページへ（301を経由させない）。
                  確定しないなら行を消さず、同じ位置にエリアページへの導線を置く（行き止まりにしない）。*/}
              {place.prefecture ? (
                <li>
                  <Link href={`/grid/prefecture/${encodeURIComponent(place.prefecture)}`}>
                    {place.prefecture}の変電所をすべて見る
                  </Link>
                </li>
              ) : areaJpForLinks && AREA_JP_TO_SLUG[areaJpForLinks] ? (
                <li>
                  <Link href={`/grid/${AREA_JP_TO_SLUG[areaJpForLinks]}`}>
                    {areaJpForLinks}エリアの変電所をすべて見る
                  </Link>
                </li>
              ) : null}
              {operatorName && (
                <li>
                  <Link
                    href={`/grid/search?operator=${encodeURIComponent(operatorName)}&cap_avail_min=10`}
                  >
                    {operatorName}管内で空容量10MW以上を探す
                  </Link>
                </li>
              )}
              {typeof sub.voltage_primary_kv === 'number' && (
                <li>
                  <Link
                    href={`/grid/search?voltage_min=${sub.voltage_primary_kv}&cap_avail_min=0`}
                  >
                    同じ{sub.voltage_primary_kv}kV以上で空容量がある変電所を探す
                  </Link>
                </li>
              )}
              <li>
                <Link href="/grid/search">条件を指定して探す（詳細検索）</Link>
              </li>
            </ul>
          </section>

          {/* Gr9-②: 同じ県の他の変電所（空容量の大きい順・自ページ除外・precompute・ゼロfetch）。
              ★「近隣」「周辺」とは呼ばない — 座標を持たないため物理的な近さを保証できない。*/}
          {samePrefOthers.length > 0 && (
            <section className="page-section news-shelf">
              <h2 className="news-shelf-title" style={{ fontSize: 16 }}>
                {othersHeading}
              </h2>
              <ul className="lv-invest-rows">
                {samePrefOthers.map((o) => (
                  <li key={o.slug}>
                    <Link href={`/grid/${o.slug}`}>
                      {substationShownName(getListItemBySlug(o.slug) ?? o)}
                      {o.kv != null && ` — ${o.kv}kV`}
                      {o.cap != null && ` ／ 空容量 ${o.cap}MW`}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* (g) 関連事業者 */}
          {relatedOpsBadges.length > 0 && (
            <RelatedOperatorBadges
              operators={relatedOpsBadges}
              title={`${operatorName ?? ''} 関連事業者`.trim() || '関連事業者'}
            />
          )}

          {/* (h) 関連ニュース */}
          {relatedNews.length > 0 && (
            <RelatedNewsList
              news={relatedNews}
              title={`${place.prefecture ?? sub.name} 関連ニュース`}
            />
          )}

          {/* (h-2) 依頼AA Phase 4: 周辺の蓄電所案件（半径10km、最大5件）
              緯度経度なし substation の場合は nearbyProjects が空 → h3 ごと非表示 */}
          {nearbyProjects.length > 0 && (
            <section className="grid-section">
              <h3 className="related-h3">この変電所周辺の蓄電所案件</h3>
              <p style={{ fontSize: 15, color: 'var(--color-muted)', marginBottom: 12 }}>
                {sub.name} の半径 10km 以内に位置する系統用蓄電池プロジェクト（距離が近い順、最大 5件）
              </p>
              <ul className="related-project-list">
                {nearbyProjects.map((p) => {
                  const meta: string[] = [];
                  if (p.outputMw != null) meta.push(`${p.outputMw}MW`);
                  if (p.capacityMwh != null) meta.push(`${p.capacityMwh}MWh`);
                  if (p.prefecture) meta.push(p.prefecture);
                  if (p.status) meta.push(p.status);
                  return (
                    <li key={p.slug} className="related-project-item">
                      <Link href={`/projects/${p.slug}`}>
                        <span className="related-project-name">{p.name}</span>
                        <span className="related-project-meta">
                          約 {p.distanceKm.toFixed(1)}km
                          {meta.length > 0 ? ' / ' + meta.join(' / ') : ''}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* (i) 関連用語（固定） */}
          <RelatedTermBadges
            terms={FIXED_RELATED_TERMS}
            title="関連用語（用語集）"
          />

          {/* (j) v24: 位置情報のご提供セクション (latitude=null の変電所のみ)
              v26: Google Forms 実装前のため、当面はお問い合わせページ (eic-jp.org/contact) 経由で受付 */}
          {(typeof sub.latitude !== 'number' || Number.isNaN(sub.latitude)) && (
            <section className="grid-section grid-location-tips">
              <h2 className="grid-section-h2">📍 位置情報のご提供をお願いします</h2>
              <p>
                この変電所の正確な位置情報（住所・緯度経度）をお持ちですか？
                業界事業者・電力会社のみなさまからのご提供は、業界全体の連系検討プロセス効率化に貢献します。
              </p>
              <p>
                <a
                  href={contactUrl({ campaign: 'grid_detail', position: 'feedback' })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="grid-location-tips-button"
                >
                  🔗 お問い合わせから位置情報を提供する
                </a>
              </p>
              <p className="grid-source-note">
                ※提供情報は蓄電所ネット 編集部が確認後、データベースに反映します。匿名でのご提供も歓迎です。
              </p>
            </section>
          )}

          {/* 系統連系診断CTA（出典セクション直前） */}
          <section style={{
            margin: '24px 0',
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
                ⚡ この変電所で系統連系を診断する
              </p>
              <p style={{ margin: 0, fontSize: '15px', color: '#4b5563', lineHeight: 1.5 }}>
                連系候補変電所の特定・N-1電制の可否・接続コスト概算（平均エンゲージ92秒）
              </p>
            </div>
            <Link
              href={`/tools/grid-connection-check?substation=${encodeURIComponent(sub.slug)}`}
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

          {/* 次の一歩便（2026-10-17）: 運営元からのご案内（本文の後・出典の前。静的な枠で runtime の取得は増えない） */}
          <NextStepBox variant="land" />

          {/* (f) 一次ソース・データ提供元（落とし穴45：明記必須） */}
          <section className="grid-section grid-source-section">
            <h2 className="grid-section-h2">出典・データ提供元</h2>
            <dl className="grid-info-table">
              <dt>データ提供</dt>
              <dd>{fmtStr(operatorName)}</dd>
              <dt>データソース形式</dt>
              <dd>{firstOf(sub.data_source_format) ?? 'CSV'}</dd>
              <dt>データ最終更新日</dt>
              <dd>{lastUpdated}</dd>
              <dt>蓄電所ネット取得日</dt>
              <dd>{fmtDate(sub.fetched_at)}</dd>
              {/* Ck-1 A2: 公表ファイル（月次で名前が変わる CSV/ZIP）への直リンクをやめ、各社の公表ページへ。
                  取り込んだファイルはファイル名と取得日を文字で残す（source_url の原値は microCMS に保持）。 */}
              {sourcePageUrl && (
                <>
                  <dt>一次ソース（公表ページ）</dt>
                  <dd>
                    <a
                      href={sourcePageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="grid-source-link"
                    >
                      {sourcePageUrl}
                    </a>
                  </dd>
                </>
              )}
              {sourceFile && (
                <>
                  <dt>取り込んだ公表ファイル</dt>
                  <dd>
                    {sourceFile}（{fmtDate(sub.fetched_at)} 取得）
                  </dd>
                </>
              )}
            </dl>
            <p className="grid-source-note">
              ※ 本ページの数値は{' '}
              <strong>{operatorName ?? '送配電事業者'}</strong>{' '}
              が公表する予想潮流等情報に基づいています。
              {sourcePageUrl ? (
                <>
                  最新情報は{' '}
                  <a href={sourcePageUrl} target="_blank" rel="noopener noreferrer">
                    公式サイト
                  </a>{' '}
                  でご確認ください。
                </>
              ) : null}
              公表ファイルは月次で差し替わり名前が変わるため、ファイルへは直接リンクしていません。
              データの利用条件・免責事項は各事業者の利用規約に従います。
            </p>
            {/* Gr9(2026-08-09): /tracker/grid は上部のデータ基準日注記に既に置かれており、
                本文内で2回出ていた。リンク総量を増やさないため、この重複行は撤去した。*/}
          </section>

          <p className="back-link">
            {areaSlug && areaName ? (
              <Link href={`/grid/${areaSlug}`}>
                ← {areaName}エリア一覧へ戻る
              </Link>
            ) : (
              <Link href="/grid">← 系統空き容量データベースへ戻る</Link>
            )}
          </p>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}

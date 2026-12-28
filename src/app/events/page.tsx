// /events 業界イベント・展示会カレンダー（依頼AC Phase C）
// - microCMS の policy-events（kind=業界）から取得（2026-08-31 API統合。旧 industry-events は廃止）
// - フィルタ機能はクライアントコンポーネントで実装
// - schema 未作成時 / API エラー時は空配列で graceful fallback
import Link from 'next/link';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import {
  getAllIndustryEvents,
  getLinkCountSafe,
  getExplainerCountSafe,
  type IndustryEvent,
} from '@/lib/microcms';
import EventsCalendarClient from './EventsCalendarClient';
// 市場のページの直しの便（2026-12-08）: 社数はビルドの時の 1 か所から（operator-count.ts）
import { OPERATOR_COUNT_OR_NULL } from '@/lib/operator-count';
import { siteConfig } from '@/lib/site-config';
import { deriveDisplayStatus } from '@/lib/policy-utils';

export const revalidate = 600; // 10分

export const metadata: Metadata = {
  // layout.tsx titleTemplate が自動付与（落とし穴 #86）→「… | 蓄電所ネット」（P2 SEO）
  title: '蓄電池・再エネ 業界イベント・展示会カレンダー',
  // Ck2h §2: 固有のイベント名は並べない（非表示にした「スマートエネルギーWeek」「PV EXPO」「Energy Storage Japan」が残っていた）。
  //   制度運営機関の説明会は /policy-calendar に置く（2026-09-30 ②裁定）ので「OCCTO/JEPX 説明会」も書かない。
  description:
    '系統用蓄電池・再エネ業界の展示会・セミナー・学会・業界団体総会を時系列で一覧表示。大型展示会・業界団体のセミナー・学会の大会等の主要イベントを継続トラック。',
  alternates: { canonical: '/events' },
  openGraph: {
    title: '蓄電池・再エネ 業界イベント・展示会カレンダー',
    description:
      '系統用蓄電池・再エネ業界の展示会・セミナー・学会を時系列で一覧表示。大型展示会・業界団体のセミナー・学会シンポジウム等。',
    type: 'website',
  },
};

export default async function EventsCalendarPage() {
  let items: IndustryEvent[] = [];
  try {
    items = await getAllIndustryEvents();
  } catch {
    // graceful fallback
  }
  // P3: 関連コンテンツの件数を動的参照（トップページと同じ totalCount パターン）。
  // Ck-1a ■2-6: 取れないときは null を返して件数を出さない（固定のフォールバック値は実数と食い違うので使わない）。
  const safeCount = async (fn: () => Promise<{ totalCount: number }>): Promise<number | null> => {
    try {
      const r = await fn();
      return r.totalCount > 0 ? r.totalCount : null;
    } catch {
      return null;
    }
  };
  const [operatorCount, explainerCount, linkCount] = await Promise.all([
    Promise.resolve(OPERATOR_COUNT_OR_NULL), // 事業者は一覧と同じ数（除外を差し引く）。2026-12-08 からビルドの時の数
    getExplainerCountSafe(), // Ck-1b ■6: 解説記事も一覧と同じ数（非表示を差し引く）
    getLinkCountSafe(), // /links は一覧と同じ数（除外を差し引く）。以前は「210件」の焼き込みだった
  ]);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: '業界イベント・展示会カレンダー',
    description: '系統用蓄電池・再エネ業界の展示会・セミナー・学会を時系列で一覧。',
    url: 'https://bess-net.jp/events',
    publisher: {
      '@type': 'Organization',
      name: siteConfig.organization.name,
      url: siteConfig.organization.url,
    },
    numberOfItems: items.length,
  };

  // Event 単位の JSON-LD（最大 10 件）。Ck2h §2（L-EIC-027）: 生の status ではなく、一覧のバッジ・ステータス絞り込みと
  // 同じ deriveDisplayStatus（基準日＝endDate ?? eventDate と JST の今日）で「予定」のものだけにする（#121: 同じ判定を二箇所で作らない）。
  // 生 status が「予定」のまま開催日を過ぎたもの（例: 2026-07-27 の台湾SEETEL × JC-STAR）は「終了」に導出され、EventScheduled で出さない。
  // 開催中（開始日 < 今日 ≤ endDate）は終わっていないので残す。microCMS の status は書き換えない（表示側 derive のみ）。
  const upcomingEvents = items
    .filter((it) => deriveDisplayStatus(it) === '予定')
    .slice(0, 10);
  // P2: ItemList JSON-LD（全件・既存フィールドから機械生成、推測補完しない）
  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: '蓄電池・再エネ 業界イベント・展示会カレンダー',
    numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.title,
      ...(it.officialUrl ? { url: it.officialUrl } : {}),
    })),
  };

  const eventListJsonLd = upcomingEvents.map((it) => ({
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: it.title,
    startDate: it.eventDate,
    endDate: it.endDate || it.eventDate,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: it.venue && it.venue.includes('オンライン')
      ? 'https://schema.org/OnlineEventAttendanceMode'
      : 'https://schema.org/OfflineEventAttendanceMode',
    location: {
      '@type': it.venue && it.venue.includes('オンライン') ? 'VirtualLocation' : 'Place',
      name: it.venue || it.location || '',
      ...(it.location && !it.venue?.includes('オンライン')
        ? { address: it.location }
        : {}),
    },
    organizer: { '@type': 'Organization', name: it.organizer },
    description: it.description || '',
    ...(it.officialUrl ? { url: it.officialUrl } : {}),
  }));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
      />
      {eventListJsonLd.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(eventListJsonLd) }}
        />
      )}
      <SiteHeader />
      <main className="section">
        <div className="section-inner">
          <p className="article-breadcrumb">
            <Link href="/">トップ</Link> / 業界イベント・展示会カレンダー
          </p>
          <div className="section-label">Industry Events Calendar</div>
          <h1 className="section-title">業界イベント・展示会カレンダー</h1>
          <p className="section-desc" style={{ marginBottom: 24 }}>
            系統用蓄電池・再エネ業界の <strong>展示会・セミナー・学会・業界団体総会</strong> を時系列で一覧表示しています。
            事業者の情報収集・営業活動・最新動向把握の起点としてご活用ください。
          </p>
          <p
            className="page-meta"
            style={{
              marginTop: 0,
              marginBottom: 32,
              paddingTop: 0,
              borderTop: 'none',
            }}
          >
            ※ 各イベントの最新詳細・申込状況は主催者公式サイトをご参照ください。
            {/* An-1（2026-09-21）: 運営団体共催のセミナーを収載したため、独立の断り書きに例外の明記を添えた */}
            ※ 当サイトは公開情報を整理した第三者発信であり、各主催者の公式情報とは独立しています（当サイトの運営団体が主催・共催・協力するイベントは、その旨を各項目の説明に明記しています）。
          </p>

          {items.length === 0 ? (
            <div
              className="empty-state"
              style={{
                background: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
                borderRadius: 8,
                padding: 24,
                textAlign: 'center',
              }}
            >
              <p style={{ margin: 0, fontSize: 15 }}>
                業界イベント・展示会カレンダーのデータは準備中です。
              </p>
              <p
                style={{
                  marginTop: 8,
                  fontSize: 15,
                  color: 'var(--color-muted)',
                }}
              >
                データの取得に一時的に失敗した可能性があります。時間をおいて再度お試しください。
              </p>
            </div>
          ) : (
            <EventsCalendarClient items={items} />
          )}

          {/* 内部リンク網状ハブ — 事業者・展示会参加準備の関連コーナー */}
          <section
            style={{
              marginTop: 48,
              padding: 20,
              background: 'var(--color-bg)',
              border: '1px solid var(--color-border)',
              borderRadius: 8,
            }}
          >
            <h2 style={{ fontSize: 16, fontWeight: 700, marginTop: 0, marginBottom: 12 }}>
              関連コンテンツ
            </h2>
            <p style={{ fontSize: 15, color: 'var(--color-muted)', marginTop: 0, marginBottom: 12 }}>
              展示会参加・営業活動・業界研究を深めるための関連リソース:
            </p>
            <ul style={{ fontSize: 15, lineHeight: 1.9, paddingLeft: 20, margin: 0 }}>
              <li>
                <Link href="/operators">事業者ナビ（EPC・O&M・PCS・電池メーカー等{operatorCount != null ? ` ${operatorCount}社` : ''}）</Link>
              </li>
              <li>
                <Link href="/projects">蓄電所一覧（国内の事例）</Link>
              </li>
              <li>
                <Link href="/policy-calendar">政策・法制度カレンダー（パブコメ・重要会議）</Link>
              </li>
              <li>
                <Link href="/explainer">解説記事（市場制度・参入手順{explainerCount != null ? ` ${explainerCount}本` : ''}）</Link>
              </li>
              <li>
                <Link href="/faq">業界用語よくある質問（FAQ）</Link>
              </li>
              <li>
                <Link href="/links">お役立ちサイト（業界団体・公的機関{linkCount != null ? ` ${linkCount}件` : ''}）</Link>
              </li>
            </ul>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

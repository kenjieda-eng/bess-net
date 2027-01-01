/**
 * 国別市場ページ 共通コンポーネント
 * (依頼BC、5カ国共通テンプレート)
 *
 * Server Component (静的データのみ)
 */

import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import CorrectionHistory from '@/components/CorrectionHistory';
import { GLOBAL_MARKETS, GLOBAL_MARKETS_AS_OF, GLOBAL_MARKETS_UPDATED_ON, type CountryKey } from '@/data/global-markets';
import { siteConfig } from '@/lib/site-config';

export default function CountryMarketPage({ countryKey }: { countryKey: CountryKey }) {
  const m = GLOBAL_MARKETS[countryKey];

  // JSON-LD Article
  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: `${m.name} 蓄電池市場概況`,
    description: m.overview,
    author: { '@type': 'Organization', name: siteConfig.organization.name, url: siteConfig.organization.url },
    publisher: { '@type': 'Organization', name: siteConfig.organization.name, url: siteConfig.organization.url },
    datePublished: '2026-05-15',
    dateModified: GLOBAL_MARKETS_UPDATED_ON,
    mainEntityOfPage: `https://bess-net.jp/global/${countryKey}`,
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'トップ', item: 'https://bess-net.jp/' },
      { '@type': 'ListItem', position: 2, name: '海外5市場ハブ', item: 'https://bess-net.jp/global' },
      { '@type': 'ListItem', position: 3, name: `${m.name} 市場`, item: `https://bess-net.jp/global/${countryKey}` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <SiteHeader />
      <main className="section">
        {/* Tier 2/3 UI 統一: max-w 1320 (5 国共通) */}
        <div className="section-inner" style={{ maxWidth: 1320 }}>
          <p className="article-breadcrumb">
            <Link href="/">トップ</Link> / <Link href="/global">海外5市場ハブ</Link> / {m.name}
          </p>
          <div className="section-label">海外市場 · {m.nameEn}</div>
          <h1 className="section-title">{m.flag} {m.name} 蓄電池市場概況</h1>
          <p className="section-desc text-base lg:text-lg" style={{ marginBottom: 24, lineHeight: 1.7 }}>{m.overview}</p>

          {/* 主要指標カード */}
          <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12, marginBottom: 24 }}>
            <Card label="いまの累積" value={m.cumulative.value} note={m.cumulative.note} accent />
            <Card label="先の見通し・目標" value={m.outlook.value} note={m.outlook.note} accent />
          </section>

          {/* EDA #3 (依頼36): CountryMarketPage depth 2/3 + レイアウト充実化 — 5 国共通 1 ファイル */}

          {/* ハイライト */}
          <section style={{ marginBottom: 40 }}>
            <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 14 }}>ハイライト</h2>
            <ul style={{ fontSize: 16, lineHeight: 1.8, paddingLeft: 22 }}>
              {m.highlights.map((h, i) => (<li key={i} style={{ marginBottom: 6 }}>{h}</li>))}
            </ul>
          </section>

          {/* 主要政策 */}
          <section style={{ marginBottom: 40 }}>
            <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 14 }}>主要政策</h2>
            <ul style={{ fontSize: 16, lineHeight: 1.8, paddingLeft: 22 }}>
              {m.topPolicies.map((p, i) => (<li key={i} style={{ marginBottom: 6 }}>{p}</li>))}
            </ul>
          </section>

          {/* 主要プレイヤー */}
          <section style={{ marginBottom: 40 }}>
            <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 14 }}>主要プレイヤー</h2>
            <ul style={{ fontSize: 16, lineHeight: 1.8, paddingLeft: 22 }}>
              {m.keyPlayers.map((p, i) => (<li key={i} style={{ marginBottom: 6 }}>{p}</li>))}
            </ul>
          </section>

          {/* 価格動向 */}
          <section style={{ marginBottom: 32, padding: 20, background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 8 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginTop: 0, marginBottom: 10 }}>価格動向</h2>
            <p style={{ fontSize: 16, lineHeight: 1.7, margin: 0 }}>{m.priceTrend}</p>
          </section>

          {/* 日本との比較 */}
          <section style={{ marginBottom: 32, padding: 20, background: 'rgba(0, 102, 204, 0.05)', border: '1px solid var(--color-accent)', borderRadius: 8 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginTop: 0, marginBottom: 10 }}>日本市場との比較</h2>
            <p style={{ fontSize: 16, lineHeight: 1.7, margin: 0 }}>{m.japanComparison}</p>
          </section>

          {/* 備考 */}
          {m.notes && (
            <section style={{ marginBottom: 32 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 10 }}>備考</h2>
              <p style={{ fontSize: 15, lineHeight: 1.7, color: 'var(--color-muted)' }}>{m.notes}</p>
            </section>
          )}

          {/* 出典（2026-12-31 の半期更新から、リンクで出す） */}
          <section style={{ marginBottom: 32 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 10 }}>出典</h2>
            <ul style={{ fontSize: 15, lineHeight: 1.7, paddingLeft: 22, margin: 0 }}>
              {m.sources.map((s) => (
                <li key={s.url} style={{ marginBottom: 6, overflowWrap: 'anywhere' }}>
                  {s.publisher}: <a href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a>（{s.date}）
                </li>
              ))}
            </ul>
          </section>

          {/* 他国へのナビ */}
          <section style={{ marginTop: 40, padding: 20, background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 8 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginTop: 0, marginBottom: 10 }}>他の海外市場</h2>
            <ul style={{ fontSize: 16, lineHeight: 1.9, paddingLeft: 22, margin: 0 }}>
              {(['us', 'eu', 'cn', 'in', 'au'] as CountryKey[]).filter((k) => k !== countryKey).map((k) => (
                <li key={k}>
                  <Link href={`/global/${k}`}>{GLOBAL_MARKETS[k].flag} {GLOBAL_MARKETS[k].name} 蓄電池市場概況</Link>
                </li>
              ))}
              <li><Link href="/global">海外5市場ハブ (一覧)</Link></li>
            </ul>
          </section>

          <p style={{ fontSize: 15, color: 'var(--color-muted)', marginTop: 16, lineHeight: 1.7 }}>
            ※ 編集部が、上の出典などの公表資料に基づき作成 ({GLOBAL_MARKETS_AS_OF} 時点)。最新の値は出典で確かめてください。
          </p>

          {/* 訂正履歴便（2026-10-16）: 記事末の「訂正履歴」。記録が無いときは何も出さない */}
          <CorrectionHistory path={`/global/${countryKey}`} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

function Card({ label, value, note, accent }: { label: string; value: string; note?: string; accent?: boolean }) {
  return (
    // EDA #3 (依頼36): カード depth 2/3 — label 11→14、value 18→24 + tabular-nums
    <div style={{
      padding: 16, border: '1px solid var(--color-border)', borderRadius: 8,
      background: accent ? 'rgba(0, 102, 204, 0.06)' : 'transparent',
    }}>
      <div style={{ fontSize: 15, color: 'var(--color-muted)', marginBottom: 6 }}>{label}</div>
      <div className="tabular-nums" style={{ fontSize: 24, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{value}</div>
      {note && <div style={{ fontSize: 14, color: 'var(--color-muted)', marginTop: 6, lineHeight: 1.6 }}>{note}</div>}
    </div>
  );
}

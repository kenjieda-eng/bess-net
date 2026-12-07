/**
 * /industry — 業界分析ハブ (Sprint 4 後半 4 ハブの集約 index)
 *
 * 設計:
 *   - Server Component（ISR 86400秒）
 *   - industry群分析2026-07-15 P1: 今週の業界ハイライト＋5機能カードの「今日の1数字」チップ
 *     - チップの大半はローカル precompute（industry-map / operator-ranking / jepx-spot）＝取得0
 *     - ハイライトとトラッカー7日更新件数のみ 最小 microCMS クエリ（8req/86,400秒＝約0.006req/分・#98域外）
 */

import Link from 'next/link';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { PLAYERS, RELATIONS } from '@/data/industry-map';
// Lc-2 ■1: JEPX の出所表記（条文で出所明示が利用の条件）。文言とリンク先は eic-license.ts に一本化（#119）
import { jepxNoticeLines, JEPX_TOP } from '@/lib/eic-license';
import { lastValidPointAsOf, todayJst } from '@/lib/eic-date';
import { getSubsidyList, getSubstationList, getOperatorList, getProjectList } from '@/lib/microcms';
import { isExcludedSubsidy } from '@/data/subsidies-excluded';
import { isExcludedOperator } from '@/lib/operators-excluded';

// 「最新更新」ハイライトで拾わないレコード（補助金・事業者の除外リスト）
function isHiddenRecord(axis: string, slug: string | undefined): boolean {
  if (axis === '補助金') return isExcludedSubsidy(slug);
  if (axis === '事業者') return isExcludedOperator(slug);
  return false;
}
import operatorRanking from '@/data/operator-ranking.json';
import jepxHokkaido from '@/data/eic/jepx-spot-hokkaido.json';
import jepxTohoku from '@/data/eic/jepx-spot-tohoku.json';
import jepxTokyo from '@/data/eic/jepx-spot-tokyo.json';
import jepxChubu from '@/data/eic/jepx-spot-chubu.json';
import jepxHokuriku from '@/data/eic/jepx-spot-hokuriku.json';
import jepxKansai from '@/data/eic/jepx-spot-kansai.json';
import jepxChugoku from '@/data/eic/jepx-spot-chugoku.json';
import jepxShikoku from '@/data/eic/jepx-spot-shikoku.json';
import jepxKyushu from '@/data/eic/jepx-spot-kyushu.json';

export const revalidate = 86400;

export const metadata: Metadata = {
  // layout titleTemplate が「 | 蓄電所ネット」を自動付与（#88）
  title: '蓄電池 業界分析ハブ（カオスマップ × JEPX × 海外5市場 × トラッカー × Top50）',
  description: '蓄電所事業の業界分析5機能を一覧。業界カオスマップ・JEPXハブ・海外5市場ハブ・業界トラッカー・事業者Top50ランキング。当サイト独自の構造可視化基盤、無料公開・登録不要。',
  alternates: { canonical: '/industry' },
  openGraph: {
    title: '蓄電池 業界分析ハブ（カオスマップ × JEPX × 海外5市場 × トラッカー × Top50）',
    description: '業界構造 × スポット市場 × 海外比較 × 更新トラッカー × Top50ランキング',
    type: 'website',
    images: ['/og-image.png'],
  },
};

// ── 「今日の1数字」導出（ローカル precompute・焼き込みゼロ） ──────────────
type JepxJson = { points: { date: string; value: number | null }[] };
const JEPX_AREAS: JepxJson[] = [
  jepxHokkaido, jepxTohoku, jepxTokyo, jepxChubu, jepxHokuriku,
  jepxKansai, jepxChugoku, jepxShikoku, jepxKyushu,
] as JepxJson[];

/**
 * Lc-2 ■1(c): 出所表記はカタログの license_notice を逐語で出すのが原則だが、
 * jepx-spot-* は上流（eic-data-pipeline）で license_notice が空（2026-09-20 実測・9系列とも）。
 * カタログが埋まるまでは JEPX の条文に基づく既定文を出す（jepxNoticeLines が自動で切り替える）。
 */
const JEPX_SOURCE_LINE = jepxNoticeLines(
  (JEPX_AREAS[0] as unknown as { meta?: { license_notice?: string } }).meta?.license_notice,
).join(' ');

/** 9エリアの最新スポット値平均（¥/kWh）と最新日付（実行日 JST 以前の点に限る・Ck-1a ■2-12） */
function jepxLatestAvg(runDate: string): { avg: number; date: string } | null {
  const lasts: { date: string; value: number }[] = [];
  for (const s of JEPX_AREAS) {
    const p = lastValidPointAsOf(s.points ?? [], runDate);
    if (p) lasts.push(p);
  }
  if (!lasts.length) return null;
  const avg = lasts.reduce((a, b) => a + b.value, 0) / lasts.length;
  const date = lasts.map((l) => l.date).sort().pop()!;
  return { avg, date };
}

const RANKING = operatorRanking as {
  generatedAt: string;
  totalProjects: number;
  ranking: { operator: string; totalCapacityMwh: number }[];
};

export default async function IndustryHubPage() {
  const safeFetch = async <T,>(fn: () => Promise<T>, fallback: T): Promise<T> => {
    try { return await fn(); } catch { return fallback; }
  };

  // 今週の業界ハイライト＋トラッカー7日更新件数（最小クエリ: 4軸 ×（最新1件＋7日件数）＝8req/86,400秒）
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const axes = [
    { key: '補助金', href: '/tracker/subsidy', fn: getSubsidyList },
    { key: '系統', href: '/tracker/grid', fn: getSubstationList },
    { key: '事業者', href: '/tracker/ag', fn: getOperatorList },
    { key: '案件', href: '/tracker/pf', fn: getProjectList },
  ] as const;

  const [latests, counts7d] = await Promise.all([
    Promise.all(axes.map((a) =>
      safeFetch(async () => {
        // Ck-1a ■1: 非表示（除外リスト）のレコードを「最新」に拾わないよう数件取って先頭の可視レコードを使う
        const r = await a.fn({ limit: 5, orders: '-updatedAt', fields: 'name,slug,updatedAt' } as any);
        const it = ((r as any).contents ?? []).find((c: { slug?: string }) => !isHiddenRecord(a.key, c.slug));
        return it ? { axis: a.key, href: a.href, name: it.name as string, updatedAt: it.updatedAt as string } : null;
      }, null)
    )),
    Promise.all(axes.map((a) =>
      safeFetch(async () => {
        // 補助金直し便 10-16: 非表示（除外リスト）のレコードが 7 日以内に更新されても件数に入れない。
        //   除外リストを持つ軸（補助金・事業者）だけ slug を取って引く（それ以外は従来どおり件数だけ・limit 0）。
        const hasHidden = a.key === '補助金' || a.key === '事業者';
        const r = await a.fn({ limit: hasHidden ? 100 : 0, fields: hasHidden ? 'slug' : 'id', filters: `updatedAt[greater_than]${sevenDaysAgo}` } as any);
        const hidden = hasHidden ? ((r as any).contents ?? []).filter((c: { slug?: string }) => isHiddenRecord(a.key, c.slug)).length : 0;
        return ((r as any).totalCount as number) - hidden;
      }, 0)
    )),
  ]);

  const highlights = latests
    .filter((h): h is NonNullable<typeof h> => h !== null)
    .sort((a, b) => (a.updatedAt > b.updatedAt ? -1 : 1))
    .slice(0, 3);
  const updates7d = counts7d.reduce((a, b) => a + b, 0);

  const jepx = jepxLatestAvg(todayJst());
  const top1 = RANKING.ranking[0];

  // 5機能カード（「今日の1数字」チップ付き・全てコード導出）
  const HUBS = [
    {
      href: '/map/industry-chaos',
      title: '業界カオスマップ',
      // Ck2h §3: 件数を焼き込まない（旧「主要50+社…35件の関係」・#121）。チップ・/map/industry-chaos と同じ PLAYERS.length / RELATIONS.length
      desc: `主要${PLAYERS.length}社を11カテゴリで整理 + ${RELATIONS.length}件の関係 (出資/EPC/セル供給/オフテイク等) で業界構造を可視化。Matrix view + Force graph。`,
      tag: '構造',
      chip: `掲載 ${PLAYERS.length}社`,
    },
    {
      href: '/market/jepx',
      title: 'JEPX ハブ',
      // 模擬データの置き換えの便（2026-12-07）: 旧「9エリア × 過去30日 × 30分単位 = 12,960データポイント」は作りものの数字の説明だった。本物の日次の値の説明に
      desc: '9 エリアとシステムプライスの日次の値。直近 30 日の価格推移、エリア × 日のヒートマップ、月ごとの平均、値差の試算。',
      tag: '市場',
      chip: jepx ? `最新スポット平均 ${jepx.avg.toFixed(1)}円/kWh（${jepx.date.slice(5)}）` : undefined,
    },
    {
      href: '/global',
      title: '海外5市場ハブ',
      desc: '米国/EU/中国/インド/豪州の蓄電池市場概況。市場規模 (2025累積〜2030予測) × 主要政策 × 主要プレイヤー × 日本との比較。',
      tag: '海外',
      chip: '収録 5市場',
    },
    {
      href: '/tracker',
      title: '業界トラッカー (4軸)',
      desc: '補助金・系統 (変電所8,200+)・事業者 (540+)・プロジェクトDB の更新を時系列タイムラインで一望。',
      tag: '時系列',
      chip: updates7d > 0 ? `直近7日 更新${updates7d.toLocaleString('en-US')}件` : undefined,
    },
    {
      href: '/industry/top50',
      title: '事業者 Top50 ランキング',
      desc: `国内 BESS 事業者を総蓄電容量（MWh）で順位付け。bess-net プロジェクトDB（${RANKING.totalProjects}件）の build 時集計。容量・件数・展開都道府県数を一覧。`,
      tag: 'ランキング',
      chip: top1 ? `首位 ${top1.totalCapacityMwh.toLocaleString('en-US')}MWh` : undefined,
    },
  ];

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: '蓄電所業界 業界分析ハブ',
    description: '業界カオスマップ・JEPXハブ・海外5市場ハブ・業界トラッカー・Top50ランキングの5機能',
    numberOfItems: HUBS.length,
    itemListElement: HUBS.map((h, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: h.title,
      description: h.desc,
      url: `https://bess-net.jp${h.href}`,
    })),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'トップ', item: 'https://bess-net.jp/' },
      { '@type': 'ListItem', position: 2, name: '業界分析', item: 'https://bess-net.jp/industry' },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <SiteHeader />
      <main className="section">
        {/* Tier 1 UI 統一: max-w 1320 (data.eic-jp.org Phase B-C 規約) */}
        <div className="section-inner" style={{ maxWidth: 1320 }}>
          <p className="article-breadcrumb">
            <Link href="/">トップ</Link> / 業界分析
          </p>
          <div className="section-label">当サイト独自 · 業界分析5機能</div>
          <h1 className="section-title">蓄電池 業界分析ハブ</h1>
          {/* Tier 1 UI 統一 #1: 本文 text-base lg:text-lg (16-18px) */}
          <p className="section-desc text-base lg:text-lg" style={{ marginBottom: 24, lineHeight: 1.7 }}>
            蓄電所業界の<strong>構造・市場・海外・時系列・ランキング</strong>を 5 機能で可視化。
            業界カオスマップ・JEPXハブ・海外5市場ハブ・業界トラッカー・Top50ランキングへの入口です。
            すべて無料公開・登録不要。
          </p>

          {/* P1a: 今週の業界ハイライト（トラッカー系の直近更新・コード導出。0件時は非表示） */}
          {highlights.length > 0 && (
            <section
              style={{
                marginBottom: 24,
                padding: 16,
                background: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
                borderRadius: 8,
              }}
            >
              <h2 style={{ fontSize: 16, fontWeight: 700, marginTop: 0, marginBottom: 10 }}>
                今週の業界ハイライト
              </h2>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: 15, lineHeight: 1.9 }}>
                {highlights.map((h) => (
                  <li key={h.axis}>
                    <span style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--color-muted)', fontWeight: 600, marginRight: 8 }}>
                      {h.updatedAt.slice(0, 10)}
                    </span>
                    <span style={{
                      fontSize: 12, padding: '2px 8px', borderRadius: 4, marginRight: 8,
                      background: '#d6e4ff', color: '#346', fontWeight: 600,
                    }}>{h.axis}</span>
                    {h.name} を更新
                    {' '}
                    <Link href={h.href} style={{ fontSize: 15, fontWeight: 600 }}>タイムラインへ →</Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, marginBottom: 32 }}>
            {HUBS.map((h) => (
              <Link key={h.href} href={h.href} style={{
                display: 'block', padding: 16, border: '1px solid var(--color-border)',
                borderRadius: 8, textDecoration: 'none', color: 'inherit', background: 'white',
              }}>
                <div style={{
                  fontSize: 12, display: 'inline-block', padding: '1px 6px',
                  background: '#d6e4ff', color: '#346', borderRadius: 3, marginBottom: 4,
                }}>{h.tag}</div>
                <h2 style={{ fontSize: 17, fontWeight: 700, margin: '4px 0 8px' }}>{h.title}</h2>
                {/* P1b: 今日の1数字チップ（コード導出） */}
                {h.chip && (
                  <div style={{
                    display: 'inline-block', fontSize: 13, fontWeight: 700, padding: '2px 10px',
                    borderRadius: 999, background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#15803d',
                    marginBottom: 8, fontVariantNumeric: 'tabular-nums',
                  }}>
                    {h.chip}
                  </div>
                )}
                <p style={{ fontSize: 15, lineHeight: 1.7, margin: 0, color: 'var(--color-text)' }}>{h.desc}</p>
                <div style={{ fontSize: 13, color: 'var(--color-accent)', marginTop: 8 }}>開く →</div>
              </Link>
            ))}
          </div>

          {/* ─── Lc-2 ■1: カードの数字の出所 ───────────────────────────────────
              JEPX 著作権条項は「利用する場合は、出所を明示した上でご利用下さい」と出所明示を利用の条件にしている。
              このページは 9 エリアのスポット価格から作った数値をチップに出しながら、出所表記が 1 件も無かった
              （2026-09-20 実測: ビルド済 HTML 本文の「出典」「出所」「ライセンス」いずれも 0 件）。
              リンクは JEPX「リンクについて」の但書「・トップページ以外のページへのリンク」に従いトップ固定。
              ★カードは <Link> 全体がクリック領域なので、注記はカードの外に置く（<a> の入れ子＝verify:linkify が落ちる）。 */}
          <section style={{ padding: 16, background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 6, marginBottom: 16 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginTop: 0, marginBottom: 8 }}>上の数字の出所</h2>
            <p style={{ fontSize: 14, lineHeight: 1.8, margin: 0, color: 'var(--color-text)' }}>
              ・「最新スポット平均」: {JEPX_SOURCE_LINE}{' '}
              データ取得は{' '}
              <a href="https://data.eic-jp.org/catalog?domain=power" target="_blank" rel="noopener noreferrer">
                EIC Data (data.eic-jp.org)
              </a>{' '}
              経由で、エリア別の日次平均をさらに 9 エリアで単純平均した加工値です（各エリアの約定価格そのものではありません）。
              一次情報は{' '}
              <a href={JEPX_TOP} target="_blank" rel="noopener noreferrer">
                JEPX 公式サイト
              </a>
              。
              <br />
              {/* ★件数は焼き込まない（チップ側は PLAYERS.length 等で動的導出しているので、
                  ここに数字を書くと同じ意味の値の二重管理になる・CLAUDE.md「件数・数値は動的参照」）。 */}
              ・カードの「掲載◯社」「直近7日 更新◯件」「首位 ◯MWh」: 蓄電所ネットのデータベース（元情報は各事業者・自治体・報道等の公表資料）に基づく自社集計です。
            </p>
          </section>

          <section style={{ padding: 16, background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 6 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginTop: 0, marginBottom: 8 }}>ツール (実務支援5機能)</h2>
            <ul style={{ fontSize: 15, lineHeight: 1.8, paddingLeft: 20, margin: 0 }}>
              <li><Link href="/tools/irr-simulator">蓄電池 IRR シミュレーター</Link></li>
              <li><Link href="/tools/subsidy-match">補助金マッチング</Link></li>
              <li><Link href="/tools/grid-connection-check">系統連系診断</Link></li>
              <li><Link href="/tools/fire-risk-check">火災リスク自己診断</Link></li>
              <li><Link href="/tools/capacity-market-bid">容量市場応札試算</Link></li>
              <li><Link href="/tools">ツール一覧</Link></li>
              <li>
                制度の仕組み（EIC Data 教材）:{' '}
                <a href="https://data.eic-jp.org/insight/jp-power-markets-three-layers?utm_source=bess-net&utm_medium=referral&utm_campaign=edu_cluster" target="_blank" rel="noopener noreferrer">
                  電力市場の3層：スポット・容量・需給調整の読み方 ↗
                </a>
              </li>
            </ul>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

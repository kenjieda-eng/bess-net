/**
 * /dashboard/market — マーケットデータダッシュボード (EIC Data 統合)
 *
 * 設計 (CLAUDE.md §0 鉄則完全準拠):
 *   - 鉄則 #2 SSR 外部 API 0: build 時 precompute 済 src/data/eic/*.json を import のみ
 *   - 鉄則 #3 単一ページ
 *   - 鉄則 #4 ピーク負荷: ランタイム 0 req/分
 *   - L-JEPX-UI-002 section-inner 上書き (maxWidth 1320)
 *
 * 構成 (3 セクション):
 *   - 電源構成: METI（発電・需要・再エネ比率）
 *   - 燃料価格: Fuel（LNG/原油/石炭/ガス）
 *   - 金融指標: JGB + US Treasury + 為替
 * ★2026-12-08（市場のページの直しの便）: 系列の数を文字で書かない（数はカタログから数える）。
 *   旧「29 系列」「USD/JPY 4 系列」は、為替が 6 系列（EUR/JPY・EUR/USD が増えた）になった後も残り、本文の 31 系列と食い違っていた。
 *   ページの上に、週次メモと月報への入口（MarketReportLinks）を置いた（ヘッダーの「マーケット」の行き先がこのページのため）。
 */

import Link from 'next/link';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import CorrectionHistory from '@/components/CorrectionHistory';
import MarketDataPanel from '@/components/dashboard/MarketDataPanel';
import { getIndicatorsByIdPrefix, getSeriesMany } from '@/lib/eic-data';
import { EIC_DATA_DISCLAIMER } from '@/lib/cite-helpers';
import { siteConfig } from '@/lib/site-config';
import { todayJst } from '@/lib/eic-date';
import MarketReportLinks from '@/components/MarketReportLinks';

export const revalidate = 86400; // 24h ISR

export const metadata: Metadata = {
  // layout titleTemplate が「 | 蓄電所ネット」を自動付与（#88）
  title: '電源構成・燃料価格・金利 — 蓄電池事業のマクロ指標ダッシュボード',
  description:
    '電気事業者の電源別の発電量（経済産業省 電力調査統計）・国際燃料価格（World Bank Pink Sheet）・金融指標（国債利回り・米国債利回り・為替）を EIC Data 経由で一元可視化。引用可能 (APA/BibTeX/Chicago)。業界レポート2026 の引用基盤、無料公開・登録不要。',
  alternates: { canonical: '/dashboard/market' },
  openGraph: {
    title: '電源構成・燃料価格・金利 — 蓄電池事業のマクロ指標ダッシュボード',
    description: '電源構成・国際燃料価格・金融指標を EIC Data 経由で統合',
    type: 'website',
    images: ['/og-image.png'],
  },
};

// ─── 鮮度・サマリー導出ヘルパ（実データからコード導出・焼き込み禁止 L-EIC-027） ───
import type { SeriesData } from '@/types/eic';

/** セクション内全系列の非 null 最新データ月（YYYY-MM） */
function latestDataMonthOf(series: SeriesData[], runDate: string): string | undefined {
  let max = '';
  for (const s of series) {
    for (const p of s.points) {
      // Ck-1a ■2-12: 実行日（JST）より後の点は数えない（src/lib/eic-date.ts）
      if (p.value != null && p.date.slice(0, 10) <= runDate && p.date > max) max = p.date;
    }
  }
  return max ? max.slice(0, 7) : undefined;
}

/** 系列の末尾2つの非 null 点（最新値＋前回値） */
function lastTwoValid(s: SeriesData | undefined, runDate: string): { last?: { date: string; value: number }; prev?: { date: string; value: number } } {
  if (!s) return {};
  const pts = s.points.filter((p): p is { date: string; value: number } => p.value != null && p.date.slice(0, 10) <= runDate);
  return { last: pts[pts.length - 1], prev: pts[pts.length - 2] };
}

export default async function MarketDashboardPage() {
  // Ck-1a ■2-12: 実行日（JST）をここで 1 回だけ決め、最新月・最新値・引用の取得日の頭打ちに使う
  const runDate = todayJst();
  // 電源構成 (METI 12 系列)
  const metiIndicators = await getIndicatorsByIdPrefix('meti-');
  const metiSeries = await getSeriesMany(metiIndicators.map((i) => i.id));

  // 燃料 7 系列
  const fuelIndicators = await getIndicatorsByIdPrefix('fuel-');
  const fuelSeries = await getSeriesMany(fuelIndicators.map((i) => i.id));

  // 金融 (JGB + US Treasury + FX = 10 系列)
  const jgbIndicators = await getIndicatorsByIdPrefix('jgb-');
  const usTreasuryIndicators = await getIndicatorsByIdPrefix('us-treasury-');
  const fxIndicators = await getIndicatorsByIdPrefix('fx-');
  const financeSeries = await getSeriesMany([
    ...jgbIndicators.map((i) => i.id),
    ...usTreasuryIndicators.map((i) => i.id),
    ...fxIndicators.map((i) => i.id),
  ]);

  // 業界レポート 2026 で参照されるカバレッジ
  const totalSeries = metiSeries.length + fuelSeries.length + financeSeries.length;

  // P1b: セクション毎のデータ最新月（系列実値からコード導出）
  const metiLatestMonth = latestDataMonthOf(metiSeries, runDate);
  const fuelLatestMonth = latestDataMonthOf(fuelSeries, runDate);
  const financeLatestMonth = latestDataMonthOf(financeSeries, runDate);
  // P1c 燃料注記の月表記も実データ導出（焼き込み禁止。供給元復旧時は自動追従し、注記撤去は別タスク）
  const fuelLatestMonthJa = fuelLatestMonth
    ? `${fuelLatestMonth.slice(0, 4)}年${Number(fuelLatestMonth.slice(5, 7))}月`
    : undefined;
  // Stage3同梱: 「確認中」括弧書きは月齢>2ヶ月のときのみ表示（鮮度連動・L-EIC-027 コード導出）
  const nowD = new Date();
  const fuelMonthAge = fuelLatestMonth
    ? (nowD.getFullYear() - Number(fuelLatestMonth.slice(0, 4))) * 12 +
      (nowD.getMonth() + 1 - Number(fuelLatestMonth.slice(5, 7)))
    : Number.POSITIVE_INFINITY;
  const fuelStaleSuffix = fuelMonthAge > 2 ? '（データ供給元の公表状況を確認中）' : '';

  // P2a: 蓄電所事業者向けサマリー3指標（既存ロードデータからコード導出・追加取得なし）
  const summaryItems = [
    {
      label: '日本 LNG 輸入価格（CIF）',
      ...lastTwoValid(fuelSeries.find((s) => s.id === 'fuel-lng-jp-cif'), runDate),
      unit: '$/MMBtu',
      deltaLabel: '前月比',
      deltaUnit: '$',
      digits: 2,
    },
    {
      label: 'JGB 10年金利（新発）',
      ...lastTwoValid(financeSeries.find((s) => s.id === 'jgb-10y-yield'), runDate),
      unit: '%',
      deltaLabel: '前日比',
      deltaUnit: 'pt',
      digits: 3,
    },
    {
      label: '再エネ比率（電気事業者の報告分）',
      ...lastTwoValid(metiSeries.find((s) => s.id === 'meti-renewables-share'), runDate),
      unit: '%',
      deltaLabel: '前月比',
      deltaUnit: 'pt',
      digits: 1,
    },
  ].filter((it) => it.last);

  // JSON-LD Dataset schema × 3
  const datasetSchemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'Dataset',
      name: `日本電源構成データ (月次、${metiSeries.length} 系列)`,
      description: '経済産業省 電力調査統計に基づく、電気事業者の電源別の発電量・需要・再エネ比率の月次データセット。家の屋根の太陽光や自家発電などは入らないため、日本全体の電源構成とは数え方が違う。',
      url: 'https://bess-net.jp/dashboard/market#power',
      isBasedOn: {
        '@type': 'Dataset',
        name: `EIC Data METI ${metiSeries.length} 系列`,
        url: 'https://data.eic-jp.org/catalog?domain=power',
        description: `一般社団法人エネルギー情報センターのデータ基盤「EIC Data」が提供する経済産業省 電力調査統計由来の月次 ${metiSeries.length} 系列（発電源別・需要・再エネ比率）。電気事業者の報告分。`,
        creator: { '@type': 'Organization', name: 'EIC Data（一般社団法人エネルギー情報センター）', url: 'https://data.eic-jp.org/' },
        license: 'https://data.eic-jp.org/citation-policy',
      },
      publisher: { '@type': 'Organization', name: siteConfig.organization.name, url: siteConfig.organization.url },
      creator: { '@type': 'Organization', name: '経済産業省', url: 'https://www.enecho.meti.go.jp/' },
      license: 'https://www.meti.go.jp/main/rules.html',
      isAccessibleForFree: true,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Dataset',
      name: `国際燃料価格 (月次、${fuelSeries.length} 系列)`,
      description: 'World Bank Pink Sheet 月次公表値。LNG/原油 (Brent/Dubai/WTI)/石炭/天然ガス (Henry Hub/TTF)',
      url: 'https://bess-net.jp/dashboard/market#fuel',
      isBasedOn: {
        '@type': 'Dataset',
        name: `EIC Data Fuel ${fuelSeries.length} 系列`,
        url: 'https://data.eic-jp.org/catalog?domain=fuel',
        description: `「EIC Data」が提供する国際燃料価格の月次 ${fuelSeries.length} 系列。World Bank Pink Sheet由来のLNG・原油・石炭・天然ガス価格を収録し、蓄電池事業の市場環境分析に利用できる。`,
        creator: { '@type': 'Organization', name: 'EIC Data（一般社団法人エネルギー情報センター）', url: 'https://data.eic-jp.org/' },
        license: 'https://data.eic-jp.org/citation-policy',
      },
      publisher: { '@type': 'Organization', name: siteConfig.organization.name, url: siteConfig.organization.url },
      creator: { '@type': 'Organization', name: 'World Bank', url: 'https://www.worldbank.org/' },
      license: 'https://www.worldbank.org/en/about/legal/terms-and-conditions',
      isAccessibleForFree: true,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Dataset',
      name: `金融指標 (日次/月次、${financeSeries.length} 系列)`,
      description: `JGB 利回り ${jgbIndicators.length} 系列 + US Treasury ${usTreasuryIndicators.length} 系列 + 為替 ${fxIndicators.length} 系列。蓄電池 IRR シミュレーターの割引率連動 + マクロ要因分析の基礎`,
      url: 'https://bess-net.jp/dashboard/market#finance',
      isBasedOn: {
        '@type': 'Dataset',
        name: `EIC Data Finance ${financeSeries.length} 系列`,
        url: 'https://data.eic-jp.org/catalog?domain=finance',
        description: `「EIC Data」が提供する金融・マクロの日次・月次 ${financeSeries.length} 系列。為替・金利・米国指標など、系統用蓄電池事業の経済性評価に関わる基礎データを収録。`,
        creator: { '@type': 'Organization', name: 'EIC Data（一般社団法人エネルギー情報センター）', url: 'https://data.eic-jp.org/' },
        license: 'https://data.eic-jp.org/citation-policy',
      },
      publisher: { '@type': 'Organization', name: siteConfig.organization.name, url: siteConfig.organization.url },
      creator: { '@type': 'Organization', name: '財務省 + 日本銀行 + FRED', url: 'https://www.mof.go.jp/jgbs/' },
      // Ck-1 A3: 旧 /copyright/index.htm は 404。財務省の「著作権・リンク等について」（公共データ利用規約 PDL1.0 の記載あり）
      license: 'https://www.mof.go.jp/about_mof/notice/index.html',
      isAccessibleForFree: true,
    },
  ];

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'トップ', item: 'https://bess-net.jp/' },
      { '@type': 'ListItem', position: 2, name: 'マーケットデータ', item: 'https://bess-net.jp/dashboard/market' },
    ],
  };

  return (
    <>
      {datasetSchemas.map((schema, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <SiteHeader />
      <main className="section">
        {/* Tier 1 UI 統一: max-w 1320 (L-JEPX-UI-002) */}
        <div className="section-inner" style={{ maxWidth: 1320 }}>
          <p className="article-breadcrumb">
            <Link href="/">トップ</Link> / マーケットデータ
          </p>
          <div className="section-label">当サイト独自 · マーケットデータハブ</div>
          <h1 className="section-title">電源構成・燃料価格・金利 — 蓄電池事業のマクロ指標ダッシュボード</h1>
          {/* Tier 1 UI 統一: text-base lg:text-lg */}
          <p className="section-desc text-base lg:text-lg" style={{ marginBottom: 16, lineHeight: 1.7 }}>
            <strong>電源別の発電量と需要</strong> ({metiSeries.length} 系列) + <strong>国際燃料価格</strong> ({fuelSeries.length} 系列) +{' '}
            <strong>金融指標</strong> ({financeSeries.length} 系列) = <span className="tabular-nums" style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 700 }}>{totalSeries}</span> 系列を一元可視化。
            蓄電所事業の判断材料に。
            データは <a href="https://data.eic-jp.org/" target="_blank" rel="noopener noreferrer">EIC Data (data.eic-jp.org)</a> 経由で取得、引用可能 (APA / BibTeX / Chicago)。
            業界レポート2026 の引用基盤、無料公開・登録不要。
          </p>
          {/* P1a: 取得ジョブ日とデータ鮮度の混同を解消（dashboard-market分析2026-07-12） */}
          <p style={{ fontSize: 15, color: 'var(--color-muted)', marginBottom: 20 }}>
            データ取得: 毎朝 8:00 JST（系列により公表ラグ・更新停止があります。各セクションにデータ最新月を表示）
          </p>

          {/* 市場のページの直しの便（2026-12-08）: JEPX の週次メモと月報への入口（ヘッダーの「マーケット」から来た人向け） */}
          <MarketReportLinks level={2} />

          {/* P2a: 蓄電所事業者向けサマリー（既存ロードデータからコード導出・追加取得なし） */}
          {summaryItems.length > 0 && (
            <section
              aria-label="蓄電所事業者向けサマリー"
              style={{
                marginBottom: 32,
                padding: 16,
                background: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
                borderRadius: 8,
              }}
            >
              <h2 style={{ fontSize: 16, fontWeight: 700, marginTop: 0, marginBottom: 12 }}>
                蓄電所事業者向けサマリー
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                {summaryItems.map((it) => {
                  const delta = it.last && it.prev ? it.last.value - it.prev.value : null;
                  return (
                    <div
                      key={it.label}
                      style={{
                        padding: '10px 14px',
                        background: 'var(--color-bg-card, #fff)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 6,
                      }}
                    >
                      <div style={{ fontSize: 13, color: 'var(--color-muted)', marginBottom: 4 }}>{it.label}</div>
                      <div className="tabular-nums" style={{ fontSize: 20, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                        {it.last!.value.toFixed(it.digits)} <span style={{ fontSize: 15, fontWeight: 500 }}>{it.unit}</span>
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--color-muted)', marginTop: 2 }}>
                        {delta !== null && (
                          <span style={{ color: delta > 0 ? '#b91c1c' : delta < 0 ? '#15803d' : 'var(--color-muted)', fontWeight: 600 }}>
                            {it.deltaLabel} {delta > 0 ? '+' : ''}{delta.toFixed(it.digits)} {it.deltaUnit}
                          </span>
                        )}
                        <span style={{ marginLeft: 6 }}>（{it.last!.date.slice(0, 7)} 時点）</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <p style={{ fontSize: 15, marginTop: 10, marginBottom: 0 }}>
                金利は蓄電池投資の割引率の前提になります →{' '}
                <Link href="/tools/irr-simulator">蓄電池 IRR シミュレーターで事業性を試算</Link>
              </p>
            </section>
          )}

          {/* セクション 1: 電源構成 */}
          <MarketDataPanel
            anchorId="power"
            title="電源構成 (METI 電力調査統計)"
            description="電気事業者から報告のあった発電所の、電源別の発電量と需要の月次データです。家の屋根の太陽光や自家発電などは入らないため、割合は日本全体の電源構成とは違います。"
            series={metiSeries}
            defaultUnit="GWh"
            sourceUrl="https://www.enecho.meti.go.jp/statistics/electric_power/ep002/results.html"
            sourceName="経済産業省 電力調査統計"
            csvDir="enecho-power"
            latestDataMonth={metiLatestMonth}
            runDate={runDate}
            readingGuide="再エネ比率の上昇は出力制御・価格変動の増加要因であり、蓄電池の裁定機会と調整力需要の背景データです。"
            freshnessNote="※ 出典（METI 電力調査統計）の公表は4〜6ヶ月遅れのため、最新月が過去になります（構造的なもので正常です）。"
          />

          {/* セクション 2: 燃料価格 */}
          <MarketDataPanel
            anchorId="fuel"
            title="国際燃料価格 (World Bank Pink Sheet)"
            description="LNG・原油 (Brent/Dubai/WTI)・石炭・天然ガスの月次価格。業界レポート2026 第 2 章「マクロ要因」の基礎データ。"
            series={fuelSeries}
            defaultUnit="$"
            sourceUrl="https://www.worldbank.org/en/research/commodity-markets"
            sourceName="World Bank Pink Sheet"
            csvDir="fuel"
            latestDataMonth={fuelLatestMonth}
            runDate={runDate}
            readingGuide="燃料価格は卸電力（JEPX）価格の主要ドライバーで、蓄電池の充放電スプレッドに影響します。"
            freshnessNote={fuelLatestMonthJa ? `※ 現在 ${fuelLatestMonthJa}分までの掲載です${fuelStaleSuffix}。` : undefined}
          />

          {/* セクション 3: 金融指標 */}
          <MarketDataPanel
            anchorId="finance"
            title="金融指標 (JGB + US Treasury + USD/JPY)"
            description="日本国債 (JGB 10y/30y) + 米国債 (Treasury 2y/5y/10y/30y) + 為替 (USD/JPY 月中平均/末/高/安)。蓄電池 IRR の割引率連動 + マクロ要因分析の基礎データ。"
            series={financeSeries}
            defaultUnit="%"
            sourceUrl="https://www.mof.go.jp/jgbs/reference/interest_rate/"
            sourceName="財務省 国債金利情報 + FRED + 日本銀行"
            csvDir="finance"
            latestDataMonth={financeLatestMonth}
            runDate={runDate}
            readingGuide="金利は蓄電池投資の割引率・資金調達コストの前提です。IRR シミュレーターの割引率設定の参考にどうぞ。"
          />

          <section style={{
            marginTop: 32, padding: 16,
            background: 'var(--color-bg)',
            border: '1px solid var(--color-border)', borderRadius: 6,
          }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginTop: 0, marginBottom: 8 }}>関連 (当サイト独自機能)</h2>
            <ul style={{ fontSize: 15, lineHeight: 1.8, paddingLeft: 20, margin: 0 }}>
              <li><Link href="/market/jepx">JEPX スポット価格ハブ</Link> — 9 エリアとシステムプライスの日次の値・値差の試算</li>
              <li><Link href="/tools/irr-simulator">蓄電池 IRR シミュレーター</Link> — 割引率の参考に金融指標を活用</li>
              <li><Link href="/explainer/lcoe-and-power-mix">LCOEと日本の電源構成の解説</Link> — 日本全体の電源の割合と、電源別の発電コスト</li>
              <li><Link href="/reports/2026">業界レポート2026</Link> — 本編公開中（全10章）</li>
              <li><Link href="/industry">業界分析ハブ</Link> — カオスマップ・JEPX・海外 5 市場・トラッカー・Top50 の入口</li>
              <li><a href="https://data.eic-jp.org/" target="_blank" rel="noopener noreferrer">EIC Data (一次データソース)</a></li>
            </ul>
          </section>

          <p style={{ fontSize: 15, color: 'var(--color-muted)', marginTop: 16, lineHeight: 1.7 }}>
            {EIC_DATA_DISCLAIMER}
          </p>
          {/* 記事末の「訂正履歴」（電源構成の数え方の訂正） */}
          <CorrectionHistory path="/dashboard/market" />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

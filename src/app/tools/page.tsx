/**
 * /tools — ツール一覧 HUB ページ
 *
 * 現在: IRR シミュレーター (依頼AM)
 * 将来: 補助金マッチ、系統連系チェック等のツールを追加予定
 */

import Link from 'next/link';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { siteConfig } from '@/lib/site-config';
import substationsIndex from '@/data/substations/index.json';
import subsidiesData from '@/data/subsidies.json';
// Ck-1 A5: 容量市場の年度範囲はカタログから（「対象実需給年度」を明記・範囲を焼き込まない）
import { CAPACITY_MARKET_NATIONAL as CMN } from '@/lib/capacity-market-defaults';
// ATB の年はカタログ（蓄電池 CAPEX 系列の版）から。焼き込むと版の着地で取り残される（2026-10-02 ATB 2025 追随）
import { ATB_BATTERY_LABEL } from '@/lib/nrel-atb-reference';
import { ledgerSheetLabels, LEDGER_SHEETS, LEDGER_CHECKLIST_ITEMS } from '@/lib/asset-ledger-spec';
import { ASSET_CHECK_AXES, ASSET_CHECK_QUESTIONS } from '@/data/asset-check-questions';
import { NOTICE_PERIODS, NOTICE_ZONES } from '@/lib/noise-check';
import { LIMITS as RV_LIMITS } from '@/lib/residual-value-calc';
// T1 実装便: 入札ベンチマークの範囲（月数・期間）はカタログの月次から（焼き込まない）
import { monthlyCoverageYms } from '@/lib/eprx-monthly';
import { CAP_NEAR_RATIO } from '@/lib/balancing-benchmark-calc';
import { contactUrl } from '@/lib/contact-link';

// 件数はローカル JSON から動的参照（焼き込み drift 防止・tools分析2026-07-09 変更3。microCMS 0 req）
const SUBSTATION_TOTAL = (substationsIndex as { total: number }).total;
const SUBSIDY_COUNT = (subsidiesData as unknown[]).length;
// 資産台帳テンプレート: 記録用シートの数と 08 の項目数（焼き込まない）
const LEDGER_RECORD_SHEETS = LEDGER_SHEETS.length;
const LEDGER_CHECKLIST_COUNT = LEDGER_CHECKLIST_ITEMS.length;
const BENCH_YMS = monthlyCoverageYms();
const benchYm = (ym: string) => `${Number(ym.slice(0, 4))}年${Number(ym.slice(5, 7))}月`;

export const revalidate = 86400;

export const metadata: Metadata = {
  title: 'ツール一覧 — 蓄電所事業の実務ツール',
  description:
    '系統用蓄電池プロジェクトの IRR シミュレーター等、業界事業者向けの実務ツールを無料・登録不要で提供。',
  alternates: { canonical: '/tools' },
  openGraph: {
    title: 'ツール一覧 — 蓄電所事業の実務ツール',
    description: '蓄電池IRRシミュレーター等、業界事業者向けの実務ツール集',
    type: 'website',
  },
};

const tools = [
  // 並び順: GA4 2026-06-01〜07-09 表示回数順・tools分析2026-07-09（P2）
  // バッジ: 「業界唯一」撤去→事実バッジへ差替（L-EIC-019・tools分析2026-07-09 P1）
  {
    slug: 'grid-connection-check',
    title: '系統連系診断',
    badge: `全国10社・${SUBSTATION_TOTAL.toLocaleString('en-US')}変電所DB`,
    available: true,
    description:
      `日本全国 ${SUBSTATION_TOTAL.toLocaleString('en-US')} 変電所の公表データから、希望地点・出力に最適な連系候補を Top 5 即時抽出。haversine 距離計算 + 空き容量・N-1 電制・出力制御リスクの総合スコアリング。CSV エクスポート / URL 共有対応。`,
  },
  {
    slug: 'irr-simulator',
    title: '蓄電池IRRシミュレーター',
    badge: '無料・登録不要',
    available: true,
    description:
      '系統用蓄電池プロジェクトの IRR・NPV・ペイバック期間を、収益を単純加算する簡易モデルで概算（無料）。3 シナリオ (楽観/標準/悲観) 並列計算、目標の利回りから払える価格の上限の逆算、感応度分析、CSV エクスポート対応。',
  },
  {
    slug: 'fire-risk-check',
    title: '蓄電池火災リスク自己診断',
    badge: 'UL9540A 準拠・25問',
    available: true,
    description:
      'UL9540A / NFPA 855 / 消防法 観点で 25 問セルフチェック。セル選定・PCS・建屋・運用・緊急対応の 5 カテゴリで総合スコア + 優先改善 Top 5 を即時算出。',
  },
  {
    slug: 'capacity-market-bid',
    title: '容量市場応札試算',
    badge: 'OCCTO 実データ連携（54件）',
    available: true,
    description:
      `容量市場メインオークションの応札価格を 9 エリア × 対象実需給年度 ${CMN.firstFy}〜${CMN.lastFy} の実績（出典: OCCTO 公表値 / data.eic-jp.org）から推定。推奨応札レンジ + 落札確率 + 想定収入を即時試算。`,
  },
  {
    slug: 'subsidy-match',
    title: '蓄電池補助金マッチング',
    badge: `補助金DB連携（${SUBSIDY_COUNT}件）`,
    available: true,
    description:
      `所在地・用途・容量・事業者種別で ${SUBSIDY_COUNT} 件の補助金から Top 10 を即時マッチング。SII・自治体・民間ローン横断、スコアリング型で透明性も担保。CSV エクスポート / URL 共有対応。`,
  },
  {
    slug: 'balancing-revenue',
    title: '需給調整 収益シナリオ（蓄電池）',
    badge: 'EPRX 実約定価格・6商品',
    available: true,
    description:
      '需給調整市場 6 商品（一次〜三次②・複合）の蓄電池落札単価（EPRX 実績）に落札率・容量を掛けた概算年間収益を試算。前提次第で大きく変わる感応度ツール（L-EIC-018）。Phase 2 で実落札量対応予定。',
  },
  {
    slug: 'lcoe-lcos',
    title: 'LCOE・LCOS計算機',
    badge: `${ATB_BATTERY_LABEL} 準拠`,
    available: true,
    description:
      `系統用蓄電池の LCOS（均等化蓄電原価）と太陽光・風力・原子力等の電源別 LCOE を前提条件から試算。${ATB_BATTERY_LABEL} 基準（米国前提）、コスト内訳・電源別比較・NREL参考値の並列表示。`,
  },
  {
    // T1 実装便（2026-10-08）: 範囲と閾値は定義（eprx-monthly・balancing-benchmark-calc）から
    slug: 'balancing-benchmark',
    title: '需給調整 入札ベンチマーク（蓄電池）',
    badge: 'EPRX 月次平均・ブラウザ内',
    available: true,
    description:
      `自社の月ごとの平均落札単価と約定率を、EPRX 公表の月次平均（全電源・蓄電池）で計算した場合と比べ、差を月別と期間合計で出します（${BENCH_YMS.length ? `${benchYm(BENCH_YMS[0])}〜${benchYm(BENCH_YMS[BENCH_YMS.length - 1])}` : ''}）。蓄電池の月次平均が上限の ${Math.round(CAP_NEAR_RATIO * 100)}% 以上の月に「上限付近」の印。運用の評価ではありません。単価・約定率・容量はサイトに残りません。`,
  },
  {
    // T3 台帳便（2026-10-08）: 配布物（xlsx）。表示数はページと同じ定義（src/lib/asset-ledger-spec.ts）から
    slug: 'asset-ledger',
    title: '系統用蓄電所 資産台帳テンプレート',
    badge: 'xlsx・無料・登録不要',
    available: true,
    description:
      `${ledgerSheetLabels()}の記録を 1 ファイルにまとめる xlsx テンプレート（記録用 ${LEDGER_RECORD_SHEETS} シート）。売却や借入の相談で確かめられそうな ${LEDGER_CHECKLIST_COUNT} 項目の一覧つき。入力データは当サイトに送られません。`,
  },
  {
    // T2 実装便（2026-10-10）: 評価軸セルフチェック。問数・軸数は定義（src/data/asset-check-questions.ts）から
    slug: 'asset-check',
    title: '蓄電所 評価軸セルフチェック',
    badge: '棚卸し・ブラウザ内・保存しない',
    available: true,
    description:
      `系統用蓄電所の買い手・貸し手・保険者が確かめる項目を、${ASSET_CHECK_AXES.map((a) => a.label).join('／')}の ${ASSET_CHECK_AXES.length} 軸 ${ASSET_CHECK_QUESTIONS.length} 問で棚卸し。軸ごとの整備済みの割合と、未整備の問いの「次にやること」と一次。評価・格付けではありません。入力は保存も送信もしません。`,
  },
  {
    // T5 騒音便（2026-10-12）: 区域・時間の区分は告示の定数（src/lib/noise-check.ts）から
    slug: 'noise-check',
    title: '蓄電所の騒音・離隔の目安チェッカー',
    badge: '距離減衰・告示の範囲・ブラウザ内',
    available: true,
    description:
      `PCS・変圧器・空調・送風機などの騒音レベル（仕様の値と測定距離）と台数から、敷地の境界線などでの合成レベルを距離減衰で概算し、騒音規制法の規制基準の範囲（告示の ${NOTICE_ZONES.length} 区域 × ${NOTICE_PERIODS.map((p) => p.label).join('／')}）と並べる目安。送風機・空気圧縮機には特定施設（施行令 別表第一）の注記。設計・測定・自治体への確認の代わりにはなりません。入力は保存も送信もしません。`,
  },
  {
    // T7 実装便（2026-10-15）: 入力はすべて利用者（既定値なし）。年数の範囲は定義（src/lib/residual-value-calc.ts）から
    slug: 'residual-value',
    title: '蓄電所 残存価値の試算',
    badge: '割引現在価値・既定値なし・ブラウザ内',
    available: true,
    description:
      `残りの運転年数（${RV_LIMITS.years.min}〜${RV_LIMITS.years.max} 年）・直近 12 か月の収入と費用と、シナリオ A／B／C ごとの収入の変化・使える容量の減り・費用の変化・割引率を入れると、残りの期間のキャッシュフローを割り引いた値を 3 列で並べます。値はすべて利用者が入れます。鑑定・査定・売買価格の目安ではありません。入力は保存も送信もしません。`,
  },
];

export default function ToolsHubPage() {
  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'ツール一覧',
    description: '蓄電所事業の実務ツール集',
    url: 'https://bess-net.jp/tools',
    publisher: {
      '@type': 'Organization',
      name: siteConfig.organization.name,
      url: siteConfig.organization.url,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />
      <SiteHeader />
      <main className="section">
        {/* Tier 2/3 UI 統一: max-w 1320 (L-JEPX-UI-002) */}
        <div className="section-inner" style={{ maxWidth: 1320 }}>
          <p className="article-breadcrumb">
            <Link href="/">トップ</Link> / ツール
          </p>
          <div className="section-label">Tools — 実務ツール</div>
          <h1 className="section-title">ツール一覧</h1>
          <p className="section-desc text-base lg:text-lg" style={{ marginBottom: 32, lineHeight: 1.7 }}>
            系統用蓄電池プロジェクトの事業性検討・補助金マッチング等、業界事業者向けの
            <strong>実務ツール</strong>を無料・登録不要で提供します。ブラウザ完結のツールと、ダウンロードして手元で使うテンプレート（xlsx）があります。
          </p>

          <div
            style={{
              display: 'grid',
              // 是正便 10-13 ■4: 320px 幅で 8px はみ出していた（T5 報告 (6)）→ 列の最小幅を画面幅で頭打ち
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))',
              gap: 16,
              marginBottom: 32,
            }}
          >
            {tools.map((t) => {
              const card = (
                <div
                  style={{
                    padding: 20,
                    background: 'var(--color-bg-card, #fff)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 8,
                    opacity: t.available ? 1 : 0.6,
                    cursor: t.available ? 'pointer' : 'default',
                    transition: 'all 0.15s',
                    height: '100%',
                  }}
                >
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '2px 10px',
                      fontSize: 12,
                      fontWeight: 600,
                      borderRadius: 4,
                      background: t.available ? 'var(--color-accent, #0066cc)' : '#888',
                      color: '#fff',
                      marginBottom: 10,
                    }}
                  >
                    {t.badge}
                  </span>
                  <h3
                    style={{
                      fontSize: 16,
                      fontWeight: 700,
                      marginTop: 0,
                      marginBottom: 8,
                    }}
                  >
                    {t.title}
                  </h3>
                  <p
                    style={{
                      fontSize: 15,
                      lineHeight: 1.6,
                      color: 'var(--color-text)',
                      margin: 0,
                    }}
                  >
                    {t.description}
                  </p>
                  {t.available && (
                    <p
                      style={{
                        marginTop: 12,
                        fontSize: 15,
                        fontWeight: 600,
                        color: 'var(--color-accent, #0066cc)',
                      }}
                    >
                      使ってみる →
                    </p>
                  )}
                </div>
              );
              return t.available ? (
                <Link key={t.slug} href={`/tools/${t.slug}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                  {card}
                </Link>
              ) : (
                <div key={t.slug}>{card}</div>
              );
            })}
          </div>

          <section
            style={{
              padding: 16,
              background: 'var(--color-bg)',
              border: '1px solid var(--color-border)',
              borderRadius: 8,
              fontSize: 15,
              color: 'var(--color-muted)',
            }}
          >
            <p style={{ margin: 0 }}>
              ※ ツール群は Sprint 3 以降で順次拡充予定。リクエストは{' '}
              <a
                href={contactUrl({ campaign: 'tools_index', position: 'feedback' })}
                target="_blank"
                rel="noopener noreferrer"
              >
                編集部
              </a>{' '}
              までお気軽にどうぞ。
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

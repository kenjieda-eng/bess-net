/**
 * /anken — 蓄電所の流通案件（全国）リード獲得ページ（66番→anken Phase1）
 *
 * 設計:
 *   - microCMS 不使用・静的（鉄則#2/#98）。一覧/本文は SSR で初期HTML描画（#103）。
 *   - 特定回避（匿名・k匿名）: 所在=地方ブロック、規模/時期=概括化、住所・座標・実日付なし。
 *   - 法務: 中立・取り次ぎ／コンサル（媒介・代理しない・有償化方針）。CTA は外部 eic-jp.org/contact。
 *   - intent別CTA（買→/anken/buy・売→/anken/sell・相談→contact）＋下層4本へ導線。
 *   - 全国の一覧とセカンダリーの節（2026-12-09・EDAさん 12/9 09:04「ダミーでいいから全国にしてほしい」「セカンダリーも生まれつつあることも伝わるように」）:
 *     - 案件の例は北海道〜九州の 9 エリアを 1 つの表に並べる。中部は実例（実取扱案件の匿名抜粋）、ほかのエリアはサンプル
 *       （実在の特定案件ではない＝L-EIC-019）。行ごとに「実例」「サンプル」の札を付け、実在の案件と見分けがつかない形にはしない。
 *     - 沖縄は載せない（JEPX のスポット市場のエリアに無く、系統用蓄電池の流通案件の例として現実的でない）。四国は /projects に実例があるので残す。
 *     - 傾向の棒は実例だけから数える（サンプルを集計に混ぜない）。
 *     - 稼働中の蓄電所の売買（セカンダリー）の節は、src/data/deals.json（/tracker/deals と同じデータ）の「発表の時点で稼働中」の行から出す。
 *       件数・行は焼き込まない。並び・見出しは /tracker/deals と同じ関数（sortDeals・dealHeading）。当サイトが関わった取引ではないこと、
 *       仲介・紹介するものではないことを同じ枠に書く（/tracker/deals の「このページの案件の売買を仲介・紹介するものではありません。」にそろえる）。
 *     - 日本語の文の途中に JSX の改行由来の半角空白を入れないよう、足した段落は文字列で書く。
 */

import Link from 'next/link';
// 市場のページの直しの便（2026-12-08）: 社数はビルドの時の 1 か所から（operator-count.ts）
import { OPERATOR_COUNT_OR_NULL } from '@/lib/operator-count';
import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import AnkenContactCTA from '@/components/AnkenContactCTA';
// セカンダリーの節（2026-12-09）: 売買・出資の公表事例（/tracker/deals と同じデータ・同じ並びと見出しの関数）
import { DEALS_FILE, dealDateLabel, dealHeading, kindsLabel, sortDeals } from '@/lib/deals';
// 変電所の件数は /grid のカードと同じ値（precompute の summary.total・凍結除外）から出す。焼き込まない（#121・Ck2d ■7）
import substationsIndex from '@/data/substations/index.json';
const SUBSTATION_TOTAL_STR = (substationsIndex as unknown as { summary: { total: number } }).summary.total.toLocaleString('en-US');

export const revalidate = 86400;

export const metadata: Metadata = {
  title: '蓄電所の流通案件（全国）｜売買・連系枠確保済案件の取り次ぎ',
  description:
    '北海道から九州まで、全国の蓄電所開発案件（連系枠確保済の2MW/8MWh級中心）の例を匿名で掲載。稼働中の蓄電所の売買（セカンダリー）の公表事例もまとめています。買いたい・売りたい・相談したい方へ、一般社団法人エネルギー情報センターが中立的に案件元へお取り次ぎします。',
  robots: { index: true, follow: true },
  alternates: { canonical: '/anken' },
  openGraph: {
    title: '蓄電所の流通案件（全国）｜売買・連系枠確保済案件の取り次ぎ | 蓄電所ネット',
    description:
      '全国の蓄電所開発案件の例と、稼働中の蓄電所の売買（セカンダリー）の公表事例。買いたい・売りたい・相談したい方へ、中立的に案件元へお取り次ぎ。',
    type: 'website',
    images: ['/og-image.png'],
  },
};

// ─────────────────────────────────────────────────────────────
// 実例 10 件（静的配列 / microCMS 不使用）— 中部エリアの実取扱案件の匿名抜粋
// 特定回避: 所在=地方ブロック、規模/時期=概括化、実日付・座標なし
// ─────────────────────────────────────────────────────────────
type AnkenRow = {
  id: string; area: string; scale: string; chikumoku: string;
  kukaku: string; hazard: string; status: string; renkei: string;
};

const ANKEN_DATA: AnkenRow[] = [
  { id: 'A', area: '中部', scale: '約2MW/8MWh', chikumoku: '宅地系',         kukaku: '都市計画区域外',    hazard: '特記なし',       status: '土地契約済・連系枠確保進行',   renkei: '〜6ヶ月' },
  { id: 'B', area: '中部', scale: '約2MW/8MWh', chikumoku: '農地系',         kukaku: '市街化調整区域',    hazard: '要確認（土砂）', status: '土地契約済・農地転用申請中',   renkei: '6〜12ヶ月' },
  { id: 'C', area: '中部', scale: '約2MW/8MWh', chikumoku: '山林・原野系',   kukaku: '市街化調整区域',    hazard: '要確認（砂防）', status: '土地契約済・負担金入金済',     renkei: '12ヶ月超' },
  { id: 'D', area: '中部', scale: '約2MW/8MWh', chikumoku: '農地系',         kukaku: '市街化調整区域',    hazard: '特記なし',       status: '土地契約済・連系枠確保進行',   renkei: '6〜12ヶ月' },
  { id: 'E', area: '中部', scale: '約2MW/8MWh', chikumoku: '宅地/雑種地系',  kukaku: '都市計画区域外',    hazard: '特記なし',       status: '土地契約済・連系枠確保進行',   renkei: '〜6ヶ月' },
  { id: 'F', area: '中部', scale: '約2MW/8MWh', chikumoku: '山林系',         kukaku: '市街化調整区域',    hazard: '特記なし',       status: '土地契約済・負担金入金済',     renkei: '12ヶ月超' },
  { id: 'G', area: '中部', scale: '約2MW/8MWh', chikumoku: '農地・山林混在', kukaku: '都市計画区域外',    hazard: '要確認（洪水）', status: '土地契約済・連系枠確保進行',   renkei: '12ヶ月超' },
  { id: 'H', area: '中部', scale: '約2MW/8MWh', chikumoku: '雑種地系',       kukaku: '市街化調整区域',    hazard: '特記なし',       status: '土地契約済・連系枠確保進行',   renkei: '6〜12ヶ月' },
  { id: 'I', area: '中部', scale: '約2MW/8MWh', chikumoku: '宅地系',         kukaku: '都市計画区域外',    hazard: '特記なし',       status: '土地契約済・負担金入金済',     renkei: '〜6ヶ月' },
  { id: 'J', area: '中部', scale: '約2MW/8MWh', chikumoku: '農地系',         kukaku: '市街化調整区域',    hazard: '要確認（土砂）', status: '土地契約済・農地転用申請中',   renkei: '12ヶ月超' },
];

// 他エリアの案件イメージ（サンプル例・実在の特定案件ではない＝L-EIC-019）
// 市場で想定される典型パターンを匿名・概括化して例示（座標・住所・実日付なし）。
// 2026-12-09: 実例と同じ欄（ハザード・「土地契約済・」）にそろえ、行数を /projects のエリアごとの多さに寄せて 13 → 17 行に
// （関東・関西・中国・九州に 1 行ずつ足した）。沖縄は載せない。
type SampleRow = Omit<AnkenRow, 'id'>;
const SAMPLE_DATA: SampleRow[] = [
  { area: '北海道', scale: '約2MW/8MWh', chikumoku: '山林系',         kukaku: '都市計画区域外', hazard: '特記なし',       status: '土地契約済・連系枠確保進行', renkei: '12ヶ月超' },
  { area: '北海道', scale: '約2MW/8MWh', chikumoku: '農地系',         kukaku: '市街化調整区域', hazard: '特記なし',       status: '土地契約済・負担金入金済',   renkei: '6〜12ヶ月' },
  { area: '東北',   scale: '約2MW/8MWh', chikumoku: '農地系',         kukaku: '市街化調整区域', hazard: '要確認（洪水）', status: '土地契約済・農地転用申請中', renkei: '6〜12ヶ月' },
  { area: '東北',   scale: '約2MW/8MWh', chikumoku: '宅地系',         kukaku: '都市計画区域外', hazard: '特記なし',       status: '土地契約済・連系枠確保進行', renkei: '〜6ヶ月' },
  { area: '関東',   scale: '約2MW/8MWh', chikumoku: '宅地/雑種地系',  kukaku: '市街化調整区域', hazard: '特記なし',       status: '土地契約済・連系枠確保進行', renkei: '〜6ヶ月' },
  { area: '関東',   scale: '約2MW/8MWh', chikumoku: '雑種地系',       kukaku: '都市計画区域外', hazard: '特記なし',       status: '土地契約済・負担金入金済',   renkei: '6〜12ヶ月' },
  { area: '関東',   scale: '約2MW/8MWh', chikumoku: '農地系',         kukaku: '市街化調整区域', hazard: '要確認（洪水）', status: '土地契約済・農地転用申請中', renkei: '12ヶ月超' },
  { area: '北陸',   scale: '約2MW/8MWh', chikumoku: '農地系',         kukaku: '市街化調整区域', hazard: '特記なし',       status: '土地契約済・連系枠確保進行', renkei: '6〜12ヶ月' },
  { area: '関西',   scale: '約2MW/8MWh', chikumoku: '宅地系',         kukaku: '都市計画区域外', hazard: '特記なし',       status: '土地契約済・連系枠確保進行', renkei: '〜6ヶ月' },
  { area: '関西',   scale: '約2MW/8MWh', chikumoku: '山林系',         kukaku: '市街化調整区域', hazard: '要確認（土砂）', status: '土地契約済・連系枠確保進行', renkei: '12ヶ月超' },
  { area: '関西',   scale: '約2MW/8MWh', chikumoku: '雑種地系',       kukaku: '市街化調整区域', hazard: '特記なし',       status: '土地契約済・負担金入金済',   renkei: '6〜12ヶ月' },
  { area: '中国',   scale: '約2MW/8MWh', chikumoku: '農地・山林混在', kukaku: '都市計画区域外', hazard: '要確認（土砂）', status: '土地契約済・負担金入金済',   renkei: '12ヶ月超' },
  { area: '中国',   scale: '約2MW/8MWh', chikumoku: '宅地系',         kukaku: '都市計画区域外', hazard: '特記なし',       status: '土地契約済・連系枠確保進行', renkei: '6〜12ヶ月' },
  { area: '四国',   scale: '約2MW/8MWh', chikumoku: '農地系',         kukaku: '市街化調整区域', hazard: '特記なし',       status: '土地契約済・農地転用申請中', renkei: '6〜12ヶ月' },
  { area: '九州',   scale: '約2MW/8MWh', chikumoku: '宅地系',         kukaku: '都市計画区域外', hazard: '特記なし',       status: '土地契約済・連系枠確保進行', renkei: '〜6ヶ月' },
  { area: '九州',   scale: '約2MW/8MWh', chikumoku: '山林系',         kukaku: '市街化調整区域', hazard: '要確認（土砂）', status: '土地契約済・負担金入金済',   renkei: '12ヶ月超' },
  { area: '九州',   scale: '約2MW/8MWh', chikumoku: '農地系',         kukaku: '市街化調整区域', hazard: '特記なし',       status: '土地契約済・農地転用申請中', renkei: '6〜12ヶ月' },
];

// 一覧のエリア（北から・電力の供給エリアの並び。地方ブロックの呼び方は従来どおり「関東」）。沖縄は載せない。
// row・col は、日本の形に近いタイルの位置（5 列 × 4 行）
const LIST_AREAS = [
  { key: 'hokkaido', label: '北海道', row: 1, col: 5 },
  { key: 'tohoku', label: '東北', row: 2, col: 5 },
  { key: 'kanto', label: '関東', row: 3, col: 4 },
  { key: 'chubu', label: '中部', row: 3, col: 3 },
  { key: 'hokuriku', label: '北陸', row: 2, col: 3 },
  { key: 'kansai', label: '関西', row: 3, col: 2 },
  { key: 'chugoku', label: '中国', row: 3, col: 1 },
  { key: 'shikoku', label: '四国', row: 4, col: 2 },
  { key: 'kyushu', label: '九州', row: 4, col: 1 },
] as const;

type ListRow = AnkenRow & { kind: 'real' | 'sample'; anchor?: string };
const LIST_ROWS: ListRow[] = LIST_AREAS.flatMap((a) => {
  const rows: ListRow[] = [
    ...ANKEN_DATA.filter((r) => r.area === a.label).map((r) => ({ ...r, kind: 'real' as const })),
    ...SAMPLE_DATA.filter((r) => r.area === a.label).map((r) => ({ ...r, id: '', kind: 'sample' as const })),
  ];
  return rows.map((r, i) => (i === 0 ? { ...r, anchor: `area-${a.key}` } : r));
});
// エリアの書き間違いで行が表から落ちないように（落ちたらビルドで止める）
if (LIST_ROWS.length !== ANKEN_DATA.length + SAMPLE_DATA.length) {
  throw new Error('/anken: LIST_AREAS に無いエリアの行があります');
}
const AREA_COUNTS = LIST_AREAS.map((a) => ({
  ...a,
  real: ANKEN_DATA.filter((r) => r.area === a.label).length,
  sample: SAMPLE_DATA.filter((r) => r.area === a.label).length,
}));

// セカンダリーの節: 発表の時点で稼働中だった行（段階は発表の時点の一次の語＝deals.ts の DealStage）。新しい順
const SECONDARY_DEALS = sortDeals(DEALS_FILE.items.filter((d) => d.stages.includes('operating')));
const DEALS_TOTAL = DEALS_FILE.items.length;

// 開発段階の案件と稼働中の蓄電所の違い（一般的な確認事項。数値は書かない）。スマホでは 2 枚が縦に並ぶ（表にしない）
const DIFF_LABELS = ['売買するもの', '主に確かめること', 'ご相談の窓口'] as const;
const DIFF_COLS: { title: string; tone: 'primary' | 'secondary'; items: readonly [string, string, string] }[] = [
  {
    title: '開発段階の案件',
    tone: 'primary',
    items: [
      '用地の権利と、系統への接続の枠（運転を始める前の事業）',
      '用地の権利・農地転用・区域区分・接続の枠と工事費の負担金・運転開始までの期間',
      'このページ（買いたい・売りたい・まず相談したい）',
    ],
  },
  {
    title: '稼働中の蓄電所',
    tone: 'secondary',
    items: [
      '運転中の設備・契約・系統への接続（事業ごと）',
      '運転の記録・市場（JEPX・需給調整市場・容量市場）での収入の記録・電池の劣化とメーカーの保証・保守と運用の契約を引き継げるか',
      '稼働中の蓄電所のご紹介（運営元の一般社団法人エネルギー情報センター）',
    ],
  },
];

function statusColor(status: string): string {
  if (status.includes('負担金入金済')) return '#15803d';
  if (status.includes('連系枠確保進行')) return '#0369a1';
  if (status.includes('農地転用')) return '#b45309';
  return '#374151';
}

// 分布サマリー（中部の実例の匿名集計。個別特定なし・サンプルは混ぜない）
function countBy(keyer: (r: AnkenRow) => string): { label: string; n: number }[] {
  const m = new Map<string, number>();
  for (const r of ANKEN_DATA) m.set(keyer(r), (m.get(keyer(r)) ?? 0) + 1);
  return [...m.entries()].map(([label, n]) => ({ label, n })).sort((a, b) => b.n - a.n);
}
function chikumokuGroup(c: string): string {
  if (c.includes('農地') || c.includes('山林') || c.includes('原野')) {
    if (c.includes('宅地') || c.includes('雑種')) return '混在系';
    return c.includes('農地') ? '農地系' : '山林系';
  }
  return '宅地・雑種地系';
}

const ACCENT = 'var(--color-accent,#00B5A5)';
const NAVY = 'var(--color-navy,#0F2D4F)';
const LINE = 'var(--color-line,#E5E7EB)';
// 区分の札の色（実例＝緑系・サンプル＝黄系）
const REAL_BG = '#ccfbf1';
const REAL_FG = '#115e59';
const SAMPLE_BG = '#fef3c7';
const SAMPLE_FG = '#92400e';

function DistroBar({ title, items }: { title: string; items: { label: string; n: number }[] }) {
  const total = items.reduce((s, i) => s + i.n, 0) || 1;
  return (
    <div style={{ background: 'var(--color-bg-card,#fff)', border: '1px solid var(--color-border)', borderRadius: 8, padding: 14 }}>
      <h3 style={{ fontSize: 15, fontWeight: 700, margin: '0 0 10px', color: NAVY }}>{title}</h3>
      {items.map((i) => (
        <div key={i.label} style={{ marginBottom: 7 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 2 }}>
            <span>{i.label}</span><span style={{ color: 'var(--color-muted)' }}>{i.n}件</span>
          </div>
          <div style={{ height: 6, background: 'var(--color-bg,#f1f5f9)', borderRadius: 3, overflow: 'hidden' }}>
            <div style={{ width: `${(i.n / total) * 100}%`, height: '100%', background: ACCENT }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function IntentCard({ href, external, title, note }: { href: string; external?: boolean; title: string; note: string }) {
  const inner = (
    <div style={{ padding: 20, height: '100%', background: 'var(--color-bg-card,#fff)', border: `1px solid var(--color-border)`, borderTop: `3px solid ${ACCENT}`, borderRadius: 8 }}>
      <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 6px', color: NAVY }}>{title}</h3>
      <p style={{ fontSize: 15, color: 'var(--color-muted)', margin: 0 }}>{note}</p>
      <p style={{ marginTop: 12, fontSize: 15, fontWeight: 700, color: ACCENT }}>進む →</p>
    </div>
  );
  return external ? (
    <AnkenContactCTA page="top" position="hero" kind="inline" style={{ textDecoration: 'none', display: 'block', height: '100%' }}>{inner}</AnkenContactCTA>
  ) : (
    <Link href={href} style={{ textDecoration: 'none', color: 'inherit', display: 'block', height: '100%' }}>{inner}</Link>
  );
}

const card: CSSProperties = { padding: 20, background: 'var(--color-bg-card,#fff)', border: '1px solid var(--color-border)', borderRadius: 8 };
const pill: CSSProperties = { display: 'inline-block', padding: '1px 9px', borderRadius: 999, fontSize: 12.5, fontWeight: 700, lineHeight: 1.7, whiteSpace: 'nowrap' };
const realPill: CSSProperties = { ...pill, background: REAL_BG, color: REAL_FG };
const samplePill: CSSProperties = { ...pill, background: SAMPLE_BG, color: SAMPLE_FG };
const stageCard: CSSProperties = { display: 'block', padding: '16px 18px', background: '#fff', border: `1px solid ${LINE}`, borderRadius: 8, textDecoration: 'none', color: 'inherit' };
const stageTitle: CSSProperties = { display: 'block', fontSize: 17, fontWeight: 700, color: NAVY, margin: '8px 0 4px' };
const stageText: CSSProperties = { display: 'block', fontSize: 14.5, lineHeight: 1.75 };
const stageMore: CSSProperties = { display: 'block', marginTop: 8, fontSize: 14.5, fontWeight: 700, color: ACCENT };
const tile: CSSProperties = { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1, minHeight: 54, padding: '6px 2px', borderRadius: 8, textDecoration: 'none', fontSize: 14, fontWeight: 700, lineHeight: 1.25, textAlign: 'center' };
const panel: CSSProperties = { padding: '16px 18px', background: '#fff', border: `1px solid ${LINE}`, borderRadius: 8 };
const h3s: CSSProperties = { fontSize: 16, fontWeight: 700, color: NAVY, margin: '0 0 8px' };
const noteP: CSSProperties = { fontSize: 15, color: '#6b7280', lineHeight: 1.7, margin: '10px 0 0', marginLeft: 0 };

export default async function AnkenPage() {
  // A-1(2026-08-07): 社数はtotalCount動的参照（#93・縮退フォールバック付）
  const opCount = OPERATOR_COUNT_OR_NULL;
  const dStatus = countBy((r) => r.status.replace('土地契約済・', ''));
  const dRenkei = countBy((r) => r.renkei);
  const dChikumoku = countBy((r) => chikumokuGroup(r.chikumoku));

  return (
    <>
      <SiteHeader />
      <main className="section">
        <div className="section-inner" style={{ maxWidth: 1320 }}>
          <p className="article-breadcrumb">
            <Link href="/">トップ</Link> / 流通案件
          </p>

          {/* 1. ヒーロー */}
          <div className="section-label">流通案件 ／ 売買・取り次ぎ（中立）</div>
          <h1 className="section-title">全国の蓄電所流通案件 ─ 売買・連系枠確保済案件のお取り次ぎ</h1>
          <p className="section-desc anken-prose" style={{ marginBottom: 20, lineHeight: 1.85, marginLeft: 0 }}>
            {'連系枠の確保が進む2MW/8MWh級を中心に、北海道から九州まで、蓄電所の開発案件が流通しています。運転を始めた蓄電所の売買（セカンダリー）も始まりました。買いたい・売りたい・まず相談したい——蓄電所ネット（'}
            <strong>一般社団法人エネルギー情報センター</strong>
            {'運営）が、'}
            <strong>中立的に</strong>
            {'案件元へお取り次ぎします。'}
          </p>

          {/* 1.2 2 つの段階（2026-12-09）: 開発段階（プライマリー）と稼働中（セカンダリー）。
              旧「※ 本ページは開発段階の案件のお取り次ぎです。稼働中の蓄電所をお探しの方は →」の 1 行を、この 2 枚に置き換えた */}
          <p style={{ fontSize: 15, fontWeight: 700, color: NAVY, margin: '0 0 10px' }}>蓄電所の売買は、2 つの段階で行われています</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 14, marginBottom: 24 }}>
            <a href="#list" style={{ ...stageCard, borderLeft: `4px solid ${ACCENT}` }}>
              <span style={realPill}>開発段階（プライマリー）</span>
              <strong style={stageTitle}>運転を始める前の案件</strong>
              <span style={stageText}>{'用地と、系統への接続の枠を確保した案件です。2MW/8MWh級が中心で、北海道から九州まで流通しています。'}</span>
              <span style={stageMore}>全国の案件の例を見る ↓</span>
            </a>
            <a href="#secondary" style={{ ...stageCard, borderLeft: `4px solid ${NAVY}` }}>
              <span style={{ ...pill, background: NAVY, color: '#fff' }}>稼働中（セカンダリー）</span>
              <strong style={stageTitle}>運転を始めた蓄電所</strong>
              <span style={stageText}>{'運転中の蓄電所を、事業ごと引き継ぐ売買です。各社の公表資料にも、事例が出てきています。'}</span>
              <span style={stageMore}>稼働中の蓄電所の売買を見る ↓</span>
            </a>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 14, marginBottom: 44 }}>
            <IntentCard href="/anken/buy" title="案件を買いたい・取得したい" note="投資家・新規参入・EPC・地主の方" />
            <IntentCard href="/anken/sell" title="用地・案件を売りたい・譲渡したい" note="地主・開発事業者の方" />
            <IntentCard href="#" external title="まず相談したい" note="守秘でお取り次ぎ" />
          </div>

          {/* 1.5 お取り次ぎの流れ（要約）＋FAQ主要3問 — An1-②（2026-08-15）
              flow/faq 下層の要点を本体にインライン化（GA4実測: 下層流入が本体比ほぼゼロのため）。
              アコーディオンは details/summary＝初期DOMに全文が載る表示切替（#103/#107）。 */}
          <h2 style={{ fontSize: 22, fontWeight: 700, color: NAVY, marginBottom: 12 }}>お取り次ぎの流れ</h2>
          <ol className="anken-prose" style={{ fontSize: 15, lineHeight: 2.0, margin: '0 0 10px', paddingLeft: 22 }}>
            <li><strong>お問い合わせ</strong> — 買いたい・売りたい・相談したい、のいずれかと概要をお送りください</li>
            <li><strong>蓄電所ネットが内容確認</strong> — 内容を確認し、適切な案件元へお取り次ぎします</li>
            <li><strong>案件元と直接ご商談</strong> — 以降は案件元と直接ご商談いただきます</li>
            <li><strong>成約は当事者間</strong> — 当サイトは宅地建物取引の媒介・代理を行いません（守秘）</li>
          </ol>
          <p style={{ fontSize: 15, marginBottom: 4 }}>
            <Link href="/anken/flow" style={{ color: ACCENT, fontWeight: 700 }}>詳しくは お取り次ぎの流れ →</Link>
          </p>
          <p className="anken-prose" style={{ fontSize: 15, color: 'var(--color-muted)', lineHeight: 1.7, marginTop: 0, marginBottom: 20, marginLeft: 0 }}>
            ご相談・お取り次ぎの費用は、ご相談内容に応じて個別にご案内します。
          </p>
          <div className="anken-prose" style={{ marginBottom: 44, marginLeft: 0 }}>
            {[
              ['費用はかかりますか？', 'ご相談・お取り次ぎの費用は、ご相談内容に応じて個別にご案内しています。まずはお問い合わせ時にご確認ください。'],
              ['守秘・個人情報の扱いは？', 'お預かりした情報はお取り次ぎの目的の範囲でのみ扱い、しつこい営業は行いません。公開ページに住所・座標等の個別情報は掲載しません。'],
              ['宅建業の媒介ですか？', 'いいえ。情報提供と案件元へのお取り次ぎ・コンサルティングであり、宅地建物取引の媒介・代理は行いません。成約は当事者間で行われます。'],
            ].map(([q, a]) => (
              <details key={q} style={{ ...card, marginBottom: 8, padding: '12px 20px' }}>
                <summary style={{ fontWeight: 700, color: NAVY, cursor: 'pointer', fontSize: 15 }}>Q. {q}</summary>
                <p style={{ fontSize: 15, lineHeight: 1.8, margin: '8px 0 0' }}>A. {a}</p>
              </details>
            ))}
          </div>

          {/* 2. 蓄電所ネットができること */}
          <h2 style={{ fontSize: 22, fontWeight: 700, color: NAVY, marginBottom: 16 }}>蓄電所ネットができること</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 14, marginBottom: 44 }}>
            <div style={card}>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 8px', color: NAVY }}>案件のご紹介</h3>
              <p style={{ fontSize: 15, lineHeight: 1.8, margin: 0 }}>北海道から九州まで、連系枠確保済中心の開発案件。特定回避のため匿名で傾向を公開し、詳細はお問い合わせ時に案件元へお取り次ぎします。</p>
            </div>
            <div style={card}>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 8px', color: NAVY }}>売買のお取り次ぎ</h3>
              <p style={{ fontSize: 15, lineHeight: 1.8, margin: 0 }}>買い手・売り手の双方をつなぐ窓口です。宅地建物取引の媒介・代理は行いません（情報提供・お取り次ぎ・コンサルティング）。</p>
            </div>
            <div style={card}>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 8px', color: NAVY }}>専門相談</h3>
              <p style={{ fontSize: 15, lineHeight: 1.8, margin: 0 }}>連系枠・農地転用・区域区分・資金スキーム・中古/リユース蓄電池の活用まで、業界ハブとして幅広くご相談に対応します。</p>
            </div>
          </div>

          {/* 3. 全国の案件の例（2026-12-09）: 実例（中部）とサンプル（ほかのエリア）を 1 つの表に。
              旧「市場動向（匿名集計）」「中部エリアの抜粋例」「各エリアの案件イメージ（サンプル例）」の 3 つをまとめた */}
          <section id="list" style={{ scrollMarginTop: '7rem', marginBottom: 44 }}>
            <h2 style={{ fontSize: 22, fontWeight: 700, color: NAVY, marginBottom: 6 }}>{`全国の案件の例（北海道〜九州の ${LIST_AREAS.length} エリア）`}</h2>
            <p className="anken-prose" style={{ fontSize: 15, lineHeight: 1.8, margin: '0 0 16px', marginLeft: 0 }}>
              {'中部は、実際にお預かりしている案件の匿名の抜粋（実例）です。そのほかのエリアは、市場で想定される案件の像を示すサンプルです。行ごとに「実例」「サンプル」を付けています。'}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'center', marginBottom: 18 }}>
              <nav aria-label="エリア" style={{ display: 'grid', gridTemplateColumns: 'repeat(5,minmax(0,1fr))', gap: 6, width: '100%', maxWidth: 420 }}>
                {AREA_COUNTS.map((a) => (
                  <a
                    key={a.key}
                    href={`#area-${a.key}`}
                    style={{
                      ...tile,
                      gridRow: a.row,
                      gridColumn: a.col,
                      ...(a.real > 0
                        ? { background: REAL_BG, color: REAL_FG, border: '2px solid #14b8a6' }
                        : { background: SAMPLE_BG, color: SAMPLE_FG, border: '1px solid #fcd34d' }),
                    }}
                  >
                    <span>{a.label}</span>
                    <span style={{ fontSize: 11.5, fontWeight: 600 }}>{a.real > 0 ? `実例 ${a.real}` : 'サンプル'}</span>
                  </a>
                ))}
              </nav>
              <div style={{ flex: '1 1 260px', fontSize: 14.5, lineHeight: 1.8 }}>
                <p style={{ margin: '0 0 6px' }}>
                  <span style={{ ...realPill, marginRight: 8 }}>実例</span>
                  {`お預かりしている案件の匿名の抜粋（中部 ${ANKEN_DATA.length} 件）`}
                </p>
                <p style={{ margin: '0 0 6px' }}>
                  <span style={{ ...samplePill, marginRight: 8 }}>サンプル</span>
                  {`案件の像を示す例（${SAMPLE_DATA.length} 件・実在の特定の案件ではありません）`}
                </p>
                <p style={{ margin: 0, color: 'var(--color-muted)', fontSize: 13.5 }}>エリアを押すと、表のそのエリアの行へ移ります。</p>
              </div>
            </div>

            <div className="subsidy-table-wrapper">
              <table className="subsidy-table">
                <thead>
                  <tr>
                    <th>区分</th><th>エリア</th>
                    <th style={{ whiteSpace: 'nowrap' }}>規模</th><th>地目</th>
                    <th style={{ whiteSpace: 'nowrap' }}>区域区分</th><th>ハザード</th>
                    <th>ステータス</th><th style={{ whiteSpace: 'nowrap' }}>連系目安</th>
                  </tr>
                </thead>
                <tbody>
                  {LIST_ROWS.map((row, i) => (
                    <tr
                      key={`${row.area}-${row.kind}-${row.id || i}`}
                      id={row.anchor}
                      style={{ scrollMarginTop: '7rem', ...(row.kind === 'sample' ? { background: '#fffcf5' } : {}) }}
                    >
                      <td style={{ whiteSpace: 'nowrap' }}>
                        {row.kind === 'real'
                          ? <span style={realPill}>{`実例 ${row.id}`}</span>
                          : <span style={samplePill}>サンプル</span>}
                      </td>
                      <td style={{ fontWeight: 600, color: NAVY, whiteSpace: 'nowrap' }}>{row.area}</td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 15 }}>{row.scale}</td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 15 }}>{row.chikumoku}</td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 15 }}>{row.kukaku}</td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 15 }}>
                        {row.hazard === '特記なし'
                          ? <span style={{ color: '#9ca3af' }}>{row.hazard}</span>
                          : <span style={{ color: '#b45309', fontWeight: 600 }}>{row.hazard}</span>}
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 15, color: statusColor(row.status) }}>{row.status}</td>
                      <td style={{ fontSize: 15, whiteSpace: 'nowrap' }}>{row.renkei}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="anken-prose" style={noteP}>
              {'※ 実例は、全国の取扱案件のうち中部エリアの抜粋です。特定を避けるため概括化しており、各案件の募集状況・条件は変わります。'}
            </p>
            <p className="anken-prose" style={noteP}>
              {'※ サンプルは、市場で想定される案件の像を示す例で、実在の特定の案件ではありません（座標・住所・実日付は含みません）。各エリアの実際の案件は、お問い合わせ時にご確認ください。'}
            </p>

            <h3 style={{ fontSize: 16, fontWeight: 700, color: NAVY, margin: '28px 0 4px' }}>{`実例（中部の ${ANKEN_DATA.length} 件）の内訳`}</h3>
            <p style={{ fontSize: 14, color: 'var(--color-muted)', margin: '0 0 12px' }}>サンプルは集計に含めていません。</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 }}>
              <DistroBar title="規模" items={[{ label: '2MW/8MWh級中心', n: ANKEN_DATA.length }]} />
              <DistroBar title="ステータス" items={dStatus} />
              <DistroBar title="連系目安" items={dRenkei} />
              <DistroBar title="地目" items={dChikumoku} />
            </div>
          </section>

          {/* 3.5 稼働中の蓄電所の売買（セカンダリー）（2026-12-09）: 事例は src/data/deals.json の「発表の時点で稼働中」の行（焼き込まない）。
              当サイトが関わった取引ではない・仲介/紹介しない旨は /tracker/deals の書き方にそろえた。相談の窓口は /info/operating-bess-introduction */}
          <section
            id="secondary"
            style={{ scrollMarginTop: '7rem', background: '#f0fdfa', border: '1px solid #99f6e4', borderRadius: 12, padding: '24px 20px', marginBottom: 44 }}
          >
            <p style={{ margin: '0 0 8px' }}>
              <span style={{ ...pill, background: NAVY, color: '#fff' }}>稼働中（セカンダリー）</span>
            </p>
            <h2 style={{ fontSize: 22, fontWeight: 700, color: NAVY, margin: '0 0 10px' }}>稼働中の蓄電所の売買（セカンダリー）も始まっています</h2>
            <p className="anken-prose" style={{ fontSize: 15.5, lineHeight: 1.85, margin: '0 0 18px', marginLeft: 0 }}>
              {'運転を始める蓄電所が増えるにつれて、運転中の蓄電所を設備・契約・系統への接続ごと引き継ぐ売買や、稼働中の蓄電所への出資・ファンドの組成が、各社の公表資料に出てきています。'}
            </p>

            <div style={{ ...panel, marginBottom: 24 }}>
              <h3 style={h3s}>公表された事例（発表の時点で稼働中だった蓄電所）</h3>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {SECONDARY_DEALS.map((d) => (
                  <li key={d.id} style={{ padding: '10px 0', borderTop: `1px solid ${LINE}` }}>
                    <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, fontSize: 13.5, color: 'var(--color-muted)', marginBottom: 2 }}>
                      <span>{dealDateLabel(d.announcedOn)}</span>
                      <span style={{ ...pill, background: '#e0f2fe', color: '#075985', fontSize: 12 }}>{kindsLabel(d.kinds)}</span>
                    </span>
                    <Link href={`/tracker/deals#deal-${d.id}`} style={{ fontSize: 15, fontWeight: 600, color: NAVY, overflowWrap: 'anywhere' }}>
                      {dealHeading(d)}
                    </Link>
                  </li>
                ))}
              </ul>
              <p style={{ fontSize: 13.5, color: 'var(--color-muted)', lineHeight: 1.75, margin: '12px 0 0' }}>
                {`当サイトの「蓄電所の売買・出資の公表事例」（全 ${DEALS_TOTAL} 件）から、発表の時点で稼働中だった ${SECONDARY_DEALS.length} 件を新しい順に出しています。各社の公表資料にある事実で、当サイトが関わった取引ではありません。これらの案件の売買を仲介・紹介するものではありません。`}
              </p>
              <p style={{ margin: '8px 0 0', fontSize: 15 }}>
                <Link href="/tracker/deals" style={{ color: ACCENT, fontWeight: 700 }}>売買・出資の公表事例の一覧を見る →</Link>
              </p>
            </div>

            <h3 style={h3s}>開発段階の案件との違い</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 12, marginBottom: 18 }}>
              {DIFF_COLS.map((c) => (
                <div key={c.title} style={{ ...panel, borderTop: `3px solid ${c.tone === 'primary' ? ACCENT : NAVY}` }}>
                  <p style={{ fontSize: 16, fontWeight: 700, color: NAVY, margin: '0 0 8px' }}>{c.title}</p>
                  <dl style={{ margin: 0 }}>
                    {DIFF_LABELS.map((label, i) => (
                      <div key={label} style={{ padding: '8px 0', borderTop: i === 0 ? 'none' : `1px solid ${LINE}` }}>
                        <dt style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--color-muted)', margin: '0 0 2px' }}>{label}</dt>
                        <dd style={{ fontSize: 15, lineHeight: 1.75, margin: 0 }}>{c.items[i]}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>

            <Link
              href="/info/operating-bess-introduction"
              style={{ display: 'inline-block', background: NAVY, color: '#fff', padding: '12px 20px', borderRadius: 8, fontWeight: 700, fontSize: 15, textDecoration: 'none' }}
            >
              稼働中の蓄電所の取得・売却のご相談 →
            </Link>
          </section>

          {/* 4. ユースケース 3列×各3 */}
          <h2 style={{ fontSize: 22, fontWeight: 700, color: NAVY, marginBottom: 16 }}>こんな相談に乗れます</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 14, marginBottom: 44 }}>
            {[
              { h: '買いたい', items: ['連系枠確保済案件を探したい', '投資基準に合う規模を知りたい', 'EPC・運用先を紹介してほしい'], cta: <Link href="/anken/buy" style={{ color: ACCENT, fontWeight: 700 }}>購入の相談 →</Link> },
              { h: '売りたい', items: ['用地・開発中案件を売却したい', '事業譲渡の相手を探したい', '適正な相場感を知りたい'], cta: <Link href="/anken/sell" style={{ color: ACCENT, fontWeight: 700 }}>売却の相談 →</Link> },
              { h: '相談したい', items: ['連系枠・農地転用・区域区分の進め方', '資金・事業スキーム', '中古・リユース蓄電池の活用'], cta: <AnkenContactCTA page="top" position="usecase" kind="inline">相談する →</AnkenContactCTA> },
            ].map((col) => (
              <div key={col.h} style={card}>
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 10px', color: NAVY }}>{col.h}</h3>
                <ul style={{ fontSize: 15, lineHeight: 1.8, paddingLeft: 18, margin: '0 0 12px' }}>
                  {col.items.map((it) => <li key={it}>{it}</li>)}
                </ul>
                {col.cta}
              </div>
            ))}
          </div>

          {/* 5. お取り次ぎの流れ → An1-②で本体上部（3分岐カード直下）へ移動（2026-08-15） */}

          {/* 6. FAQ 抜粋 */}
          <h2 style={{ fontSize: 22, fontWeight: 700, color: NAVY, marginBottom: 16 }}>よくある質問</h2>
          <div className="anken-prose" style={{ marginBottom: 12, marginLeft: 0 }}>
            {[
              ['なぜ詳細が載っていないの？', '個別特定を避けるため匿名・概括化しています。詳細はお問い合わせ時に案件元へお取り次ぎします。'],
              ['買い手・売り手どちらも相談できる？', 'どちらも可能です。全国対応で中立にお取り次ぎします。'],
              ['稼働中の蓄電所の売買も相談できる？', 'できます。運転中の蓄電所の取得・売却のご相談は、運営元の一般社団法人エネルギー情報センターが「稼働中の蓄電所のご紹介」のページで承っています。'],
            ].map(([q, a]) => (
              <div key={q} style={{ ...card, marginBottom: 10 }}>
                <p style={{ fontWeight: 700, margin: '0 0 4px', color: NAVY }}>Q. {q}</p>
                <p style={{ fontSize: 15, lineHeight: 1.8, margin: 0 }}>A. {a}</p>
              </div>
            ))}
          </div>
          <p style={{ fontSize: 15, marginBottom: 44 }}>
            <Link href="/anken/faq" style={{ color: ACCENT, fontWeight: 700 }}>もっと見る → よくある質問</Link>
          </p>

          {/* 7. 信頼シグナル */}
          <section style={{ ...card, background: 'var(--color-bg,#f8fafc)', marginBottom: 44 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: NAVY, marginTop: 0, marginBottom: 10 }}>蓄電所ネットの信頼</h2>
            <p style={{ fontSize: 15, lineHeight: 1.8, marginTop: 0 }}>
              <strong>一般社団法人エネルギー情報センター</strong>が運営する中立的な業界ハブです。中立・守秘・全国対応でお取り次ぎします。
              案件のご紹介は、当サイトが整備する以下のデータ基盤を背景としています。
            </p>
            <ul style={{ fontSize: 15, lineHeight: 1.9, paddingLeft: 20, margin: 0 }}>
              <li><Link href="/grid">系統データ（全国 {SUBSTATION_TOTAL_STR} 変電所地点）</Link></li>
              <li><Link href="/operators">事業者データベース{opCount != null ? `（${opCount} 社）` : ''}</Link></li>
              <li><Link href="/projects">全国の蓄電所一覧</Link></li>
              <li><Link href="/tracker/deals">{`蓄電所の売買・出資の公表事例（${DEALS_TOTAL} 件）`}</Link></li>
            </ul>
          </section>

          {/* 8. 最終CTA */}
          <section style={{ background: NAVY, borderRadius: 12, padding: '32px 28px', color: '#fff', marginBottom: 44 }}>
            <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 12, color: '#fff' }}>具体的な案件の照会・ご相談はこちら</h2>
            <p style={{ fontSize: 15, lineHeight: 1.8, marginBottom: 24, color: '#cbd5e1' }}>
              具体的な案件の照会、売却・購入のご相談はお問い合わせから。蓄電所ネットが中立的に案件元へお取り次ぎします。
            </p>
            <AnkenContactCTA page="top" position="footer">具体的な案件の照会・売却/購入のご相談はこちら →</AnkenContactCTA>
          </section>

          {/* 免責（2026-12-09: サンプルとセカンダリーの事例の 1 文を足し、文の間の半角空白が入らないよう文字列にした） */}
          <section style={{ ...card, marginBottom: 16 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, marginTop: 0, marginBottom: 8 }}>免責</h2>
            <small className="anken-prose" style={{ fontSize: 13.5, lineHeight: 1.85, color: 'var(--color-muted)', display: 'block', marginLeft: 0 }}>
              {'本ページは蓄電所ネットが把握した市場動向の参考情報です。特定回避のため概括化しており、住所・座標・契約日等は掲載していません。中部以外のエリアの行はサンプルで、実在の特定の案件ではありません。稼働中の蓄電所の売買の事例は各社の公表資料に基づくもので、当サイトが関わった取引ではありません。蓄電所ネット（一般社団法人エネルギー情報センター）は中立的な情報提供および案件元へのお取り次ぎ・コンサルティングを行うもので、宅地建物取引の媒介・代理は行いません。取引条件は案件元と直接ご確認ください。最新の募集状況は変動します。'}
            </small>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

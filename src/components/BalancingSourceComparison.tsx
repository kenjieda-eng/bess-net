'use client';

/**
 * src/components/BalancingSourceComparison.tsx
 *
 * 需給調整市場の落札単価を、電源の種類ごとにくらべる表（蓄電池・VPP・火力・水力・揚水）
 *
 * 設計:
 *  - microCMS リクエストなし（表示だけ）。値はすべてサーバの page.tsx が組み立てて props で渡す
 *    （年度の平均＝カタログの年次系列、2026年度上期＝src/lib/eprx-half.ts。カタログ JSON をクライアントに入れない）
 *  - 2025年度から EPRX の資料で水力と揚水が合算になったため、2025年度以降は「水力・揚水（合算）」の 1 列で出す
 *    （合算の値を水力または揚水の値として出さない＝意味が変わる）
 *  - 2026-12-24（2026年度上期の値の便）: 上期を足して既定にした。「二極構造」「上限価格付近に集中」の説明は外した
 *    （年平均は約8〜16円で、当時の上限 19.51 円の近くとは言えない・2026年7月から差が縮まった）
 *  - 上限価格の改定の値は capNote（src/lib/balancing-cap.ts）から
 */

import { useState } from 'react';
// 型だけを読む（カタログ JSON をクライアントのバンドルに入れない）
import type { CapNote } from '@/lib/balancing-cap';

// ─── 型定義 ───────────────────────────────────────────────────────────

export type CompProduct = '一次' | '二次①' | '二次②' | '三次①' | '三次②' | '複合';
export type CompSource = 'battery' | 'vpp' | 'thermal' | 'hydro' | 'pumped' | 'hydroPumped';
export type CompPeriodKey = 'FY2026H1' | 'FY2025' | 'FY2024';

export type PricesBySource = Record<CompSource, Record<CompPeriodKey, Partial<Record<CompProduct, number | null>>>>;

export type CompPeriod = { key: CompPeriodKey; label: string; note: string; badge?: string };

/** 説明の文に出す数字（サーバで組み立てる） */
export type CompFacts = {
  /** 2025年度まで: 三次②を除く商品の、蓄電池と、火力・水力・揚水の年平均の幅 */
  past: { batteryMin: number; batteryMax: number; othersMin: number; othersMax: number };
  /** いちばん新しい月（例: 2026年9月）の、蓄電池と火力の平均 */
  latest: { label: string; rows: { product: CompProduct; battery: number; thermal: number }[] };
  /** 落札された量のうち蓄電池の割合（％） */
  share: { periodLabel: string; primary: number | null; othersMax: number | null };
};

// ─── 定数 ────────────────────────────────────────────────────────────

const PRODUCTS: CompProduct[] = ['一次', '二次①', '二次②', '三次①', '三次②', '複合'];

const SOURCE_META: Record<CompSource, { label: string; color: string; bg: string }> = {
  battery: { label: '蓄電池', color: 'var(--color-navy, #0F2D4F)', bg: '#e8f0f8' },
  vpp: { label: 'VPP', color: '#0f766e', bg: '#e0faf8' },
  thermal: { label: '火力', color: '#b91c1c', bg: '#fee2e2' },
  hydro: { label: '水力', color: '#1d4ed8', bg: '#dbeafe' },
  pumped: { label: '揚水', color: '#92400e', bg: '#fef3c7' },
  hydroPumped: { label: '水力・揚水（合算）', color: '#1d4ed8', bg: '#dbeafe' },
};

/** 期間ごとに出す電源（2025年度から水力と揚水は合算） */
const SOURCES_BY_PERIOD: Record<CompPeriodKey, CompSource[]> = {
  FY2026H1: ['battery', 'vpp', 'thermal', 'hydroPumped'],
  FY2025: ['battery', 'vpp', 'thermal', 'hydroPumped'],
  FY2024: ['battery', 'vpp', 'thermal', 'hydro', 'pumped'],
};

// ─── ユーティリティ ───────────────────────────────────────────────────────

const priceOf = (data: PricesBySource, source: CompSource, period: CompPeriodKey, product: CompProduct): number | null =>
  data[source]?.[period]?.[product] ?? null;

/** 期間の全部の値の最大（棒の長さの基準）。三次②だけ桁が違うので、三次②とほかの商品で分ける */
function maxPrice(data: PricesBySource, period: CompPeriodKey, tertiary2: boolean): number {
  let max = 0;
  for (const src of SOURCES_BY_PERIOD[period]) {
    for (const prod of PRODUCTS) {
      if ((prod === '三次②') !== tertiary2) continue;
      const v = priceOf(data, src, period, prod);
      if (v !== null && v > max) max = v;
    }
  }
  return max || 1;
}

const yen = (v: number) => `${v.toFixed(2)} 円`;

// ─── スタイル ──────────────────────────────────────────────────────────────

const thStyle: React.CSSProperties = {
  padding: '8px 10px',
  background: 'var(--color-navy, #0F2D4F)',
  color: '#fff',
  fontWeight: 600,
  textAlign: 'center',
  whiteSpace: 'nowrap',
  fontSize: 15,
};

const tdStyle: React.CSSProperties = {
  padding: '7px 10px',
  borderBottom: '1px solid var(--color-border, #e5e7eb)',
  verticalAlign: 'middle',
  textAlign: 'center',
  fontSize: 15,
};

// ─── コンポーネント ──────────────────────────────────────────────────────────

export function BalancingSourceComparison({
  pricesBySource,
  periods,
  facts,
  capNote,
}: {
  pricesBySource: PricesBySource;
  /** 選べる期間（先頭が既定） */
  periods: CompPeriod[];
  facts: CompFacts;
  /** 上限価格の改定の値 */
  capNote: CapNote;
}) {
  const [selected, setSelected] = useState<CompPeriodKey>(periods[0].key);
  const { past, latest, share } = facts;
  const lower = latest.rows.filter((r) => r.battery < r.thermal);

  return (
    <div className="space-y-6">
      {/* ─── 分かること ─── */}
      <div
        style={{
          borderLeft: '4px solid var(--color-navy, #0F2D4F)',
          background: '#f0f4f8',
          padding: '14px 16px',
          borderRadius: '0 6px 6px 0',
          fontSize: 15,
          lineHeight: 1.8,
          color: '#1e3a5f',
        }}
      >
        <strong style={{ fontSize: 15 }}>蓄電池の値段は、火力や水力に近づいています</strong>
        <ul style={{ margin: '4px 0 0', paddingLeft: 20, listStyle: 'disc' }}>
          <li>
            2025年度まで: 三次②を除くと、蓄電池の年の平均は {past.batteryMin.toFixed(1)}〜{past.batteryMax.toFixed(1)} 円、火力・水力・揚水は{' '}
            {past.othersMin.toFixed(1)}〜{past.othersMax.toFixed(1)} 円で、大きな差がありました。
          </li>
          {lower.length > 0 && (
            <li>
              {latest.label}: {lower.map((r) => r.product).join('・')}では、蓄電池が火力より安くなりました（
              {lower.map((r) => `${r.product} 蓄電池 ${yen(r.battery)}・火力 ${yen(r.thermal)}`).join('、')}）。
            </li>
          )}
          {share.primary !== null && share.othersMax !== null && (
            <li>
              落札された量でみると、蓄電池が多いのは一次調整力です（{share.periodLabel}の量の {share.primary} %）。ほかの商品では {share.othersMax} % 以下でした。
            </li>
          )}
        </ul>
      </div>

      {/* ─── 期間 ─── */}
      <section>
        <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--color-navy)', marginBottom: 10 }}>いつの平均を見るか</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {periods.map((opt) => (
            <label
              key={opt.key}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 8,
                cursor: 'pointer',
                padding: '8px 14px',
                border: `2px solid ${selected === opt.key ? 'var(--color-accent, #00B5A5)' : 'var(--color-border, #e5e7eb)'}`,
                borderRadius: 6,
                background: selected === opt.key ? '#f0fffe' : '#fff',
                flex: '1 1 240px',
                transition: 'all 0.15s',
              }}
            >
              <input
                type="radio"
                name="comp-period-selector"
                value={opt.key}
                checked={selected === opt.key}
                onChange={() => setSelected(opt.key)}
                style={{ marginTop: 5, accentColor: 'var(--color-accent, #00B5A5)' }}
              />
              <div>
                <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--color-navy)' }}>
                  {opt.label}
                  {opt.badge && (
                    <span style={{ marginLeft: 6, fontSize: 13, padding: '1px 5px', background: 'var(--color-accent)', color: '#fff', borderRadius: 3, whiteSpace: 'nowrap' }}>
                      {opt.badge}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 13, color: '#6b7280', marginTop: 1 }}>{opt.note}</div>
              </div>
            </label>
          ))}
        </div>
      </section>

      {/* ─── 比較の表 ───
          #107 / #103: 全部の期間を初期 DOM に描いて hidden で切り替える（DOM の生成・破棄ではない）。 */}
      {periods.map((period) => {
        const key = period.key;
        const maxMain = maxPrice(pricesBySource, key, false);
        const maxT2 = maxPrice(pricesBySource, key, true);
        return (
          <section key={key} hidden={key !== selected}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--color-navy)', marginBottom: 8 }}>
              落札単価の平均 — {period.label}
              <span style={{ fontSize: 15, fontWeight: 400, color: '#6b7280', marginLeft: 8 }}>（円/ΔkW・30分）</span>
            </h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
                <thead>
                  <tr>
                    <th style={{ ...thStyle, textAlign: 'left' }}>商品</th>
                    {SOURCES_BY_PERIOD[key].map((src) => (
                      <th key={src} style={{ ...thStyle, background: SOURCE_META[src].color, minWidth: 110 }}>
                        {SOURCE_META[src].label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PRODUCTS.map((prod) => {
                    const max = prod === '三次②' ? maxT2 : maxMain;
                    return (
                      <tr key={prod}>
                        <td style={{ ...tdStyle, textAlign: 'left', fontWeight: 600, whiteSpace: 'nowrap' }}>{prod}</td>
                        {SOURCES_BY_PERIOD[key].map((src) => {
                          const v = priceOf(pricesBySource, src, key, prod);
                          return (
                            <td key={src} style={{ ...tdStyle, background: SOURCE_META[src].bg }}>
                              {v === null ? (
                                <span style={{ color: '#6b7280', fontSize: 15 }}>落札なし</span>
                              ) : (
                                <div>
                                  <div>{v.toFixed(2)}</div>
                                  <div style={{ marginTop: 3, height: 4, borderRadius: 2, background: '#e5e7eb', overflow: 'hidden' }}>
                                    <div style={{ height: '100%', width: `${Math.round((v / max) * 100)}%`, background: SOURCE_META[src].color, borderRadius: 2 }} />
                                  </div>
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p style={{ fontSize: 15, color: '#6b7280', marginTop: 6, lineHeight: 1.7 }}>
              棒の長さは、三次②とそれ以外の商品で、それぞれいちばん高い値を100としています。
            </p>
          </section>
        );
      })}

      {/* ─── 読み方 ─── */}
      <div
        style={{
          borderLeft: '4px solid var(--color-accent, #00B5A5)',
          background: '#fffbeb',
          padding: '12px 16px',
          borderRadius: '0 6px 6px 0',
          fontSize: 15,
          lineHeight: 1.7,
          color: '#374151',
        }}
      >
        <strong>表の読み方</strong>
        <ul style={{ margin: '4px 0 0', paddingLeft: 20, listStyle: 'disc' }}>
          <li>値段は、落札できたときの平均です。その電源が出した分が、全部この値段で売れたわけではありません。</li>
          <li>VPPは、家庭の蓄電池や工場の設備など、たくさんの小さな設備を束ねて参加する方法です。落札のあった月が少なく、平均は大きく動きます。</li>
          <li>EPRXの資料では、2025年度から水力と揚水が合算で公表されています。2024年度だけ、別々の列で出しています。</li>
          <li>
            上限の価格は、一次調整力・二次調整力①・複合商品が
            <strong>{`${capNote.until.y}年${capNote.until.m}月${capNote.until.d}日実需給分まで ${capNote.before} 円/ΔkW・30分、${capNote.from.y}年${capNote.from.m}月${capNote.from.d}日実需給分から ${capNote.after} 円/ΔkW・30分`}</strong>
            {`（適用終了は「当面の間」）、二次調整力②・三次調整力①が ${capNote.keep} 円/ΔkW・30分、三次調整力②は上限なしです。`}
          </li>
        </ul>
      </div>
    </div>
  );
}

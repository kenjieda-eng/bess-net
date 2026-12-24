'use client';

/**
 * src/components/BalancingRevenueEstimator.tsx
 *
 * 需給調整 収益シナリオ（蓄電池）
 *
 * 設計:
 *  - microCMS リクエストなし（ブラウザの中の計算だけ）
 *  - 選べる期間（いちばん新しい月・上期の平均・年度の平均）と単価は、サーバの page.tsx が組み立てて props で渡す
 *    （カタログ JSON をクライアントに入れない）。既定はいちばん新しい月（2026年度上期の値の便・2026-12-24。それまでは 2024年度の平均）
 *  - 単価は「約定したときの平均」（約定した量の重みは付いていない）。単価 × 全量は収入ではない
 *  - 三次②の既定の落札率は、落札された量のうち蓄電池が占める割合（0.4%）に合わせる（それまでは 2%）
 *  - 複合は既定で外す（個別の商品と二重に数えるため）
 *  - 上限価格の改定の値は capNote（src/lib/balancing-cap.ts）から
 */

import { useState } from 'react';
// 型だけを読む（カタログ JSON をクライアントのバンドルに入れない）
import type { CapNote } from '@/lib/balancing-cap';
// 収益の式とコマ数は /tools/balancing-benchmark と共有（#119・JSON を読まない lib）
import { BLOCKS_PER_YEAR, balancingRevenueYen } from '@/lib/balancing-revenue-calc';

// ─── 型定義 ─────────────────────────────────────────────────

export type ProductKey =
  | 'primary'
  | 'secondary-1'
  | 'secondary-2'
  | 'tertiary-1'
  | 'tertiary-2'
  | 'composite';

/** 期間の中の幅（月ごとの平均の最小〜最大・落札のあった月の数） */
export type MonthlyRange = { min: number; max: number; awardedMonths: number };

export type EstimatorPeriod = {
  key: string;
  /** 選ぶ欄の題（例: 2026年9月） */
  label: string;
  /** 題の下の 1 行（出どころと注意） */
  note: string;
  /** 題の右の印（例: いちばん新しい月） */
  badge?: string;
  prices: Record<ProductKey, number>;
  /** 1 か月だけの期間には無い */
  ranges: Partial<Record<ProductKey, MonthlyRange>>;
};

/** 注意書きに出す数字（サーバで組み立てる） */
export type EstimatorFacts = {
  latestLabel: string;
  baseLabel: string;
  /** 値が下がった例（一次・三次①） */
  drops: { label: string; latest: number; base: number }[];
  /** 三次②: 落札された量のうち蓄電池の割合・50円を超えた量と費用の割合 */
  tertiary2: { periodLabel: string; batterySharePct: number | null; over50VolumePct: number | null; over50CostPct: number | null };
};

// ─── 定数 ──────────────────────────────────────────────────

const PRODUCTS: { key: ProductKey; label: string; defRate: number }[] = [
  { key: 'primary',     label: '一次調整力',   defRate: 5 },
  { key: 'secondary-1', label: '二次調整力①', defRate: 5 },
  { key: 'secondary-2', label: '二次調整力②', defRate: 5 },
  { key: 'tertiary-1',  label: '三次調整力①', defRate: 10 },
  { key: 'tertiary-2',  label: '三次調整力②', defRate: 0.4 }, // 単価は高いが、蓄電池の落札はごくわずか
  { key: 'composite',   label: '複合調整力',   defRate: 0 },   // 既定で除外（個別の商品と重なる）
];

// ─── ユーティリティ ─────────────────────────────────────────────

function fmtYen(v: number): string {
  if (v >= 1e8) return `約 ${(v / 1e8).toFixed(2)} 億円`;
  return `約 ${Math.round(v / 1e4).toLocaleString()} 万円`;
}

// ─── スタイル定数 ──────────────────────────────────────────────

const inputStyle: React.CSSProperties = {
  display: 'block',
  width: '100%',
  marginTop: 4,
  padding: '6px 10px',
  border: '1px solid var(--color-border, #ccc)',
  borderRadius: 4,
  fontSize: 15,
  background: '#fff',
};

const tableStyle: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
  fontSize: 15,
};

const thStyle: React.CSSProperties = {
  padding: '8px 10px',
  background: 'var(--color-navy, #0F2D4F)',
  color: '#fff',
  fontWeight: 600,
  textAlign: 'left',
  whiteSpace: 'nowrap',
};

const tdStyle: React.CSSProperties = {
  padding: '7px 10px',
  borderBottom: '1px solid var(--color-border, #e5e7eb)',
  verticalAlign: 'middle',
};

const badgeStyle = (bg: string, fg: string): React.CSSProperties => ({
  display: 'inline-block',
  marginLeft: 6,
  fontSize: 13,
  padding: '1px 6px',
  background: bg,
  color: fg,
  borderRadius: 3,
  verticalAlign: 'middle',
  whiteSpace: 'nowrap',
});

// ─── コンポーネント ─────────────────────────────────────────────

export function BalancingRevenueEstimator({
  periods,
  facts,
  capNote,
}: {
  /** 選べる期間（先頭が既定） */
  periods: EstimatorPeriod[];
  facts: EstimatorFacts;
  /** 上限価格の改定の値 */
  capNote: CapNote;
}) {
  const [selectedKey, setSelectedKey] = useState(periods[0].key);
  const [capacityKw, setCapacityKw] = useState(10000);
  const [blocks, setBlocks] = useState(BLOCKS_PER_YEAR);
  const [rates, setRates] = useState<Record<ProductKey, number>>(
    Object.fromEntries(PRODUCTS.map((p) => [p.key, p.defRate])) as Record<ProductKey, number>
  );
  const [includeComposite, setIncludeComposite] = useState(false);

  const active = periods.find((p) => p.key === selectedKey) ?? periods[0];

  const rows = PRODUCTS.filter((p) => p.key !== 'composite' || includeComposite).map((p) => {
    const price = active.prices[p.key] ?? 0;
    const rate = rates[p.key] ?? 0;
    return { ...p, price, rate, revenue: balancingRevenueYen(price, capacityKw, blocks, rate), range: active.ranges[p.key] };
  });
  const total = rows.reduce((s, r) => s + r.revenue, 0);
  const t2 = facts.tertiary2;

  return (
    <div className="space-y-6">
      {/* ─── 使う前に（必須・上部固定） ─── */}
      <div
        style={{
          borderLeft: '4px solid var(--color-accent, #00B5A5)',
          background: '#fffbeb',
          padding: '14px 16px',
          borderRadius: '0 6px 6px 0',
          fontSize: 15,
          lineHeight: 1.7,
          color: '#374151',
        }}
      >
        <strong style={{ fontSize: 15 }}>使う前に：前提で大きく変わる、おおまかな試算です</strong>
        <ul style={{ margin: '6px 0 0', paddingLeft: 20, listStyle: 'disc' }}>
          <li>
            <strong>蓄電池の値段は、最近大きく下がりました。</strong>
            {facts.drops
              .map((d) => `${d.label}の平均は、${facts.baseLabel}の ${d.base.toFixed(2)} 円から、${facts.latestLabel}は ${d.latest.toFixed(2)} 円`)
              .join('、')}
            です。前の年度の値段のまま計算すると、収入を多く見積もりやすくなります。
          </li>
          <li>
            単価は、蓄電池が落札できたときの値段の平均です。出した分が全部この値段で売れるわけではないので、落札率を掛けて計算します。
          </li>
          <li>
            三次調整力②は単価が高く見えますが、落札できるのはごくわずかです
            {t2.batterySharePct !== null && `（${t2.periodLabel}に落札された量のうち、蓄電池は ${t2.batterySharePct} %）`}
            。落札率は低く入れてください。
          </li>
          <li>蓄電池は、1年のすべてのコマ（17,520コマ）で同じ量を出し続けることはできません。充電の時間も要るので、コマ数は実際の運転に合わせて下げてください。</li>
          <li>
            上限の価格: 一次調整力・二次調整力①・複合商品は
            <strong>{`${capNote.until.y} 年 ${capNote.until.m} 月 ${capNote.until.d} 日実需給分まで ${capNote.before} 円/ΔkW・30分、${capNote.from.y} 年 ${capNote.from.m} 月 ${capNote.from.d} 日実需給分から ${capNote.after} 円/ΔkW・30分`}</strong>
            {`（適用終了は「当面の間」）。二次調整力②・三次調整力①は ${capNote.keep} 円/ΔkW・30分を当面継続、三次調整力②は上限なし。`}
            引き下げの前の期間の単価には、いまの上限より高い落札が含まれます。
          </li>
        </ul>
      </div>

      {/* ─── 期間 ─── */}
      <section>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: 'var(--color-navy)', marginBottom: 10 }}>いつの値段で計算するか</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          {periods.map((opt) => {
            const on = active.key === opt.key;
            return (
              <label
                key={opt.key}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                  cursor: 'pointer',
                  padding: '10px 14px',
                  border: `2px solid ${on ? 'var(--color-accent, #00B5A5)' : 'var(--color-border, #e5e7eb)'}`,
                  borderRadius: 6,
                  background: on ? '#f0fffe' : '#fff',
                  transition: 'all 0.15s',
                  flex: '1 1 260px',
                }}
              >
                <input
                  type="radio"
                  name="period-selector"
                  value={opt.key}
                  checked={on}
                  onChange={() => setSelectedKey(opt.key)}
                  style={{ marginTop: 5, accentColor: 'var(--color-accent, #00B5A5)' }}
                  aria-label={opt.label}
                />
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--color-navy)' }}>
                    {opt.label}
                    {opt.badge && <span style={badgeStyle('var(--color-accent, #00B5A5)', '#fff')}>{opt.badge}</span>}
                  </div>
                  <div style={{ fontSize: 13, color: '#6b7280', marginTop: 2 }}>{opt.note}</div>
                </div>
              </label>
            );
          })}
        </div>
      </section>

      {/* ─── 基本入力 ─── */}
      <section>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: 'var(--color-navy)', marginBottom: 12 }}>設備と運転</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
          <label style={{ fontSize: 15, fontWeight: 600, display: 'block' }}>
            提供容量 [kW]
            <input
              type="number"
              min={0}
              step={100}
              value={capacityKw}
              onChange={(e) => setCapacityKw(Number(e.target.value))}
              style={inputStyle}
              aria-label="提供容量（kW）"
            />
            <span style={{ fontSize: 15, fontWeight: 400, color: '#6b7280', marginTop: 2, display: 'block' }}>市場に出す出力</span>
          </label>

          <label style={{ fontSize: 15, fontWeight: 600, display: 'block' }}>
            年間提供コマ数 [30 分]
            <input
              type="number"
              min={0}
              max={BLOCKS_PER_YEAR}
              step={100}
              value={blocks}
              onChange={(e) => setBlocks(Number(e.target.value))}
              style={inputStyle}
              aria-label="年間提供コマ数"
            />
            <span style={{ fontSize: 15, fontWeight: 400, color: '#6b7280', marginTop: 2, display: 'block' }}>
              最大 {BLOCKS_PER_YEAR.toLocaleString()}（365日×48コマ）。実際はこれより少なくなります。
            </span>
          </label>

          <div style={{ fontSize: 15 }}>
            <span style={{ fontWeight: 600 }}>複合調整力</span>
            <div style={{ marginTop: 8 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={includeComposite}
                  onChange={(e) => setIncludeComposite(e.target.checked)}
                  aria-label="複合調整力を含める"
                />
                <span>複合も表に入れる</span>
              </label>
              <span style={{ fontSize: 15, color: '#6b7280', marginTop: 4, display: 'block' }}>
                一次〜三次①をまとめて入札する商品です。同じ出力を二重に数えないよう、はじめは外しています。
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 商品別 落札率 + 収益 ─── */}
      <section>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: 'var(--color-navy)', marginBottom: 12 }}>商品ごとの落札率と、1年の収入の見込み</h2>
        <p style={{ fontSize: 15, color: '#6b7280', marginBottom: 8 }}>
          落札率は仮の値です（保証ではありません）。実際の見込みに合わせて変えてください。
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>商品</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>単価（{active.label}の平均）</th>
                <th style={{ ...thStyle, textAlign: 'center' }}>落札率 [%]</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>1年の収入の見込み</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key}>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                    <span style={{ fontWeight: 600 }}>{r.label}</span>
                    {r.key === 'tertiary-2' && <span style={badgeStyle('#fef3c7', '#92400e')}>落札はごくわずか</span>}
                    {r.key === 'composite' && <span style={badgeStyle('#ede9fe', '#5b21b6')}>二重に注意</span>}
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'right', whiteSpace: 'nowrap' }}>
                    {r.price.toFixed(2)} <span style={{ fontSize: 15, color: '#6b7280' }}>円/ΔkW・30分</span>
                    {/* 平均と期間の中の幅を必ず同じ視野に置く（平均だけだと「この値段がずっと続く」と読まれる） */}
                    {r.range && (
                      <>
                        <br />
                        <span style={{ fontSize: 15, color: '#6b7280' }}>
                          月ごと {r.range.min.toFixed(2)}〜{r.range.max.toFixed(2)}・落札のあった月 {r.range.awardedMonths} か月
                        </span>
                      </>
                    )}
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'center' }}>
                    <input
                      type="number"
                      value={r.rate}
                      min={0}
                      max={100}
                      step={0.1}
                      onChange={(e) => setRates((s) => ({ ...s, [r.key]: Number(e.target.value) }))}
                      style={{ ...inputStyle, width: 80, textAlign: 'right', margin: '0 auto' }}
                      aria-label={`${r.label} 落札率`}
                    />
                  </td>
                  <td
                    style={{
                      ...tdStyle,
                      textAlign: 'right',
                      whiteSpace: 'nowrap',
                      fontWeight: r.revenue > 0 ? 600 : 400,
                      color: r.revenue > 0 ? 'var(--color-navy)' : '#6b7280',
                    }}
                  >
                    {r.revenue > 0 ? fmtYen(r.revenue) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* 合計は表の外に出す（狭い画面では表の右端が隠れるため） */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            gap: '2px 16px',
            padding: '10px',
            borderTop: '2px solid var(--color-navy)',
            fontWeight: 700,
          }}
        >
          <span style={{ fontSize: 15 }}>1年の収入の合計（おおまかな見込み）</span>
          <span style={{ fontSize: 20, color: 'var(--color-navy)' }}>{fmtYen(total)}</span>
        </div>
        <p style={{ fontSize: 15, color: '#6b7280', marginTop: 8, lineHeight: 1.7 }}>
          充電の電気代、アグリゲーターの手数料、約束した量を出せなかったときのペナルティは引いていません。
        </p>
      </section>

      {/* ─── 計算式 ─── */}
      <section
        style={{
          padding: '12px 14px',
          background: 'var(--color-bg, #f9fafb)',
          border: '1px solid var(--color-border, #e5e7eb)',
          borderRadius: 6,
          fontSize: 15,
          color: '#6b7280',
          lineHeight: 1.7,
        }}
      >
        <strong style={{ color: '#374151' }}>計算のしかた</strong>
        <br />
        1年の収入[円] = 単価[円/ΔkW・30分] × 提供容量[kW] × 年間提供コマ数 × (落札率[%] ÷ 100)
        <br />
        {`三次調整力②の落札率のはじめの値（${PRODUCTS.find((p) => p.key === 'tertiary-2')?.defRate}%）は、`}落札された量のうち蓄電池が占める割合に合わせています
        {t2.over50VolumePct !== null && t2.over50CostPct !== null &&
          `（${t2.periodLabel}は、50円を超えた落札は量の ${t2.over50VolumePct} %ほどで、費用の ${t2.over50CostPct} %ほどを占めました）`}
        。
      </section>
    </div>
  );
}

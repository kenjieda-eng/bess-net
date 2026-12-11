/**
 * JEPX ダッシュボード (Client Component) — 直近 30 日の動きと、値差の試算
 *
 * ★2026-12-07（模擬データの置き換えの便）: 作りものの数字（src/data/jepx-history.ts）をやめ、本物の日次の値に替えた。
 *   数字は全部、prebuild の生成物（src/lib/generated/jepx-dashboard.json ＝ scripts/precompute-jepx-dashboard.ts が
 *   EIC Data の JEPX 日次系列から作る）を、ページ（サーバ）から props で受ける。ここでは外部を読まない。
 *   計算の式は src/lib/jepx-dashboard.ts の 1 か所（#119）。
 *
 * 機能:
 *   - 価格推移（直近 30 日: 日平均・高い 8 コマの平均・安い 8 コマの平均）
 *   - エリア × 日のヒートマップ（日平均 / 4 時間ぶんの値差）※30 分ごとの値はカタログに無いので出さない
 *   - 月ごとの平均（そろった直近 12 か月）
 *   - 値差の試算（容量と往復効率を入れる。1 日 1 回・4 時間ぶん）
 *   - URL 共有
 * やめたもの: CSV 出力（模擬データを書き出していた。日ごとの値の CSV は、上の表の「引用を開く」から）・1 日 2 サイクルの計算。
 *
 * ★2026-12-08（市場のページの直しの便）: 初めに選ぶエリアを東京からシステムプライスに替え、「最後の日」の行と月の表に
 *   エリアの名前を書く。ページの文字だけを読むと、選択肢の先頭の「システムプライス」の直後に東京の値が並び、
 *   東京の値をシステムプライスと取り違えやすかった（12/8 の本番: 東京 29.18・システムプライス 25.29）。
 */

'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  DASH_AREAS,
  DASH_AREA_LABEL,
  arbitrageSummary,
  compareAreas,
  dashFmt2,
  dashFmtYen,
  dashMd,
  dashYm,
  type ArbitrageSummary,
  type DashAreaKey,
  type DashDay,
  type DashMonth,
  type JepxDashData,
} from '@/lib/jepx-dashboard';
import { ROUND_TRIP_EFFICIENCY } from '@/lib/storage-assumptions';

type View = 'price' | 'heatmap' | 'monthly' | 'arbitrage';
type HeatMetric = 'spot' | 'spread8';
const VIEWS: Array<{ id: View; label: string }> = [
  { id: 'price', label: '価格推移' },
  { id: 'heatmap', label: 'エリア × 日' },
  { id: 'monthly', label: '月ごとの平均' },
  { id: 'arbitrage', label: '値差の試算' },
];

export default function JEPXDashboard({ data }: { data: JepxDashData }) {
  const [view, setView] = useState<View>('price');
  const [area, setArea] = useState<DashAreaKey>('system');
  const [heatMetric, setHeatMetric] = useState<HeatMetric>('spot');
  const [capacityMWh, setCapacityMWh] = useState<number>(10);
  // Ck-1 A9: 往復効率の既定はサイト内 1 箇所（storage-assumptions.ts・NREL ATB 2025 年版の 85%）
  const [efficiency, setEfficiency] = useState<number>(ROUND_TRIP_EFFICIENCY.value);
  const [shareMsg, setShareMsg] = useState<string>('');

  // URL 復元
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const v = sp.get('view');
    const a = sp.get('area');
    const m = sp.get('metric');
    const c = Number(sp.get('cap'));
    const e = Number(sp.get('eff'));
    if (v && VIEWS.some((x) => x.id === v)) setView(v as View);
    if (a && (DASH_AREAS as readonly string[]).includes(a)) setArea(a as DashAreaKey);
    if (m === 'spot' || m === 'spread8') setHeatMetric(m);
    if (sp.get('cap') && c >= 1 && c <= 500) setCapacityMWh(c);
    if (sp.get('eff') && e >= 0.5 && e <= 1) setEfficiency(e);
  }, []);

  // URL 同期
  useEffect(() => {
    const sp = new URLSearchParams();
    sp.set('view', view);
    sp.set('area', area);
    if (view === 'heatmap') sp.set('metric', heatMetric);
    if (view === 'arbitrage') {
      sp.set('cap', String(capacityMWh));
      sp.set('eff', String(efficiency));
    }
    window.history.replaceState(null, '', `?${sp.toString()}`);
  }, [view, area, heatMetric, capacityMWh, efficiency]);

  const handleShare = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).then(() => {
        setShareMsg('URL をコピーしました');
        setTimeout(() => setShareMsg(''), 2000);
      });
    }
  };

  const dailyRecords = data.daily[area] ?? [];
  const monthlyRecords = data.monthly[area] ?? [];
  const validInputs = capacityMWh >= 1 && capacityMWh <= 500 && efficiency >= 0.5 && efficiency <= 1;
  const arbResult = useMemo(() => (validInputs ? arbitrageSummary(dailyRecords, capacityMWh, efficiency) : null), [validInputs, dailyRecords, capacityMWh, efficiency]);
  const areaComparison = useMemo(() => (validInputs ? compareAreas(data.daily, capacityMWh, efficiency) : null), [validInputs, data.daily, capacityMWh, efficiency]);

  if (data.days.length === 0) {
    return (
      <p style={{ fontSize: 15, color: 'var(--color-muted)', lineHeight: 1.7 }}>
        直近 30 日の値を読み込めませんでした（サイトを作り直すときのデータの取得の失敗）。次に作り直すときに戻ります。日ごとの値は、上の表をご覧ください。
      </p>
    );
  }

  const first = data.days[0];
  const last = data.days[data.days.length - 1];

  return (
    <div>
      {/* ビュー切替タブ */}
      <div role="tablist" aria-label="JEPX の見方" style={{ display: 'flex', gap: 8, borderBottom: '1px solid var(--color-border)', marginBottom: 16, flexWrap: 'wrap' }}>
        {VIEWS.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={view === tab.id}
            onClick={() => setView(tab.id)}
            style={{
              padding: '8px 14px',
              border: 'none',
              borderBottom: view === tab.id ? '2px solid var(--color-accent)' : '2px solid transparent',
              background: 'transparent',
              cursor: 'pointer',
              fontWeight: view === tab.id ? 700 : 500,
              color: view === tab.id ? 'var(--color-accent)' : 'var(--color-text)',
              fontSize: 15,
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* エリア選択 */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16, alignItems: 'center' }}>
        {view !== 'heatmap' ? (
          <>
            <label htmlFor="jepx-dash-area" style={{ fontSize: 15, fontWeight: 600 }}>
              エリア:
            </label>
            <select
              id="jepx-dash-area"
              value={area}
              onChange={(e) => setArea(e.target.value as DashAreaKey)}
              style={{ padding: '6px 10px', border: '1px solid var(--color-border)', borderRadius: 4, fontSize: 15 }}
            >
              {DASH_AREAS.map((a) => (
                <option key={a} value={a}>
                  {DASH_AREA_LABEL[a]}
                </option>
              ))}
            </select>
          </>
        ) : (
          <>
            <label htmlFor="jepx-dash-metric" style={{ fontSize: 15, fontWeight: 600 }}>
              色にする値:
            </label>
            <select
              id="jepx-dash-metric"
              value={heatMetric}
              onChange={(e) => setHeatMetric(e.target.value as HeatMetric)}
              style={{ padding: '6px 10px', border: '1px solid var(--color-border)', borderRadius: 4, fontSize: 15 }}
            >
              <option value="spot">日平均</option>
              <option value="spread8">4 時間ぶんの値差</option>
            </select>
          </>
        )}
        <button onClick={handleShare} style={{ padding: '6px 12px', fontSize: 15, background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 4, cursor: 'pointer' }}>
          URL共有
        </button>
        {shareMsg && (
          <span style={{ fontSize: 15, color: 'var(--color-accent)' }} aria-live="polite">
            {shareMsg}
          </span>
        )}
      </div>

      <p style={{ fontSize: 14, color: 'var(--color-muted)', marginTop: 0, marginBottom: 12 }}>
        {view === 'monthly'
          ? `${data.months.length > 0 ? `${dashYm(data.months[0])}〜${dashYm(data.months[data.months.length - 1])}` : ''}（全部の日がそろった月だけ）。単位は円/kWh。`
          : `受渡日 ${dashMd(first)}〜${dashMd(last)} の ${data.days.length} 日ぶん。${view === 'arbitrage' ? '' : '単位は円/kWh。'}`}
      </p>

      {view === 'price' && <PriceChart records={dailyRecords} label={DASH_AREA_LABEL[area]} />}
      {view === 'heatmap' && <AreaDayHeatmap data={data} metric={heatMetric} />}
      {view === 'monthly' && <MonthlyChart records={monthlyRecords} label={DASH_AREA_LABEL[area]} />}
      {view === 'arbitrage' && (
        <ArbitrageView
          area={area}
          dayCount={data.days.length}
          capacityMWh={capacityMWh}
          setCapacityMWh={setCapacityMWh}
          efficiency={efficiency}
          setEfficiency={setEfficiency}
          result={arbResult}
          comparison={areaComparison}
        />
      )}

      <div style={{ fontSize: 14, color: 'var(--color-muted)', marginTop: 16, lineHeight: 1.7 }}>
        {data.notice_lines.map((line) => (
          <p key={line} style={{ margin: '0 0 4px', overflowWrap: 'anywhere' }}>
            {line}
          </p>
        ))}
        <p style={{ margin: 0 }}>
          データは EIC Data（data.eic-jp.org）から読み込み、直近 {data.days.length} 日ぶんの値と月ごとの平均は当サイトが取り出し・計算しました。集計した日: {data.run_date}。30 分ごとの値は出していません。もとの値は{' '}
          <a href="https://www.jepx.jp/" target="_blank" rel="noopener noreferrer">
            JEPX のサイト
          </a>
          で公表されています。
        </p>
      </div>
    </div>
  );
}

// 価格推移チャート (SVG line): 日平均・高い 8 コマの平均・安い 8 コマの平均
function PriceChart({ records, label }: { records: DashDay[]; label: string }) {
  const W = 720,
    H = 280,
    PAD = 40;
  const all = records.flatMap((r) => [r.spot, r.high8, r.low8]).filter((v): v is number => v !== null);
  if (records.length < 2 || all.length === 0) return <p style={{ fontSize: 15, color: 'var(--color-muted)' }}>この期間の値がありません。</p>;
  const yMax = Math.max(...all) * 1.05 || 1;
  const xs = records.map((_, i) => PAD + (i / (records.length - 1)) * (W - PAD * 2));
  const ys = (v: number) => H - PAD - (v / yMax) * (H - PAD * 2);
  const line = (pick: (r: DashDay) => number | null): string => {
    let d = '';
    let pen = false;
    records.forEach((r, i) => {
      const v = pick(r);
      if (v === null) {
        pen = false;
        return;
      }
      d += `${pen ? 'L' : 'M'} ${xs[i].toFixed(1)} ${ys(v).toFixed(1)} `;
      pen = true;
    });
    return d;
  };
  const lastRec = records[records.length - 1];
  return (
    <div>
      <div style={{ overflowX: 'auto' }}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', maxWidth: W, height: 'auto' }} role="img" aria-label={`${label}の直近 ${records.length} 日の価格推移`}>
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = PAD + t * (H - PAD * 2);
            const v = yMax * (1 - t);
            return (
              <g key={t}>
                <line x1={PAD} y1={y} x2={W - PAD} y2={y} stroke="#eee" />
                <text x={PAD - 4} y={y + 4} fontSize={10} textAnchor="end" fill="#666">
                  {Math.round(v)}
                </text>
              </g>
            );
          })}
          <path d={line((r) => r.high8)} fill="none" stroke="#c2410c" strokeWidth={1.2} strokeDasharray="4,3" />
          <path d={line((r) => r.low8)} fill="none" stroke="#0e7490" strokeWidth={1.2} strokeDasharray="4,3" />
          <path d={line((r) => r.spot)} fill="none" stroke="#1E5BA8" strokeWidth={2.2} />
          {[0, Math.floor(records.length / 2), records.length - 1].map((i) => (
            <text key={i} x={xs[i]} y={H - PAD + 14} fontSize={10} textAnchor="middle" fill="#666">
              {dashMd(records[i].date)}
            </text>
          ))}
          <g transform={`translate(${PAD + 8}, ${PAD - 30})`}>
            <line x1={0} y1={8} x2={16} y2={8} stroke="#1E5BA8" strokeWidth={2.2} />
            <text x={20} y={11} fontSize={10} fill="#333">
              日平均
            </text>
            <line x1={70} y1={8} x2={86} y2={8} stroke="#c2410c" strokeWidth={1.2} strokeDasharray="4,3" />
            <text x={90} y={11} fontSize={10} fill="#333">
              高い 8 コマの平均
            </text>
            <line x1={190} y1={8} x2={206} y2={8} stroke="#0e7490" strokeWidth={1.2} strokeDasharray="4,3" />
            <text x={210} y={11} fontSize={10} fill="#333">
              安い 8 コマの平均
            </text>
          </g>
        </svg>
      </div>
      <p style={{ fontSize: 14, color: 'var(--color-muted)', marginTop: 8, lineHeight: 1.7 }}>
        {label}・最後の日（{dashMd(lastRec.date)}）: 日平均 {dashFmt2(lastRec.spot)}・高い 8 コマの平均 {dashFmt2(lastRec.high8)}・安い 8 コマの平均 {dashFmt2(lastRec.low8)}・4 時間ぶんの値差{' '}
        {dashFmt2(lastRec.spread8)}・2 時間ぶんの値差 {dashFmt2(lastRec.spread4)}（円/kWh）。
      </p>
    </div>
  );
}

// エリア × 日のヒートマップ（色が濃いほど高い。マスの数字は四捨五入した円/kWh）
function AreaDayHeatmap({ data, metric }: { data: JepxDashData; metric: HeatMetric }) {
  const values = DASH_AREAS.flatMap((a) => data.daily[a].map((d) => d[metric])).filter((v): v is number => v !== null);
  if (values.length === 0) return <p style={{ fontSize: 15, color: 'var(--color-muted)' }}>この期間の値がありません。</p>;
  const vMax = Math.max(...values);
  const vMin = Math.min(...values);
  const span = vMax - vMin || 1;
  // 薄い青（#f0f7ff）→ 紺（#0F2D4F）
  const cell = (v: number): { background: string; color: string } => {
    const t = (v - vMin) / span;
    const c = (from: number, to: number) => Math.round(from + (to - from) * t);
    return { background: `rgb(${c(240, 15)},${c(247, 45)},${c(255, 79)})`, color: t > 0.5 ? '#fff' : '#1f2937' };
  };
  const name = metric === 'spot' ? '日平均' : '4 時間ぶんの値差';
  return (
    <div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'collapse', fontSize: 11, lineHeight: 1 }} aria-label={`エリア × 日の${name}（円/kWh）`}>
          <thead>
            <tr>
              <th scope="col" style={{ padding: '2px 6px', textAlign: 'left', fontSize: 12, minWidth: 96 }}>
                エリア
              </th>
              {data.days.map((d, i) => (
                <th key={d} scope="col" style={{ padding: '2px 0', fontWeight: 'normal', fontSize: 10, minWidth: 26, color: '#666' }}>
                  {i % 5 === 0 || i === data.days.length - 1 ? dashMd(d) : ''}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DASH_AREAS.map((a) => (
              <tr key={a}>
                <th scope="row" style={{ padding: '2px 6px', textAlign: 'left', whiteSpace: 'nowrap', fontSize: 12, fontWeight: a === 'system' ? 700 : 500 }}>
                  {DASH_AREA_LABEL[a]}
                </th>
                {data.daily[a].map((d) => {
                  const v = d[metric];
                  return (
                    <td
                      key={d.date}
                      title={`${d.date} ${DASH_AREA_LABEL[a]} ${name} ${dashFmt2(v)} 円/kWh`}
                      style={{ ...(v === null ? { background: '#f3f4f6', color: '#9ca3af' } : cell(v)), width: 26, height: 22, padding: 0, border: '1px solid #fff', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}
                    >
                      {v === null ? '—' : Math.round(v)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: 14, color: 'var(--color-muted)', marginTop: 8, lineHeight: 1.7 }}>
        {name}。色が濃いほど高い（この期間の最小 {dashFmt2(vMin)} 円〜最大 {dashFmt2(vMax)} 円）。マスの数字は、円/kWh を四捨五入した値です。同じ日に色が分かれている所は、エリアの間で価格が分かれた日です。
      </p>
    </div>
  );
}

// 月ごとの平均 (bar chart) と、その表
function MonthlyChart({ records, label }: { records: DashMonth[]; label: string }) {
  const vals = records.map((r) => r.spot).filter((v): v is number => v !== null);
  if (records.length === 0 || vals.length === 0) return <p style={{ fontSize: 15, color: 'var(--color-muted)' }}>この期間の値がありません。</p>;
  const W = 720,
    H = 240,
    PAD = 40;
  const vMax = Math.max(...vals) * 1.15 || 1;
  const step = (W - PAD * 2) / records.length;
  const barW = step * 0.7;
  return (
    <div>
      <div style={{ overflowX: 'auto' }}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', maxWidth: W, height: 'auto' }} role="img" aria-label={`${label}の月ごとの平均`}>
          {[0, 0.5, 1].map((t) => {
            const y = PAD + t * (H - PAD * 2);
            return (
              <g key={t}>
                <line x1={PAD} y1={y} x2={W - PAD} y2={y} stroke="#eee" />
                <text x={PAD - 4} y={y + 4} fontSize={10} textAnchor="end" fill="#666">
                  {Math.round(vMax * (1 - t))}
                </text>
              </g>
            );
          })}
          {records.map((r, i) => {
            const x = PAD + (i + 0.5) * step - barW / 2;
            const h = r.spot === null ? 0 : (r.spot / vMax) * (H - PAD * 2);
            return (
              <g key={r.ym}>
                <rect x={x} y={H - PAD - h} width={barW} height={h} fill="#1E5BA8" opacity={0.85} />
                <text x={x + barW / 2} y={H - PAD + 12} fontSize={9} textAnchor="middle" fill="#666">
                  {r.ym.slice(2).replace('-', '/')}
                </text>
                <text x={x + barW / 2} y={H - PAD - h - 4} fontSize={9} textAnchor="middle" fill="#333">
                  {r.spot === null ? '—' : r.spot.toFixed(1)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div style={{ overflowX: 'auto', marginTop: 8 }}>
        <table style={{ borderCollapse: 'collapse', fontSize: 14, fontVariantNumeric: 'tabular-nums' }}>
          <caption style={{ captionSide: 'top', textAlign: 'left', fontSize: 14, color: 'var(--color-muted)', paddingBottom: 4 }}>{label}（円/kWh）</caption>
          <thead>
            <tr style={{ background: 'var(--color-bg)' }}>
              <th scope="col" style={{ padding: '6px 10px', textAlign: 'left', border: '1px solid var(--color-border)' }}>
                月
              </th>
              <th scope="col" style={{ padding: '6px 10px', textAlign: 'right', border: '1px solid var(--color-border)' }}>
                日平均の月の平均
              </th>
              <th scope="col" style={{ padding: '6px 10px', textAlign: 'right', border: '1px solid var(--color-border)' }}>
                4 時間ぶんの値差の月の平均
              </th>
            </tr>
          </thead>
          <tbody>
            {[...records].reverse().map((r) => (
              <tr key={r.ym}>
                <th scope="row" style={{ padding: '6px 10px', textAlign: 'left', border: '1px solid var(--color-border)', fontWeight: 500, whiteSpace: 'nowrap' }}>
                  {dashYm(r.ym)}
                </th>
                <td style={{ padding: '6px 10px', textAlign: 'right', border: '1px solid var(--color-border)' }}>{dashFmt2(r.spot)}</td>
                <td style={{ padding: '6px 10px', textAlign: 'right', border: '1px solid var(--color-border)' }}>{dashFmt2(r.spread8)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// 値差の試算
function ArbitrageView({
  area,
  dayCount,
  capacityMWh,
  setCapacityMWh,
  efficiency,
  setEfficiency,
  result,
  comparison,
}: {
  area: DashAreaKey;
  dayCount: number;
  capacityMWh: number;
  setCapacityMWh: (v: number) => void;
  efficiency: number;
  setEfficiency: (v: number) => void;
  result: ArbitrageSummary | null;
  comparison: ReturnType<typeof compareAreas> | null;
}) {
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 12 }}>
        <div>
          <label htmlFor="jepx-dash-cap" style={{ fontSize: 15, fontWeight: 600, display: 'block', marginBottom: 4 }}>
            容量 (MWh)
          </label>
          <input
            id="jepx-dash-cap"
            type="number"
            min={1}
            max={500}
            step={1}
            value={capacityMWh}
            onChange={(e) => setCapacityMWh(Number(e.target.value))}
            style={{ width: '100%', padding: '6px 8px', border: '1px solid var(--color-border)', borderRadius: 4 }}
          />
        </div>
        <div>
          <label htmlFor="jepx-dash-eff" style={{ fontSize: 15, fontWeight: 600, display: 'block', marginBottom: 4 }}>
            往復効率 (%)
          </label>
          <input
            id="jepx-dash-eff"
            type="number"
            min={50}
            max={100}
            step={1}
            value={Math.round(efficiency * 100)}
            onChange={(e) => setEfficiency(Number(e.target.value) / 100)}
            style={{ width: '100%', padding: '6px 8px', border: '1px solid var(--color-border)', borderRadius: 4 }}
          />
        </div>
      </div>

      <p style={{ fontSize: 14, color: 'var(--color-muted)', marginTop: 0, marginBottom: 16, lineHeight: 1.7 }}>
        計算: 容量 × 1,000 ×（高い 8 コマの平均 − 安い 8 コマの平均 ÷ 往復効率）。1 日 1 回、その日の高い 8 コマ（4 時間ぶん）で放電し、安い 8 コマで充電できたとした場合の、売りと買いの差額です。差額が負になる日は、動かさないとして 0 にしています。
      </p>

      {result === null ? (
        <p style={{ fontSize: 15, color: 'var(--color-muted)' }}>容量は 1〜500 MWh、往復効率は 50〜100% で入れてください。</p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 16 }}>
          <Card label={`${DASH_AREA_LABEL[area]}・1 日あたりの平均（${result.days} 日）`} value={dashFmtYen(result.avgPerDay)} accent />
          <Card label={`${result.days} 日の合計`} value={dashFmtYen(result.total)} />
          <Card label="最も大きかった日" value={result.best ? `${dashFmtYen(result.best.value)}（${dashMd(result.best.date)}）` : '—'} />
          <Card label="最も小さかった日" value={result.worst ? `${dashFmtYen(result.worst.value)}（${dashMd(result.worst.date)}）` : '—'} />
        </div>
      )}

      {comparison && (
        <div style={{ marginTop: 16 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>エリアごとの比べ（直近 {dayCount} 日）</h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15, fontVariantNumeric: 'tabular-nums' }}>
              <thead>
                <tr style={{ background: 'var(--color-bg)' }}>
                  <th scope="col" style={{ padding: 6, textAlign: 'left', border: '1px solid var(--color-border)' }}>
                    エリア
                  </th>
                  <th scope="col" style={{ padding: 6, textAlign: 'right', border: '1px solid var(--color-border)' }}>
                    1 日あたりの平均（円）
                  </th>
                  <th scope="col" style={{ padding: 6, textAlign: 'right', border: '1px solid var(--color-border)' }}>
                    4 時間ぶんの値差の平均（円/kWh）
                  </th>
                  <th scope="col" style={{ padding: 6, textAlign: 'right', border: '1px solid var(--color-border)' }}>
                    差額が 0 の日
                  </th>
                </tr>
              </thead>
              <tbody>
                {comparison.map((r) => (
                  <tr key={r.area} style={{ background: r.area === area ? 'rgba(0, 102, 204, 0.08)' : 'transparent' }}>
                    <th scope="row" style={{ padding: 6, border: '1px solid var(--color-border)', textAlign: 'left', fontWeight: r.area === area ? 700 : 500 }}>
                      {DASH_AREA_LABEL[r.area]}
                      {r.area === 'system' ? '（参考）' : ''}
                    </th>
                    <td style={{ padding: 6, textAlign: 'right', border: '1px solid var(--color-border)' }}>{r.summary.avgPerDay === null ? '—' : Math.round(r.summary.avgPerDay).toLocaleString('ja-JP')}</td>
                    <td style={{ padding: 6, textAlign: 'right', border: '1px solid var(--color-border)' }}>{dashFmt2(r.summary.avgSpread8)}</td>
                    <td style={{ padding: 6, textAlign: 'right', border: '1px solid var(--color-border)' }}>{r.summary.days > 0 ? `${r.summary.zeroDays} 日` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <p style={{ fontSize: 14, color: 'var(--color-muted)', marginTop: 12, lineHeight: 1.7 }}>
        <strong>上限の目安で、実際の収益ではありません。</strong>高いコマと安いコマは続いた時間とは限らず、充電と放電の順番も考えていません（先に高いコマが来る日もあります）。取引の手数料、充電・放電にかかるそのほかの費用、設備の費用、劣化、ほかの市場との使い分けは入っていません。システムプライスは、連系線の制約が無いとした場合の全国ひとつの価格で、実際の売り買いはエリアごとの価格で決まります（システムプライスの行は参考）。
      </p>
    </div>
  );
}

function Card({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div
      style={{
        padding: 12,
        border: '1px solid var(--color-border)',
        borderRadius: 6,
        background: accent ? 'rgba(0, 102, 204, 0.08)' : 'transparent',
      }}
    >
      <div style={{ fontSize: 12, color: 'var(--color-muted)', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: accent ? 18 : 16, fontWeight: 700 }}>{value}</div>
    </div>
  );
}

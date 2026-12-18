'use client';

/**
 * src/components/IRRSimulator.tsx
 *
 * 蓄電池IRRシミュレーター UI (依頼AM、業界唯一機能)
 *
 * 機能:
 *  - 3 ステップフォーム (設備 / 投資 / 市場前提)
 *  - 楽観 / 標準 / 悲観 の 3 シナリオ並列計算 + 結果表示
 *  - 年次キャッシュフロー SVG チャート (Recharts 非依存、軽量)
 *  - 感応度分析 ±10%
 *  - CSV エクスポート (年次CF含む)
 *  - URL params で入力共有 (window.location + history.replaceState、落とし穴 #92 対応)
 *  - アクセシビリティ: ARIA、キーボード操作、コントラスト WCAG AA
 *
 * 落とし穴対応:
 *  - #92: useSearchParams 不使用、window.location.search を mount 時に CSR で復元
 *  - #95-98: microCMS リクエストなし (client-side 計算のみ、サイト最安全)
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';

/** NREL ATB 蓄電池CAPEX 3シナリオ（page.tsx から props 経由で受け取る） */
export interface CapexNrelData {
  low:  number;  // ¥/kWh、楽観（mid × 0.80、感度レンジ・仮定）
  mid:  number;  // ¥/kWh、実データ（NREL ATB・米国前提）
  high: number;  // ¥/kWh、保守（mid × 1.20、感度レンジ・仮定）
  fxJpyPerUsd:    number;  // 円換算レート（最新 fx-usdjpy-monthly-avg）
  capexUsdPerKwh: number;  // 元値（$/kWh = $/kW ÷ 4）
  atbYear:        number;  // NREL ATB の版（カタログの base year）
  fxMonthLabel:   string;  // 為替の対象月「2026年8月」
}
import {
  calculateAll,
  calculateSensitivity,
  type IRRInput,
  type IRRResult,
  type SensitivityResult,
} from '@/lib/irr-calculator';
import {
  COMMON_DEFAULTS,
  SCENARIO_DEFAULTS,
  SCENARIO_LABELS,
  SCENARIO_DESCRIPTIONS,
  SCENARIO_COLORS,
  getScenarioInput,
  PRESETS,
  applyPreset,
  TARGET_IRR_DEFAULT_PCT,
  type ScenarioKey,
  type PresetKey,
} from '@/lib/irr-defaults';
// IRR の逆算便（2026-12-17）: 目標の利回りから逆算（払える価格の上限）。計算と丸めは irr-reverse.ts → irr-calculator.ts の 1 か所
import { irrReverseRow, signedOku, targetIrrLabel, type IrrReverseRow } from '@/lib/irr-reverse';
// Nv-0c ■1: 容量市場の既定値はカタログ（OCCTO 約定結果の全国加重平均）から。画面の年度ラベル・出所もここから出す
import { CAPACITY_MARKET_NATIONAL as CMN, yenLabel } from '@/lib/capacity-market-defaults';
import { DEPTH_OF_DISCHARGE, PROJECT_LIFETIME_YEARS, ROUND_TRIP_EFFICIENCY } from '@/lib/storage-assumptions';
// T4 レンダー視点便: 節「貸し手の見方」。入力は既存の URL 共有に乗せる（空欄の項目は書かない）
import LenderView from '@/components/LenderView';
import {
  EMPTY_LENDER_INPUT,
  appendLenderParams,
  lenderFromParams,
  type CapSegmentView,
  type LenderTextInput,
} from '@/lib/lender-view-calc';
// ★Nv-0c: スポットの参照値（JEPX 30 分値の日内価差）は page.tsx（サーバ）で計算し、hint 文字列だけを props で受け取る。
//   ここで src/lib/spot-spread-reference.ts を import すると、日次 539 点 × 2 系列の JSON がクライアントに入り
//   ページ JS が約 9 kB 増えた（12.6 → 21.6 kB を実測）。
const SPOT_HINT_FALLBACK = '放電時の想定単価（当サイトの想定）';

const SCENARIO_KEYS: ScenarioKey[] = ['optimistic', 'standard', 'pessimistic'];

// ─────────────────────────────────────
// URL params シリアライズ (落とし穴 #92: window.location ベース)
// ─────────────────────────────────────

/**
 * ★Nv-0c: 既定値（base）と違う項目だけを書き出す。
 *   旧版は操作しなくても開いた瞬間に全 13 項目を URL に書き込んでいたため、ブックマークや共有 URL の多くに
 *   旧既定値（容量市場 8,000・需給調整 1,500）がそのまま入っている。全項目を書き続けると、カタログが更新されて
 *   既定値（中央値）が変わっても、ブックマークには古い値が残り続ける。
 */
function inputToParams(input: IRRInput, base: IRRInput = getScenarioInput('standard')): URLSearchParams {
  const sp = new URLSearchParams();
  // 数値 keys を短縮形で詰める (URL 短く保つ)
  const map: Record<string, keyof IRRInput> = {
    c: 'capacity_mwh',
    o: 'output_mw',
    e: 'efficiency',
    l: 'lifespan_years',
    cy: 'cycles_per_year',
    d: 'dod',
    cx: 'capex_oku',
    ox: 'opex_yen_per_mw_year',
    sb: 'subsidy_rate',
    sh: 'spot_high',
    sl: 'spot_low',
    cm: 'capacity_market_yen_per_kw_year',
    an: 'ancillary_yen_per_kw_month',
  };
  for (const [k, v] of Object.entries(map)) {
    const val = input[v];
    if (typeof val === 'number' && val !== base[v]) sp.set(k, String(val));
  }
  return sp;
}

function paramsToInput(sp: URLSearchParams, base: IRRInput): IRRInput {
  const map: Record<string, keyof IRRInput> = {
    c: 'capacity_mwh',
    o: 'output_mw',
    e: 'efficiency',
    l: 'lifespan_years',
    cy: 'cycles_per_year',
    d: 'dod',
    cx: 'capex_oku',
    ox: 'opex_yen_per_mw_year',
    sb: 'subsidy_rate',
    sh: 'spot_high',
    sl: 'spot_low',
    cm: 'capacity_market_yen_per_kw_year',
    an: 'ancillary_yen_per_kw_month',
  };
  const out: IRRInput = { ...base };
  for (const [k, v] of Object.entries(map)) {
    const sv = sp.get(k);
    if (sv !== null && sv !== '') {
      const n = Number(sv);
      if (Number.isFinite(n)) {
        (out as unknown as Record<string, number>)[v as string] = n;
      }
    }
  }
  return out;
}

/** IRR の逆算便: 目標の利回り（ti）は既定値と違うときだけ URL に書く（入力の項目と同じ扱い） */
function appendTargetParam(sp: URLSearchParams, targetIrrPct: number): URLSearchParams {
  if (targetIrrPct !== TARGET_IRR_DEFAULT_PCT) sp.set('ti', String(targetIrrPct));
  return sp;
}

function targetFromParams(sp: URLSearchParams): number {
  const sv = sp.get('ti');
  if (sv === null || sv === '') return TARGET_IRR_DEFAULT_PCT;
  const n = Number(sv);
  return Number.isFinite(n) && n > -100 ? n : TARGET_IRR_DEFAULT_PCT;
}

// ─────────────────────────────────────
// SVG キャッシュフロー チャート (Recharts 非依存、軽量自前実装)
// ─────────────────────────────────────

function CashflowChart({
  data,
  height = 480,
}: {
  data: Record<ScenarioKey, IRRResult>;
  height?: number;
}) {
  // EDA 改善 #5: 高さ 280 → 480 + SVG W 700 → 900 で aspect ratio 1.875:1 (FRED スタイル時系列)
  const lifespan = data.standard.cashflow.length - 1;
  // 全シナリオの cumulative の min/max を取得
  const allCumValues = SCENARIO_KEYS.flatMap((k) =>
    data[k].cashflow.map((c) => c.cumulative)
  );
  const yMin = Math.floor(Math.min(...allCumValues, -1) - 1);
  const yMax = Math.ceil(Math.max(...allCumValues, 1) + 1);
  const yRange = yMax - yMin;

  // padding (Y軸ラベル領域も拡大)
  const PAD_L = 72;
  const PAD_R = 24;
  const PAD_T = 40; // 凡例領域確保
  const PAD_B = 50;
  const W = 900;
  const H = height;
  const chartW = W - PAD_L - PAD_R;
  const chartH = H - PAD_T - PAD_B;

  const xScale = (year: number) => PAD_L + (year / lifespan) * chartW;
  const yScale = (cum: number) =>
    PAD_T + ((yMax - cum) / yRange) * chartH;

  // y 軸 grid (5 段)
  const yTicks: number[] = [];
  for (let i = 0; i <= 5; i++) {
    yTicks.push(yMin + (yRange * i) / 5);
  }

  // x 軸 grid (5 年刻み)
  const xTicks: number[] = [];
  for (let y = 0; y <= lifespan; y += 5) xTicks.push(y);
  if (xTicks[xTicks.length - 1] !== lifespan) xTicks.push(lifespan);

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: '100%', maxWidth: W, height: 'auto' }}
        role="img"
        aria-label="年次累積キャッシュフロー チャート (3 シナリオ並列)"
      >
        {/* y grid */}
        {yTicks.map((t, i) => (
          <g key={i}>
            <line
              x1={PAD_L}
              x2={PAD_L + chartW}
              y1={yScale(t)}
              y2={yScale(t)}
              stroke="#eee"
              strokeWidth={1}
            />
            <text
              x={PAD_L - 8}
              y={yScale(t) + 5}
              fontSize={14}
              textAnchor="end"
              fill="#666"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {t.toFixed(0)} 億
            </text>
          </g>
        ))}
        {/* x grid */}
        {xTicks.map((t, i) => (
          <g key={i}>
            <line
              x1={xScale(t)}
              x2={xScale(t)}
              y1={PAD_T}
              y2={PAD_T + chartH}
              stroke="#f3f3f3"
              strokeWidth={1}
            />
            <text
              x={xScale(t)}
              y={H - 16}
              fontSize={14}
              textAnchor="middle"
              fill="#666"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {t}年
            </text>
          </g>
        ))}
        {/* 0 ライン強調 */}
        {yTicks.includes(0) && (
          <line
            x1={PAD_L}
            x2={PAD_L + chartW}
            y1={yScale(0)}
            y2={yScale(0)}
            stroke="#888"
            strokeWidth={1.5}
            strokeDasharray="2,2"
          />
        )}
        {/* 各シナリオのライン */}
        {SCENARIO_KEYS.map((key) => {
          const points = data[key].cashflow
            .map((cf) => `${xScale(cf.year)},${yScale(cf.cumulative)}`)
            .join(' ');
          return (
            <polyline
              key={key}
              points={points}
              fill="none"
              stroke={SCENARIO_COLORS[key]}
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
          );
        })}
        {/* 凡例: PAD_T 拡大に伴い上部に移動、fontSize 12 → 14 */}
        <g transform={`translate(${PAD_L + 10}, 8)`}>
          {SCENARIO_KEYS.map((key, i) => (
            <g key={key} transform={`translate(${i * 110}, 0)`}>
              <line
                x1={0}
                y1={10}
                x2={24}
                y2={10}
                stroke={SCENARIO_COLORS[key]}
                strokeWidth={2.5}
              />
              <text x={30} y={14} fontSize={14} fill="#333" fontWeight={500}>
                {SCENARIO_LABELS[key]}
              </text>
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}

// ─────────────────────────────────────
// CSV エクスポート (papaparse 非依存)
// ─────────────────────────────────────

function buildCsv(
  inputs: Record<ScenarioKey, IRRInput>,
  results: Record<ScenarioKey, IRRResult>,
  targetIrrPct: number,
  reverse: Record<ScenarioKey, IrrReverseRow>
): string {
  const lines: string[] = [];
  lines.push('# 蓄電池IRRシミュレーター 結果出力 (bess-net.jp/tools/irr-simulator)');
  lines.push(`# 生成日時: ${new Date().toISOString()}`);
  // ★Nv-0c ■4・■5: 数値だけが注記なしで持ち出されないよう、CSV にも同じ注記を入れる
  lines.push('# ※ 概算です。結果の正確性は保証しません。投資判断は利用者ご自身の責任で行ってください。');
  lines.push('# ※ 同じ出力を複数の収益源（裁定取引・容量市場・需給調整）に同時に計上する簡易モデルです。実際の収益はこれより小さくなる可能性があります。');
  lines.push('');

  // サマリ
  lines.push('## サマリ');
  lines.push(',楽観,標準,悲観');
  lines.push(
    [
      'IRR (%)',
      results.optimistic.irr?.toFixed(2) ?? 'N/A',
      results.standard.irr?.toFixed(2) ?? 'N/A',
      results.pessimistic.irr?.toFixed(2) ?? 'N/A',
    ].join(',')
  );
  lines.push(
    [
      'NPV (億円)',
      results.optimistic.npv.toFixed(2),
      results.standard.npv.toFixed(2),
      results.pessimistic.npv.toFixed(2),
    ].join(',')
  );
  lines.push(
    [
      'Payback (年)',
      results.optimistic.payback_years?.toFixed(2) ?? '未達',
      results.standard.payback_years?.toFixed(2) ?? '未達',
      results.pessimistic.payback_years?.toFixed(2) ?? '未達',
    ].join(',')
  );
  lines.push(
    [
      '初期投資 (億円)',
      results.optimistic.initial_investment_oku.toFixed(2),
      results.standard.initial_investment_oku.toFixed(2),
      results.pessimistic.initial_investment_oku.toFixed(2),
    ].join(',')
  );
  lines.push('');

  // IRR の逆算便（2026-12-17）: 画面の「目標の利回りから逆算」と同じ値（irr-reverse.ts）
  lines.push('## 目標の利回りから逆算（払える価格の上限）');
  lines.push(`目標の利回り (%),${targetIrrPct}`);
  lines.push('# ※ 上限は、年次キャッシュフローを目標の利回りで割り引いて足した値です（価格＝初期の支払い。補助金を差し引いた後の初期投資・取得価格）。');
  lines.push('# ※ 収益を単純に足す簡易モデルなので、上限も実際より大きく出る方向です。価格の評価や査定ではありません。');
  lines.push(',楽観,標準,悲観');
  lines.push(['価格の上限 (億円)', ...SCENARIO_KEYS.map((k) => reverse[k].maxOku?.toFixed(2) ?? '届かない')].join(','));
  lines.push(['上限の 1kW あたり (万円)', ...SCENARIO_KEYS.map((k) => reverse[k].perKwManYen?.toFixed(1) ?? '')].join(','));
  lines.push(['上限の 1kWh あたり (万円)', ...SCENARIO_KEYS.map((k) => reverse[k].perKwhManYen?.toFixed(1) ?? '')].join(','));
  lines.push('');

  // 入力前提
  lines.push('## 入力前提');
  lines.push(',楽観,標準,悲観');
  const fields: Array<[string, keyof IRRInput]> = [
    ['容量 (MWh)', 'capacity_mwh'],
    ['出力 (MW)', 'output_mw'],
    ['効率 (%)', 'efficiency'],
    ['耐用年数', 'lifespan_years'],
    ['サイクル/年', 'cycles_per_year'],
    ['DoD (%)', 'dod'],
    ['CAPEX (億円)', 'capex_oku'],
    ['OPEX (円/MW/年)', 'opex_yen_per_mw_year'],
    ['補助金 (%)', 'subsidy_rate'],
    ['スポット高 (円/kWh)', 'spot_high'],
    ['スポット低 (円/kWh)', 'spot_low'],
    ['容量市場 (円/kW/年)', 'capacity_market_yen_per_kw_year'],
    ['需給調整 (円/kW/月)', 'ancillary_yen_per_kw_month'],
  ];
  for (const [label, key] of fields) {
    lines.push(
      [
        label,
        String(inputs.optimistic[key] ?? ''),
        String(inputs.standard[key] ?? ''),
        String(inputs.pessimistic[key] ?? ''),
      ].join(',')
    );
  }
  lines.push('');

  // 年次CF
  lines.push('## 年次累積キャッシュフロー (億円)');
  lines.push('年,楽観,標準,悲観');
  const lifespan = inputs.standard.lifespan_years;
  for (let y = 0; y <= lifespan; y++) {
    const o = results.optimistic.cashflow[y]?.cumulative.toFixed(2) ?? '';
    const s = results.standard.cashflow[y]?.cumulative.toFixed(2) ?? '';
    const p = results.pessimistic.cashflow[y]?.cumulative.toFixed(2) ?? '';
    lines.push(`${y},${o},${s},${p}`);
  }

  return lines.join('\n');
}

function downloadCsv(content: string, filename: string) {
  const bom = '﻿'; // Excel UTF-8 BOM
  const blob = new Blob([bom + content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ─────────────────────────────────────
// 数値入力フィールド共通コンポーネント
// ─────────────────────────────────────

function NumberField({
  label,
  value,
  onChange,
  step = 1,
  min,
  max,
  unit,
  hint,
  id,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  /** ★'any' を許す（Nv-0c）: 容量市場の既定値はカタログ由来で 500 の倍数にならず、step=500 だと既定値のまま :invalid になる */
  step?: number | 'any';
  min?: number;
  max?: number;
  unit?: string;
  hint?: string;
  id: string;
}) {
  return (
    <div style={{ marginBottom: 14 }}>
      {/* EDA 改善 1, 3: label fontSize 13 → 16、input fontSize 14 → 18、padding 拡大 */}
      <label
        htmlFor={id}
        style={{ display: 'block', fontSize: 16, fontWeight: 600, marginBottom: 6, color: '#334155' }}
      >
        {label}
        {unit && (
          <span style={{ color: 'var(--color-muted)', marginLeft: 4, fontWeight: 400 }}>
            ({unit})
          </span>
        )}
      </label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        value={value}
        step={step}
        min={min}
        max={max}
        onChange={(e) => {
          const v = parseFloat(e.target.value);
          if (Number.isFinite(v)) onChange(v);
        }}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="tabular-nums"
        style={{
          width: '100%',
          padding: '10px 14px',
          fontSize: 18,
          fontVariantNumeric: 'tabular-nums',
          border: '1px solid var(--color-border)',
          borderRadius: 6,
          fontFamily: 'inherit',
        }}
      />
      {hint && (
        <p
          id={`${id}-hint`}
          style={{
            fontSize: 15,
            color: 'var(--color-muted)',
            marginTop: 6,
            marginBottom: 0,
            lineHeight: 1.5,
          }}
        >
          {hint}
        </p>
      )}
    </div>
  );
}

// ─────────────────────────────────────
// メイン
// ─────────────────────────────────────

export default function IRRSimulator({
  capexNrel,
  spotHint,
  capSegments = [],
  capSourceText = '',
  productLabels = {},
}: {
  capexNrel?: CapexNrelData;
  /** スポット高値欄の hint（page.tsx がカタログの日内価差から組み立てる） */
  spotHint?: string;
  /** T4: 上限価格の区間（page.tsx が balancing-cap.ts の capSegments() から） */
  capSegments?: CapSegmentView[];
  /** T4: 上限価格の出典の文（page.tsx が組み立てる） */
  capSourceText?: string;
  /** T4: 需給調整の商品名（カタログの名前） */
  productLabels?: Record<string, string>;
}) {
  const SPOT_HINT = spotHint ?? SPOT_HINT_FALLBACK;
  // 入力 state: 3 シナリオ別の IRRInput を保持
  const [inputs, setInputs] = useState<Record<ScenarioKey, IRRInput>>({
    optimistic: getScenarioInput('optimistic'),
    standard: getScenarioInput('standard'),
    pessimistic: getScenarioInput('pessimistic'),
  });
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [activeEditing, setActiveEditing] = useState<ScenarioKey>('standard');
  const [hydrated, setHydrated] = useState(false);
  // EDA #1 (依頼36): C 案プリセット (高圧 / 大規模)、既存デフォルト = 大規模
  const [activePreset, setActivePreset] = useState<PresetKey>('large-scale');
  // NREL ATB CAPEX トグル（null = NREL未選択、プリセット/手入力優先）
  const [capexTier, setCapexTier] = useState<'low' | 'mid' | 'high' | null>(null);

  const handlePresetChange = (key: PresetKey) => {
    setActivePreset(key);
    setInputs(applyPreset(key));
  };

  // T4: 貸し手の見方の入力（文字列・初期値はすべて空欄）
  const [lender, setLender] = useState<LenderTextInput>(EMPTY_LENDER_INPUT);

  // IRR の逆算便（2026-12-17）: 目標の利回り（%・3 シナリオ共通・既定は NPV の割引率と同じ当サイトの想定値）
  const [targetIrr, setTargetIrr] = useState<number>(TARGET_IRR_DEFAULT_PCT);

  // ★Nv-0c: URL から復元した容量市場・需給調整が、現在の既定値と違うときに画面で知らせる
  const [urlOverride, setUrlOverride] = useState<{ cm: number; an: number } | null>(null);

  // mount 時に URL params から復元 (落とし穴 #92: useSearchParams 不使用)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sp = new URLSearchParams(window.location.search);
    if (sp.toString().length > 0) {
      // 共有 URL からの遷移時のみ、標準シナリオに override 適用
      const def = getScenarioInput('standard');
      const restored = paramsToInput(sp, def);
      if (
        restored.capacity_market_yen_per_kw_year !== def.capacity_market_yen_per_kw_year ||
        restored.ancillary_yen_per_kw_month !== def.ancillary_yen_per_kw_month
      ) {
        setUrlOverride({ cm: restored.capacity_market_yen_per_kw_year, an: restored.ancillary_yen_per_kw_month });
      }
      setInputs((prev) => ({
        ...prev,
        standard: paramsToInput(sp, prev.standard),
      }));
      setLender(lenderFromParams(sp));
      setTargetIrr(targetFromParams(sp));
    }
    setHydrated(true);
  }, []);

  // 入力変更時に URL を更新 (history.replaceState、history 汚染なし)
  // IRR の逆算便: ページ内の印（#reverse・#next-step）は残す（replaceState で消さない）
  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') return;
    const sp = appendTargetParam(appendLenderParams(inputToParams(inputs.standard), lender), targetIrr);
    const qs = sp.toString();
    const newUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
    if (window.location.pathname + window.location.search + window.location.hash !== newUrl) {
      window.history.replaceState(null, '', newUrl);
    }
  }, [inputs.standard, lender, targetIrr, hydrated]);

  // 計算結果 (memo、入力変更時のみ再計算)
  const results = useMemo<Record<ScenarioKey, IRRResult>>(() => ({
    optimistic: calculateAll(inputs.optimistic),
    standard: calculateAll(inputs.standard),
    pessimistic: calculateAll(inputs.pessimistic),
  }), [inputs]);

  const sensitivity = useMemo<SensitivityResult>(
    () => calculateSensitivity(inputs.standard),
    [inputs.standard]
  );

  // IRR の逆算便: 目標の利回りに届く価格の上限（3 シナリオ）
  const reverse = useMemo<Record<ScenarioKey, IrrReverseRow>>(() => ({
    optimistic: irrReverseRow(inputs.optimistic, targetIrr),
    standard: irrReverseRow(inputs.standard, targetIrr),
    pessimistic: irrReverseRow(inputs.pessimistic, targetIrr),
  }), [inputs, targetIrr]);

  // 個別 field 更新ヘルパ (現在編集中のシナリオに対し)
  const updateField = (field: keyof IRRInput, value: number) => {
    setInputs((prev) => ({
      ...prev,
      [activeEditing]: { ...prev[activeEditing], [field]: value },
    }));
  };

  const updateAllField = (field: keyof IRRInput, value: number) => {
    setInputs((prev) => ({
      optimistic: { ...prev.optimistic, [field]: value },
      standard: { ...prev.standard, [field]: value },
      pessimistic: { ...prev.pessimistic, [field]: value },
    }));
  };

  const resetDefaults = () => {
    setUrlOverride(null);
    setInputs({
      optimistic: getScenarioInput('optimistic'),
      standard: getScenarioInput('standard'),
      pessimistic: getScenarioInput('pessimistic'),
    });
  };

  const handleCsvExport = () => {
    const csv = buildCsv(inputs, results, targetIrr, reverse);
    downloadCsv(csv, `bess-irr-simulation-${new Date().toISOString().slice(0, 10)}.csv`);
  };

  const handleShareUrl = async () => {
    const sp = appendTargetParam(appendLenderParams(inputToParams(inputs.standard), lender), targetIrr);
    const qs = sp.toString();
    const url = `${window.location.origin}${window.location.pathname}${qs ? `?${qs}` : ''}`;
    try {
      await navigator.clipboard.writeText(url);
      alert('入力条件付き URL をクリップボードにコピーしました\n' + url);
    } catch {
      // fallback: prompt
      prompt('URL をコピーしてください:', url);
    }
  };

  // 現在編集中のシナリオの入力 (active editing)
  const cur = inputs[activeEditing];

  // ─────────────────────────────────────
  // 描画
  // ─────────────────────────────────────

  return (
    <div>
      {/* 注意書き */}
      <div
        style={{
          padding: 12,
          marginBottom: 16,
          background: '#fff8e1',
          border: '1px solid #f1c40f',
          borderRadius: 6,
          fontSize: 15,
        }}
      >
        {/* ★Nv-0c ■4・■5: 同時計上で過大になりうる方向を明示し、概算・非保証・利用者責任の 3 点を明記（5/11 設計メモの必須事項） */}
        ⚠️ <strong>この試算は概算です。結果の正確性は保証しません。投資判断は利用者ご自身の責任で行ってください。</strong>
        <br />
        この試算は、<strong>同じ出力を複数の収益源（裁定取引・容量市場・需給調整）に同時に計上する簡易モデル</strong>です。
        容量市場で落札した容量には供給力を提供する義務があり、同じ時間帯に同じ容量を複数の市場に提供することはできません。
        そのため<strong>実際の収益はこの試算より小さくなる可能性があります</strong>（収益の積み上げ方は改修予定です）。
        {urlOverride && (
          <>
            <br />
            {/* ★Nv-0c: 旧 URL（ブックマーク・共有）の値が黙って使われないよう、既定値との違いを見せる */}
            <span style={{ display: 'block', marginTop: 8, color: '#92400e' }}>
              ⚠️ <strong>URL で指定された値を標準シナリオに適用しています</strong>:
              容量市場対価 {yenLabel(urlOverride.cm)} 円/kW/年（現在の既定値 {yenLabel(CMN.median)}）、
              需給調整対価 {yenLabel(urlOverride.an)} 円/kW/月（現在は既定値なし＝0）。
              以前の既定値（容量市場 8,000・需給調整 1,500）は一次資料に対応が無かったため、2026-09-21 に変更しました。{' '}
              <button
                type="button"
                onClick={resetDefaults}
                style={{ padding: '2px 10px', fontSize: 15, border: '1px solid #92400e', borderRadius: 4, background: '#fff', cursor: 'pointer' }}
              >
                既定値に戻す
              </button>
            </span>
          </>
        )}
        {/* ★Nv-0c: 旧案内先 /explainer/grid-scale-bess には計算ロジックも前提値も書かれていなかった。ページ内の実在する節へ。 */}
        既定値の出所はページ上部の「既定値と出所」、計算式はページ下部の「<a href="#calc-logic" style={{color:'var(--color-accent, #0066cc)'}}>計算ロジック・前提</a>」をご覧ください。
      </div>

      {/* EDA #1 (依頼36): C 案プリセット (高圧 / 大規模)、業界事業者向けスケール切替 */}
      <div
        style={{
          marginBottom: 16,
          padding: 16,
          background: '#f8fafc',
          border: '1px solid var(--color-border)',
          borderRadius: 8,
        }}
      >
        <p style={{ fontSize: 16, fontWeight: 600, marginBottom: 10, color: '#334155' }}>
          🎯 プリセット選択 (業界事業者向けスケール)
        </p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {(Object.keys(PRESETS) as PresetKey[]).map((key) => {
            const p = PRESETS[key];
            const isActive = activePreset === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handlePresetChange(key)}
                aria-pressed={isActive}
                style={{
                  padding: '12px 18px',
                  textAlign: 'left',
                  background: isActive ? 'var(--color-accent, #0066cc)' : 'white',
                  color: isActive ? 'white' : '#475569',
                  border: isActive ? '2px solid var(--color-accent, #0066cc)' : '2px solid #cbd5e1',
                  borderRadius: 8,
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                  minWidth: 240,
                  flex: '1 1 240px',
                }}
              >
                <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 4 }}>
                  {p.label}
                </div>
                <div style={{
                  fontSize: 15,
                  color: isActive ? 'rgba(255,255,255,0.92)' : '#64748b',
                  lineHeight: 1.5,
                }}>
                  {p.description}
                </div>
              </button>
            );
          })}
        </div>
        <p style={{ fontSize: 15, color: 'var(--color-muted)', marginTop: 10, marginBottom: 0 }}>
          ※ プリセット切替で容量・出力・CAPEX (3 シナリオ)・補助金率がスケール連動で再 calibrate されます。
          他のフィールドは個別に編集可能。
        </p>
      </div>

      {/* シナリオ切替 (どのシナリオの値を編集するか) */}
      <div
        style={{
          marginBottom: 16,
          padding: 12,
          background: 'var(--color-bg)',
          border: '1px solid var(--color-border)',
          borderRadius: 6,
        }}
      >
        <label style={{ fontSize: 15, fontWeight: 600, marginRight: 12 }}>
          編集するシナリオ:
        </label>
        {SCENARIO_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setActiveEditing(k)}
            aria-pressed={activeEditing === k}
            style={{
              marginRight: 8,
              padding: '6px 14px',
              fontSize: 15,
              fontWeight: 600,
              background: activeEditing === k ? SCENARIO_COLORS[k] : '#fff',
              color: activeEditing === k ? '#fff' : 'var(--color-text)',
              border: '1px solid var(--color-border)',
              borderRadius: 4,
              cursor: 'pointer',
            }}
          >
            {SCENARIO_LABELS[k]}
          </button>
        ))}
        <button
          type="button"
          onClick={resetDefaults}
          style={{
            marginLeft: 16,
            padding: '6px 14px',
            fontSize: 15,
            background: 'transparent',
            border: '1px solid var(--color-border)',
            borderRadius: 4,
            cursor: 'pointer',
          }}
        >
          デフォルトに戻す
        </button>
        <p
          style={{
            fontSize: 15,
            color: 'var(--color-muted)',
            marginTop: 8,
            marginBottom: 0,
          }}
        >
          {SCENARIO_DESCRIPTIONS[activeEditing]}
        </p>
      </div>

      {/* ステップタブ */}
      <div
        role="tablist"
        aria-label="入力ステップ"
        style={{
          display: 'flex',
          gap: 4,
          marginBottom: 16,
          borderBottom: '2px solid var(--color-border)',
        }}
      >
        {[1, 2, 3].map((s) => (
          <button
            key={s}
            role="tab"
            type="button"
            aria-selected={step === s}
            onClick={() => setStep(s as 1 | 2 | 3)}
            style={{
              padding: '10px 18px',
              fontSize: 15,
              fontWeight: 600,
              background: step === s ? 'var(--color-accent, #0066cc)' : '#fff',
              color: step === s ? '#fff' : 'var(--color-text)',
              border: '1px solid var(--color-border)',
              borderBottom: 'none',
              borderRadius: '4px 4px 0 0',
              cursor: 'pointer',
            }}
          >
            Step {s}/3
            {s === 1 && ' 設備'}
            {s === 2 && ' 投資'}
            {s === 3 && ' 市場前提'}
          </button>
        ))}
      </div>

      {/* フォーム */}
      <form
        role="form"
        aria-label="蓄電池IRRシミュレーター 入力フォーム"
        onSubmit={(e) => e.preventDefault()}
        style={{
          padding: 16,
          background: 'var(--color-bg-card, #fff)',
          border: '1px solid var(--color-border)',
          borderRadius: 6,
          marginBottom: 24,
        }}
      >
        {step === 1 && (
          <div>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginTop: 0, marginBottom: 12 }}>
              Step 1/3: 設備情報 (3 シナリオ共通)
            </h3>
            <p style={{ fontSize: 15, color: 'var(--color-muted)', marginBottom: 14 }}>
              ※ 設備情報の変更は 3 シナリオ全てに同時適用されます (物理的設備の前提)。
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <NumberField
                id="capacity_mwh"
                label="定格容量"
                unit="MWh"
                value={cur.capacity_mwh}
                onChange={(v) => updateAllField('capacity_mwh', v)}
                step={1}
                min={1}
                max={1000}
                hint="例: 50 MWh"
              />
              <NumberField
                id="output_mw"
                label="定格出力"
                unit="MW"
                value={cur.output_mw}
                onChange={(v) => updateAllField('output_mw', v)}
                step={0.1}
                min={0.1}
                hint="例: 12.5 MW（4 時間放電）。0.1 刻み"
              />
              <NumberField
                id="efficiency"
                label="充放電効率"
                unit="%"
                value={cur.efficiency}
                onChange={(v) => updateAllField('efficiency', v)}
                step={1}
                min={50}
                max={100}
                hint={`既定 ${Math.round(ROUND_TRIP_EFFICIENCY.value * 100)}%＝${ROUND_TRIP_EFFICIENCY.source.label}の前提（往復効率）`}
              />
              <NumberField
                id="lifespan_years"
                label="設備耐用年数"
                unit="年"
                value={cur.lifespan_years}
                onChange={(v) => updateAllField('lifespan_years', v)}
                step={1}
                min={5}
                max={40}
                hint={`既定 ${PROJECT_LIFETIME_YEARS.value} 年＝${PROJECT_LIFETIME_YEARS.source.label}の蓄電池寿命`}
              />
              <NumberField
                id="cycles_per_year"
                label="年間サイクル数"
                unit="回"
                value={cur.cycles_per_year}
                onChange={(v) => updateAllField('cycles_per_year', v)}
                step={10}
                min={1}
                max={730}
                hint="365 = 1日1サイクル"
              />
              <NumberField
                id="dod"
                label="放電深度 (DoD)"
                unit="%"
                value={cur.dod}
                onChange={(v) => updateAllField('dod', v)}
                step={1}
                min={50}
                max={100}
                hint={`既定 ${Math.round(DEPTH_OF_DISCHARGE.value * 100)}%＝${DEPTH_OF_DISCHARGE.source.label}`}
              />
            </div>
          </div>
        )}
        {step === 2 && (
          <div>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginTop: 0, marginBottom: 12 }}>
              Step 2/3: 投資情報 (シナリオ別)
            </h3>
            <p style={{ fontSize: 15, color: 'var(--color-muted)', marginBottom: 14 }}>
              ※ 現在 <strong>{SCENARIO_LABELS[activeEditing]}</strong> シナリオを編集中
            </p>
            {/* NREL ATB 蓄電池CAPEX 3シナリオ トグル（B-2: phase-B 実装、L-EIC-013/015/055 準拠） */}
            {capexNrel && (
              <div style={{ marginBottom: 16, padding: 14, background: '#f0f7ff', border: '1px solid #b3d4f5', borderRadius: 6 }}>
                <p style={{ fontSize: 15, fontWeight: 700, marginTop: 0, marginBottom: 8, color: '#1e3a5f' }}>
                  📊 NREL ATB {capexNrel.atbYear} 年版 蓄電池CAPEX（米国前提・参考値）— 選択でフィールドに反映
                </p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                  {(['low', 'mid', 'high'] as const).map((tier) => {
                    const TIER_LABELS: Record<string, string> = { low: '楽観 (low)', mid: '実データ (mid)', high: '保守 (high)' };
                    const TIER_VALUES: Record<string, number>  = { low: capexNrel.low, mid: capexNrel.mid, high: capexNrel.high };
                    const isActive = capexTier === tier;
                    return (
                      <button
                        key={tier}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => {
                          setCapexTier(tier);
                          // capex_oku(億円) = ¥/kWh × capacity_mwh(MWh) × 1000(kWh/MWh) ÷ 1e8(¥→億¥)
                          //               = ¥/kWh × capacity_mwh / 100,000
                          const newCapexOku = Math.round(TIER_VALUES[tier] * cur.capacity_mwh / 100000 * 10) / 10;
                          updateField('capex_oku', newCapexOku);
                        }}
                        style={{
                          padding: '7px 14px',
                          fontSize: 15,
                          fontWeight: 600,
                          background: isActive ? '#0066cc' : '#fff',
                          color: isActive ? '#fff' : '#374151',
                          border: `1px solid ${isActive ? '#0066cc' : '#cbd5e1'}`,
                          borderRadius: 4,
                          cursor: 'pointer',
                          transition: 'all 0.12s',
                        }}
                      >
                        {TIER_LABELS[tier]}
                        <span style={{ marginLeft: 4, fontWeight: 400 }}>
                          ¥{TIER_VALUES[tier].toLocaleString()}/kWh
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p style={{ fontSize: 15, color: '#6b7280', margin: '0 0 6px', lineHeight: 1.6 }}>
                  ※ 選択で <strong>{SCENARIO_LABELS[activeEditing]}</strong> シナリオの CAPEX を自動計算（¥/kWh × {cur.capacity_mwh} MWh = 上の値 × {cur.capacity_mwh} ÷ 100,000 億円）。手入力で上書き可能。
                </p>
                <p style={{ fontSize: 15, color: '#6b7280', margin: 0, lineHeight: 1.6 }}>
                  既定値は{' '}
                  <a href="https://atb.nlr.gov/" target="_blank" rel="noopener noreferrer" style={{ color: '#0066cc' }}>NREL Annual Technology Baseline (ATB) {capexNrel.atbYear} 年版</a>
                  の系統用蓄電池CAPEX（米国前提・${capexNrel.capexUsdPerKwh.toFixed(0)}/kWh）を
                  USD/JPY {capexNrel.fxJpyPerUsd}（{capexNrel.fxMonthLabel}の月中平均・日本銀行）で円換算（mid＝実データ）。
                  low/high は感度レンジ（mid±20%）で、幅は NREL ATB のシナリオ不確実性に基づく当サイトの仮定であり、
                  NREL の予測値そのものではありません。実際の調達価格は案件規模・電池種別・時期で異なります。
                  データ提供:{' '}
                  <a href="https://data.eic-jp.org/" target="_blank" rel="noopener noreferrer" style={{ color: '#0066cc' }}>EIC Data</a>（CC BY 4.0）。
                </p>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <NumberField
                id="capex_oku"
                label="初期投資 (CAPEX)"
                unit="億円"
                value={cur.capex_oku}
                onChange={(v) => { setCapexTier(null); updateField('capex_oku', v); }}
                step={1}
                min={1}
                max={500}
                // Ck-1 A9: ¥83,000 は USD/JPY に依存する値なので焼き込まない（為替・版はカタログから）
                hint={
                  capexNrel
                    ? `例: 標準 26 億円（当サイトの想定値） / NREL ATB ${capexNrel.atbYear} 年版 mid(¥${capexNrel.mid.toLocaleString('ja-JP')}/kWh・USD/JPY ${capexNrel.fxJpyPerUsd}・${capexNrel.fxMonthLabel})で50MWh → ${(Math.round(capexNrel.mid * 50000 / 1e7) / 10).toLocaleString('ja-JP')}億円`
                    : '例: 標準 26 億円（当サイトの想定値）'
                }
              />
              <NumberField
                id="opex_yen_per_mw_year"
                label="年間運用費 (OPEX)"
                unit="円/MW/年"
                value={cur.opex_yen_per_mw_year}
                onChange={(v) => updateField('opex_yen_per_mw_year', v)}
                step={100_000}
                min={0}
                max={50_000_000}
                hint="例: 5,000,000"
              />
              <NumberField
                id="subsidy_rate"
                label="補助金率"
                unit="%"
                value={cur.subsidy_rate}
                onChange={(v) => updateField('subsidy_rate', v)}
                step={1}
                min={0}
                max={100}
                hint="SII 公募要領: LiB 1,000〜30,000kW は 1/3 以内（上限）。40%・0%・高圧プリセットの値は当サイトの想定"
              />
            </div>
          </div>
        )}
        {step === 3 && (
          <div>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginTop: 0, marginBottom: 12 }}>
              Step 3/3: 市場前提 (シナリオ別)
            </h3>
            <p style={{ fontSize: 15, color: 'var(--color-muted)', marginBottom: 14 }}>
              ※ 現在 <strong>{SCENARIO_LABELS[activeEditing]}</strong> シナリオを編集中
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <NumberField
                id="spot_high"
                label="スポット高値"
                unit="円/kWh"
                value={cur.spot_high}
                onChange={(v) => updateField('spot_high', v)}
                step={0.1}
                min={0}
                max={100}
                hint={SPOT_HINT}
              />
              <NumberField
                id="spot_low"
                label="スポット低値"
                unit="円/kWh"
                value={cur.spot_low}
                onChange={(v) => updateField('spot_low', v)}
                step={0.1}
                min={0}
                max={100}
                hint="充電時の想定単価（当サイトの想定）。高値との差が裁定の価差"
              />
              <NumberField
                id="capacity_market_yen_per_kw_year"
                label="容量市場対価"
                unit="円/kW/年"
                value={cur.capacity_market_yen_per_kw_year}
                onChange={(v) => updateField('capacity_market_yen_per_kw_year', v)}
                step="any"
                min={0}
                max={50_000}
                hint={
                  CMN.count > 0
                    ? `全国値 中央値 ${yenLabel(CMN.median)}／最大 ${yenLabel(CMN.max?.value)}（対象実需給年度 ${CMN.max?.deliveryFy ?? '—'}）／最小 ${yenLabel(CMN.min?.value)}（対象実需給年度 ${CMN.min?.deliveryFy ?? '—'}）`
                    : 'カタログを取得できなかったため既定値は 0。値を入力してください'
                }
              />
              <NumberField
                id="ancillary_yen_per_kw_month"
                label="需給調整対価"
                unit="円/kW/月"
                value={cur.ancillary_yen_per_kw_month}
                onChange={(v) => updateField('ancillary_yen_per_kw_month', v)}
                step={100}
                min={0}
                max={10_000}
                hint="既定値なし（下の注記を参照）。入力する場合は他の収益と同じ容量を重複計上しない"
              />
            </div>
            {/* ★Nv-0c ■1・■2: 入力欄の近くに要点だけ置く。出所・年度・理由の全文はページ上部の「既定値と出所」（初期 DOM・#107）。
                同じ説明文を 2 箇所に書くと食い違いの元になるため、ここは案内に留める（#119/#121）。 */}
            <p style={{ fontSize: 15, color: '#6b7280', lineHeight: 1.7, margin: '4px 0 0' }}>
              {CMN.count > 0
                ? `容量市場対価の既定値は、全国値（対象実需給年度 ${CMN.firstFy}〜${CMN.lastFy}）の中央値・最大・最小です。`
                : '容量市場のカタログを取得できなかったため、既定値は 0 です。'}
              需給調整対価には既定値を置いていません。入力する場合は、裁定取引・容量市場と<strong>同じ容量を重複して計上しない</strong>よう注意してください
              （公表単価は EPRX の円/ΔkW・30分。実データは{' '}
              <Link href="/tools/balancing-revenue" style={{ color: '#0066cc' }}>需給調整市場 収益試算</Link>）。
              出所と理由の詳細はページ上部の「既定値と出所」をご覧ください。
            </p>
          </div>
        )}

        <div
          style={{
            display: 'flex',
            gap: 8,
            marginTop: 16,
            paddingTop: 12,
            borderTop: '1px solid var(--color-border)',
          }}
        >
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
              style={{
                padding: '8px 16px',
                fontSize: 15,
                background: '#fff',
                border: '1px solid var(--color-border)',
                borderRadius: 4,
                cursor: 'pointer',
              }}
            >
              ← 前のステップ
            </button>
          )}
          {step < 3 && (
            <button
              type="button"
              onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)}
              style={{
                padding: '8px 16px',
                fontSize: 15,
                background: 'var(--color-accent, #0066cc)',
                color: '#fff',
                border: 'none',
                borderRadius: 4,
                cursor: 'pointer',
                marginLeft: 'auto',
              }}
            >
              次のステップ →
            </button>
          )}
          <span
            style={{
              marginLeft: 'auto',
              fontSize: 15,
              color: 'var(--color-muted)',
              alignSelf: 'center',
            }}
            aria-live="polite"
          >
            入力変更で結果が即座に再計算されます
          </span>
        </div>
      </form>

      {/* 結果サマリ (3 シナリオ並列) */}
      <h2
        style={{
          fontSize: 18,
          fontWeight: 700,
          marginTop: 0,
          marginBottom: 12,
        }}
      >
        計算結果 (3 シナリオ並列)
      </h2>
      {/* ★Nv-0c ■4: 結果の近くにも「過大になりうる方向」を置く（上部の注意書きは入力欄を挟んで離れているため） */}
      <p style={{ fontSize: 15, color: '#92400e', margin: '0 0 12px', lineHeight: 1.6 }}>
        ⚠️ 同じ出力を複数の収益源に同時に計上する簡易モデルの概算です。実際の収益はこれより小さくなる可能性があります。
      </p>
      <div
        role="region"
        aria-label="計算結果サマリ"
        aria-live="polite"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 12,
          marginBottom: 24,
        }}
      >
        {SCENARIO_KEYS.map((k) => {
          const r = results[k];
          return (
            <div
              key={k}
              style={{
                padding: 16,
                background: 'var(--color-bg-card, #fff)',
                border: `2px solid ${SCENARIO_COLORS[k]}`,
                borderRadius: 6,
              }}
            >
              <div
                style={{
                  fontSize: 15,
                  fontWeight: 700,
                  color: SCENARIO_COLORS[k],
                  marginBottom: 8,
                }}
              >
                {SCENARIO_LABELS[k]}
              </div>
              <div style={{ fontSize: 15, color: 'var(--color-muted)', marginBottom: 4 }}>
                IRR
              </div>
              <div style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>
                {r.irr !== null ? `${r.irr.toFixed(1)}%` : '計算不可'}
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 8,
                  fontSize: 15,
                }}
              >
                <div>
                  <div style={{ color: 'var(--color-muted)' }}>NPV @5%</div>
                  <div style={{ fontWeight: 600 }}>
                    {r.npv >= 0 ? '+' : ''}
                    {r.npv.toFixed(1)} 億
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--color-muted)' }}>Payback</div>
                  <div style={{ fontWeight: 600 }}>
                    {r.payback_years !== null
                      ? `${r.payback_years.toFixed(1)}年`
                      : '未達'}
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--color-muted)' }}>初期投資</div>
                  <div style={{ fontWeight: 600 }}>
                    {r.initial_investment_oku.toFixed(1)} 億
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--color-muted)' }}>1年目CF</div>
                  <div style={{ fontWeight: 600 }}>
                    {(r.cashflow[1]?.yearly ?? 0).toFixed(2)} 億
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* IRR の逆算便（2026-12-17）: 目標の利回りから逆算（払える価格の上限）。チーム議論 12/14 の企画案 ⑦。
          上の 3 シナリオの入力のまま・データは足さない。「適正」「相場」「査定」とは呼ばない。初期 DOM に載る（#107）。 */}
      <section
        id="reverse"
        className="anchor-below-header"
        aria-labelledby="reverse-title"
        data-irr-reverse=""
        style={{
          padding: 16,
          background: 'var(--color-bg-card, #fff)',
          border: '1px solid var(--color-border)',
          borderRadius: 6,
          marginBottom: 24,
        }}
      >
        <h3 id="reverse-title" style={{ fontSize: 16, fontWeight: 700, marginTop: 0, marginBottom: 8 }}>
          {'目標の利回りから逆算（払える価格の上限）'}
        </h3>
        <p style={{ fontSize: 15, lineHeight: 1.7, margin: '0 0 12px' }}>
          {'目標の利回り（IRR）を入れると、上の 3 シナリオの前提のままで、その利回りに届く価格の上限を出します。価格は初期の支払いで、新しく建てるなら補助金を差し引いた後の初期投資、稼働中の蓄電所なら取得価格にあたります。'}
        </p>
        <div style={{ maxWidth: 360 }}>
          <NumberField
            label="目標の利回り（IRR）"
            value={targetIrr}
            onChange={setTargetIrr}
            step={0.5}
            min={0}
            max={50}
            unit="%"
            hint={`既定の ${targetIrrLabel(TARGET_IRR_DEFAULT_PCT)} は、上の NPV と同じ割引率で、当サイトの想定値です（目安や推奨ではありません）。`}
            id="target_irr"
          />
        </div>
        <div
          role="region"
          aria-label="逆算の結果"
          aria-live="polite"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 12,
            margin: '4px 0 12px',
          }}
        >
          {SCENARIO_KEYS.map((k) => {
            const rv = reverse[k];
            return (
              <div key={k} data-irr-reverse-card={k} style={{ padding: 14, border: `2px solid ${SCENARIO_COLORS[k]}`, borderRadius: 6 }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: SCENARIO_COLORS[k], marginBottom: 6 }}>{SCENARIO_LABELS[k]}</div>
                <div style={{ fontSize: 15, color: 'var(--color-muted)' }}>{`目標 ${targetIrrLabel(targetIrr)} に届く価格の上限`}</div>
                {rv.maxOku !== null && rv.diffOku !== null ? (
                  <>
                    <div style={{ fontSize: 26, fontWeight: 700, margin: '2px 0 6px' }}>{`${rv.maxOku.toFixed(1)} 億円`}</div>
                    {rv.perKw && rv.perKwh && (
                      <div style={{ fontSize: 15, lineHeight: 1.6 }}>{`1kW あたり ${rv.perKw}・1kWh あたり ${rv.perKwh}`}</div>
                    )}
                    <div style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--color-muted)' }}>
                      {`入力の初期投資（補助金を差し引いた後）${rv.initialOku.toFixed(1)} 億円との差: ${signedOku(rv.diffOku)} 億円`}
                    </div>
                  </>
                ) : (
                  <div style={{ fontSize: 15, lineHeight: 1.6, marginTop: 4 }}>
                    {`この前提では、どの価格でも目標に届きません（1〜${inputs[k].lifespan_years} 年目のキャッシュフローを目標の利回りで割り引いた合計が 0 以下）。`}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <ul style={{ fontSize: 15, lineHeight: 1.8, paddingLeft: 20, margin: '0 0 8px' }}>
          <li>{'上限は、1 年目から耐用年数までの年次キャッシュフロー（収益 − OPEX・税引前）を、目標の利回りで割り引いて足した値です。価格がこの値ちょうどなら IRR は目標と同じになり、これより高いと目標を下回ります。'}</li>
          <li>{'収益を単純に足す簡易モデルなので、上限も実際より大きく出る方向です。'}</li>
          <li>{'稼働中の蓄電所の取得を考えるときは、Step 1 の耐用年数に残りの年数を入れてください（劣化は 1 年目から数え直す簡易な扱いです）。'}</li>
          <li>{'この値は入力した前提での計算で、蓄電所の価格の評価や査定ではありません。'}</li>
        </ul>
        <p style={{ fontSize: 15, lineHeight: 1.7, margin: 0 }}>
          {'公表された取得の 1kW・1kWh あたりの例は、'}
          <Link href="/tracker/deals" style={{ color: 'var(--color-accent, #0066cc)' }}>{'売買・出資の公表事例'}</Link>
          {'にあります。稼働中の蓄電所の取得のご相談は、ページの下の'}
          <a href="#next-step" style={{ color: 'var(--color-accent, #0066cc)' }}>{'「運営元からのご案内」'}</a>
          {'から承ります。'}
        </p>
      </section>

      {/* 年次CF チャート */}
      <h3 style={{ fontSize: 16, fontWeight: 700, marginTop: 24, marginBottom: 8 }}>
        年次累積キャッシュフロー
      </h3>
      <p style={{ fontSize: 15, color: 'var(--color-muted)', marginTop: 0, marginBottom: 12 }}>
        {/* ★Nv-0c: 過大になりうる試算から「事業性 OK」と肯定しない */}
        各シナリオの累積CFが 0 を超える年が payback（回収完了）の目安です。本モデルは同じ出力を複数の収益源に同時計上するため、回収は実際より早く出る可能性があります。
      </p>
      <div
        style={{
          padding: 16,
          background: 'var(--color-bg-card, #fff)',
          border: '1px solid var(--color-border)',
          borderRadius: 6,
          marginBottom: 24,
        }}
      >
        <CashflowChart data={results} />
      </div>

      {/* 感応度分析 */}
      <h3 style={{ fontSize: 16, fontWeight: 700, marginTop: 0, marginBottom: 8 }}>
        感応度分析 (標準シナリオ ±10%)
      </h3>
      <div
        style={{
          padding: 16,
          background: 'var(--color-bg-card, #fff)',
          border: '1px solid var(--color-border)',
          borderRadius: 6,
          marginBottom: 24,
          fontSize: 15,
        }}
      >
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: 15,
          }}
          aria-label="感応度分析テーブル"
        >
          <thead>
            <tr style={{ borderBottom: '2px solid var(--color-border)' }}>
              <th style={{ textAlign: 'left', padding: '8px 6px' }}>パラメータ</th>
              <th style={{ textAlign: 'right', padding: '8px 6px' }}>-10%</th>
              <th style={{ textAlign: 'right', padding: '8px 6px', background: '#f8f8f8' }}>
                基準
              </th>
              <th style={{ textAlign: 'right', padding: '8px 6px' }}>+10%</th>
            </tr>
          </thead>
          <tbody>
            <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
              <td style={{ padding: '8px 6px' }}>スポット価格スプレッド</td>
              <td style={{ textAlign: 'right', padding: '8px 6px' }}>
                {sensitivity.spot_price_minus_10pct_irr?.toFixed(2) ?? '-'} %
              </td>
              <td style={{ textAlign: 'right', padding: '8px 6px', background: '#f8f8f8', fontWeight: 600 }}>
                {sensitivity.baseline_irr?.toFixed(2) ?? '-'} %
              </td>
              <td style={{ textAlign: 'right', padding: '8px 6px' }}>
                {sensitivity.spot_price_plus_10pct_irr?.toFixed(2) ?? '-'} %
              </td>
            </tr>
            <tr>
              <td style={{ padding: '8px 6px' }}>容量市場対価</td>
              <td style={{ textAlign: 'right', padding: '8px 6px' }}>
                {sensitivity.capacity_market_minus_10pct_irr?.toFixed(2) ?? '-'} %
              </td>
              <td style={{ textAlign: 'right', padding: '8px 6px', background: '#f8f8f8', fontWeight: 600 }}>
                {sensitivity.baseline_irr?.toFixed(2) ?? '-'} %
              </td>
              <td style={{ textAlign: 'right', padding: '8px 6px' }}>
                {sensitivity.capacity_market_plus_10pct_irr?.toFixed(2) ?? '-'} %
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* T4 レンダー視点便: 貸し手の見方（既存の結果の下・別の節。既存の結果は変えない） */}
      <LenderView
        inputs={inputs}
        lender={lender}
        onLenderChange={setLender}
        capSegments={capSegments}
        capSourceText={capSourceText}
        productLabels={productLabels}
      />

      {/* エクスポート + 共有 */}
      <div
        style={{
          display: 'flex',
          gap: 8,
          flexWrap: 'wrap',
          marginBottom: 24,
        }}
      >
        <button
          type="button"
          onClick={handleCsvExport}
          style={{
            padding: '10px 18px',
            fontSize: 15,
            fontWeight: 600,
            background: 'var(--color-accent, #0066cc)',
            color: '#fff',
            border: 'none',
            borderRadius: 4,
            cursor: 'pointer',
          }}
        >
          📥 CSV エクスポート (Excel 対応 UTF-8 BOM)
        </button>
        <button
          type="button"
          onClick={handleShareUrl}
          style={{
            padding: '10px 18px',
            fontSize: 15,
            fontWeight: 600,
            background: '#fff',
            color: 'var(--color-text)',
            border: '1px solid var(--color-border)',
            borderRadius: 4,
            cursor: 'pointer',
          }}
        >
          🔗 入力条件付き URL をコピー
        </button>
      </div>

      {/* 関連用語 + 解説リンク */}
      <section
        style={{
          padding: 16,
          background: 'var(--color-bg)',
          border: '1px solid var(--color-border)',
          borderRadius: 6,
          marginBottom: 24,
        }}
      >
        <h3 style={{ fontSize: 15, fontWeight: 700, marginTop: 0, marginBottom: 8 }}>
          関連用語・解説
        </h3>
        <ul style={{ fontSize: 15, lineHeight: 1.8, paddingLeft: 20, margin: 0 }}>
          <li>
            <Link href="/glossary/internal-rate-of-return" style={{ color: 'var(--color-accent, #0066cc)' }}>
              IRR (内部収益率)
            </Link>
            : 投資の収益性を測る指標
          </li>
          <li>
            <Link href="/glossary/npv" style={{ color: 'var(--color-accent, #0066cc)' }}>
              NPV (正味現在価値)
            </Link>
            : 将来 CF を現在価値に割引した総和
          </li>
          <li>
            <Link href="/glossary/capacity-market" style={{ color: 'var(--color-accent, #0066cc)' }}>
              容量市場
            </Link>
            : kW 価値の取引市場 (年契約、容量提供で対価)
          </li>
          <li>
            <Link href="/glossary/japan-electric-power-exchange" style={{ color: 'var(--color-accent, #0066cc)' }}>
              JEPX (卸電力市場)
            </Link>
            : スポット価格アービトラージの市場
          </li>
          <li>
            <Link href="/explainer/grid-scale-bess" style={{ color: 'var(--color-accent, #0066cc)' }}>
              系統用蓄電池 解説記事
            </Link>
            : 事業構造・市場参入の体系解説
          </li>
          <li>
            <Link href="/explainer/lcoe-and-bess-economics" style={{ color: 'var(--color-accent, #0066cc)' }}>
              解説: LCOEと蓄電池の経済性
            </Link>
            : CAPEX・LCOS・複数市場収益から読む蓄電池の事業性（NREL ATB データ活用）
          </li>
        </ul>
      </section>
    </div>
  );
}

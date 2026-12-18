/**
 * src/lib/irr-reverse.ts — IRRシミュレーターの「目標の利回りから逆算（払える価格の上限）」の行（IRR の逆算便・2026-12-17）
 *
 * - 計算は src/lib/irr-calculator.ts の maxPriceForTargetIrrOku の 1 か所。ここは画面と CSV と検査（scripts/test-irr-calculator.ts）が
 *   同じ値を使うための並べ方と、1kW・1kWh あたりの丸め（上 2 けた・公表事例の 1kW・1kWh あたりと同じ丸め）だけ。
 * - 「適正」「相場」「査定」とは呼ばない（画面の文は IRRSimulator.tsx）。
 */
import { maxPriceForTargetIrrOku, type IRRInput } from './irr-calculator';

export type IrrReverseRow = {
  /** 目標に届く初期の支払いの上限（億円）。届かないときは null */
  maxOku: number | null;
  /** 入力の初期投資（補助金を差し引いた後・億円） */
  initialOku: number;
  /** 上限 − 入力の初期投資（億円）。上限が無いときは null */
  diffOku: number | null;
  /** 上限の 1kW あたり（「21万円」）。出力が 0 以下か上限が無いときは null */
  perKw: string | null;
  /** 上限の 1kWh あたり（「5.3万円」）。容量が 0 以下か上限が無いときは null */
  perKwh: string | null;
  perKwManYen: number | null;
  perKwhManYen: number | null;
};

/** 円を「◯万円」に（上 2 けた） */
export function manYen2(yen: number): string {
  return `${Number((yen / 10_000).toPrecision(2)).toString()}万円`;
}

/** 目標の利回りの表示（5 → 「5%」・7.25 → 「7.25%」） */
export function targetIrrLabel(pct: number): string {
  return `${Number(pct.toFixed(2)).toString()}%`;
}

/** 符号つきの億円（「+8.9」「−3.1」） */
export function signedOku(v: number): string {
  const s = Math.abs(v).toFixed(1);
  if (s === '0.0') return '0.0';
  return v > 0 ? `+${s}` : `−${s}`;
}

export function irrReverseRow(input: IRRInput, targetIrrPct: number): IrrReverseRow {
  const maxOku = maxPriceForTargetIrrOku(input, targetIrrPct);
  const initialOku = input.capex_oku * (1 - input.subsidy_rate / 100);
  const kw = input.output_mw * 1000;
  const kwh = input.capacity_mwh * 1000;
  const perKwYen = maxOku !== null && kw > 0 ? (maxOku * 1e8) / kw : null;
  const perKwhYen = maxOku !== null && kwh > 0 ? (maxOku * 1e8) / kwh : null;
  return {
    maxOku,
    initialOku,
    diffOku: maxOku !== null ? maxOku - initialOku : null,
    perKw: perKwYen !== null ? manYen2(perKwYen) : null,
    perKwh: perKwhYen !== null ? manYen2(perKwhYen) : null,
    perKwManYen: perKwYen !== null ? perKwYen / 10_000 : null,
    perKwhManYen: perKwhYen !== null ? perKwhYen / 10_000 : null,
  };
}

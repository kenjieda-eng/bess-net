/**
 * src/lib/deal-unit-price.ts — 公表事例（/tracker/deals）の 1kW・1kWh あたりの換算（公表事例の金額の列の便・2026-12-17）
 *
 * - 元の値は src/data/deal-unit-prices.ts（一次の逐語の文字と、それを数に直した値）。画面と scripts/verify-deals.ts が同じ関数を使う。
 * - 丸めは上 2 けた（342,000 円 → 34万円・87,500 円 → 8.8万円）。一次の金額か規模に「約」があれば「約」を付ける。
 * - 文は当サイトの補足なので〔〕で包む。評価の語は使わない（相場とは呼ばない）。
 */
import { DEAL_UNIT_PRICE_INPUTS, type DealUnitPriceInput } from '@/data/deal-unit-prices';

/** 円を「◯万円」に。上 2 けたに丸める */
export function manYenLabel(yen: number): string {
  return `${Number((yen / 10_000).toPrecision(2)).toString()}万円`;
}

/** 金額か規模の一次の文字に「約」があるか */
export function isApproxInput(i: DealUnitPriceInput): boolean {
  return [i.priceText, i.outputText, i.capacityText ?? ''].some((t) => t.includes('約'));
}

export type DealUnitPrice = { input: DealUnitPriceInput; perKw: string; perKwh: string | null };

export function computeDealUnitPrice(i: DealUnitPriceInput): DealUnitPrice {
  const pre = isApproxInput(i) ? '約' : '';
  return {
    input: i,
    perKw: `${pre}${manYenLabel(i.priceYen / i.outputKw)}`,
    perKwh: i.capacityKwh ? `${pre}${manYenLabel(i.priceYen / i.capacityKwh)}` : null,
  };
}

const BY_ID = new Map(DEAL_UNIT_PRICE_INPUTS.map((i) => [i.id, i]));

/** 行の換算（換算しない行は null） */
export function dealUnitPrice(id: string): DealUnitPrice | null {
  const i = BY_ID.get(id);
  return i ? computeDealUnitPrice(i) : null;
}

/** 行の欄に出す 1 文（〔〕は当サイトの補足） */
export function dealUnitPriceText(u: DealUnitPrice): string {
  const i = u.input;
  const kw = `1kW あたり ${u.perKw}`;
  if (u.perKwh && i.capacityText) {
    return `〔${kw}・1kWh あたり ${u.perKwh}（当サイトの計算: ${i.priceText}÷${i.outputText}・${i.capacityText}）〕`;
  }
  return `〔${kw}（当サイトの計算: ${i.priceText}÷${i.outputText}）。1kWh あたりは出していません（${i.noKwhReason ?? '一次に容量の記載が無いため'}）〕`;
}

/** 一次の金額の文字を円に（「約7億円」「約6.84億円」「5億3,500万円」「511百万円」「290,000,000円」）。読めなければ null（検査用） */
export function parseYenText(t: string): number | null {
  const s = t.normalize('NFKC').replace(/^約/, '').replace(/,/g, '').trim();
  let m = s.match(/^(\d+(?:\.\d+)?)億(?:(\d+(?:\.\d+)?)万)?円$/);
  if (m) return Math.round(Number(m[1]) * 1e8 + (m[2] ? Number(m[2]) * 1e4 : 0));
  m = s.match(/^(\d+(?:\.\d+)?)百万円$/);
  if (m) return Math.round(Number(m[1]) * 1e6);
  m = s.match(/^(\d+(?:\.\d+)?)万円$/);
  if (m) return Math.round(Number(m[1]) * 1e4);
  m = s.match(/^(\d+)円$/);
  if (m) return Number(m[1]);
  return null;
}

/** 「約2MW」「約２ＭＷ」「1,988kW」→ kW。読めなければ null（検査用） */
export function parsePowerKw(t: string): number | null {
  const m = t.normalize('NFKC').replace(/^約/, '').replace(/,/g, '').trim().match(/^(\d+(?:\.\d+)?)\s*(MW|kW)$/i);
  if (!m) return null;
  return Math.round(Number(m[1]) * (m[2].toLowerCase() === 'mw' ? 1000 : 1));
}

/** 「約8MWh」「8,146kWh」→ kWh。読めなければ null（検査用） */
export function parseEnergyKwh(t: string): number | null {
  const m = t.normalize('NFKC').replace(/^約/, '').replace(/,/g, '').trim().match(/^(\d+(?:\.\d+)?)\s*(MWh|kWh)$/i);
  if (!m) return null;
  return Math.round(Number(m[1]) * (m[2].toLowerCase() === 'mwh' ? 1000 : 1));
}

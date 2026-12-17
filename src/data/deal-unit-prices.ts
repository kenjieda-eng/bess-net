/**
 * src/data/deal-unit-prices.ts — 公表事例（/tracker/deals）の 1kW・1kWh あたりの換算の元の値（公表事例の金額の列の便・2026-12-17）
 *
 * - 換算するのは、1 か所の蓄電所の取得で、金額と蓄電池の出力が両方一次に書いてある行だけ（容量は単位が kWh・MWh のときだけ）。
 *   下限だけの開示（「以上」）・規模が最大受電電力だけ・ファンドや出資の総額・用地や接続権だけの取得は換算しない。
 * - 文字の欄（priceText・outputText・capacityText）は一次の逐語のまま。deals.json の price.text・scale に含まれる。
 *   数の欄はそれを数に直した値。scripts/verify-deals.ts（15）が、含まれることと、数への直し方が同じことを確かめる。
 * - 換算と丸めは src/lib/deal-unit-price.ts の 1 か所（画面と検査が同じ関数を使う）。
 */
export interface DealUnitPriceInput {
  /** deals.json の id */
  id: string;
  /** 金額（一次の逐語・price.text に含まれる） */
  priceText: string;
  priceYen: number;
  /** 蓄電池の出力（一次の逐語・scale に含まれる） */
  outputText: string;
  outputKw: number;
  /** 蓄電池の容量（一次の逐語・scale に含まれる）。単位が一次で kWh・MWh でなければ null */
  capacityText: string | null;
  capacityKwh: number | null;
  /** 容量を換算しない理由（capacityKwh が null のとき・画面に出る） */
  noKwhReason?: string;
}

export const DEAL_UNIT_PRICE_INPUTS: readonly DealUnitPriceInput[] = [
  {
    id: 'D-20260730-01',
    priceText: '約7億円',
    priceYen: 700_000_000,
    outputText: '約2MW',
    outputKw: 2_000,
    capacityText: '約8MWh',
    capacityKwh: 8_000,
  },
  {
    id: 'D-20260525-01',
    priceText: '約6.84億円',
    priceYen: 684_000_000,
    outputText: '約２ＭＷ',
    outputKw: 2_000,
    capacityText: null,
    capacityKwh: null,
    noKwhReason: '一次の蓄電池容量の単位が「ＭＷ」のため',
  },
];

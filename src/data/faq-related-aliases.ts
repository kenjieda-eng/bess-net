/**
 * src/data/faq-related-aliases.ts — /faq の「関連用語」「関連解説」に書いてある slug の、いまの行き先（2026-12-24）
 *
 * microCMS の faq（relatedGlossary・relatedExplainer）には、ページが一度も無かった slug が 48 あった（用語 41・解説 7）。
 * リンクを押すと 404 になっていたので、表示の直前に、同じことを説明しているページへ付け替える（src/lib/faq-related.ts が読む）。
 * - microCMS は書き換えない（62 件の FAQ を書き直すときに、欄そのものを直して、ここを減らす）。
 * - 301 は作らない（外から来る人のいない URL なので）。301 の元になった slug は src/lib/glossary-301.ts の側で付け替える。
 * - 書いてある slug のページが後からできたら、そちらが先（別名は使わない）。
 * - 行き先は 2 つまで。確かめ: npx tsx scripts/test-faq-related.ts
 * - 「関連解説」の欄が空の FAQ には、下の FAQ_DEFAULT_EXPLAINERS の解説を出す。
 */
type Aliases = Readonly<Record<string, readonly string[]>>;

export const FAQ_GLOSSARY_ALIASES: Aliases = {
  'battery-cell': ['cell'],
  'battery-degradation': ['cell-degradation'],
  'battery-industry-associations': ['battery-industry-assoc', 'battery-association'],
  'battery-module': ['module'],
  'battery-pack': ['pack'],
  'battery-reuse': ['reuse'],
  'battery-second-life': ['second-life-battery'],
  bess: ['battery-energy-storage-system'],
  'bess-business-entry': ['site-selection', 'connection-study'],
  'bess-community-benefit': ['regional-microgrid', 'resilience'],
  'bess-fire-safety': ['thermal-runaway'],
  'bess-global-trends': ['itc-detail-2', 'aemo-australia'],
  'bess-insurance': ['business-interruption-insurance', 'insurance-broker'],
  'bess-revenue-model': ['revenue-stacking', 'arbitrage-detail'],
  'bess-subsidies': ['grid-scale-bess-subsidy'],
  bms: ['battery-management-system'],
  'carbon-neutrality-2050': ['carbon-neutral'],
  'energy-basic-plan-7': ['7th-strategic-energy-plan'],
  'environmental-assessment': ['environmental-assessment-law'],
  epc: ['engineering-procurement-construction'],
  fip: ['feed-in-premium'],
  fit: ['feed-in-tariff'],
  'grid-connection': ['grid-interconnection'],
  'grid-connection-process': ['connection-study'],
  'jepx-balancing-market': ['balancing-market'],
  ldes: ['ldes-detail'],
  'lfp-battery': ['lithium-iron-phosphate'],
  'meti-bess-subsidy': ['grid-scale-bess-subsidy'],
  'n1-control': ['n-1-densei'],
  'n1-control-bess': ['n-1-densei'],
  'nca-battery': ['nca'],
  'nmc-battery': ['nmc'],
  'non-firm-connection-bess': ['non-firm-connection'],
  'non-recourse-pf': ['non-recourse'],
  'o-and-m': ['operation-maintenance'],
  pcs: ['power-conditioning-system'],
  'project-irr': ['pirr-project'],
  'sii-bess-subsidy': ['sustainable-open-innovation-initiative'],
  'site-acquisition-bess': ['land-acquisition'],
  soh: ['state-of-health'],
  'tokutei-orosi-kyokyu': ['specified-wholesale-supply'],
};

export const FAQ_EXPLAINER_ALIASES: Aliases = {
  'bess-business-entry-decision-tree': ['bess-business-decision-tree'],
  'bess-fire-safety': ['bess-safety-and-fire'],
  'bess-global-trends-2026': ['global-bess-trends-2026'],
  'bess-pf-financing': ['bess-pf-merchant-vs-multiuse'],
  'multi-use-operation': ['multi-use-operation-strategy'],
  'output-control': ['renewable-curtailment-and-bess'],
  'site-acquisition-bess': ['bess-site-acquisition'],
};

/**
 * 「関連解説」の欄が空の FAQ（31 件）に出す解説（FAQ の slug → 解説の slug）。欄に書いてあれば、欄の方だけを出す。
 * 低圧投資ガイドの記事（vs-high-voltage など）は /lv/invest/ のページへ向く。
 */
export const FAQ_DEFAULT_EXPLAINERS: Aliases = {
  'faq-seido-06': ['fip-and-bess'],
  'faq-seido-08': ['non-firm-connection-bess'],
  'faq-seido-09': ['aggregator-business'],
  'faq-gijutsu-01': ['battery-types-and-specs'],
  'faq-gijutsu-04': ['solid-state-battery-grid-deployment'],
  'faq-gijutsu-09': ['cycle-vs-calendar-life'],
  'faq-gijutsu-10': ['battery-degradation-diagnostics'],
  'faq-jigyou-03': ['bess-epc-selection'],
  'faq-jigyou-09': ['aggregator-business'],
  'faq-jigyou-10': ['multi-use-operation-strategy', 'bess-revenue-simulation'],
  'faq-hojokin-02': ['subsidies-guide'],
  'faq-hojokin-03': ['subsidies-guide'],
  'faq-hojokin-04': ['storage-parity-aggregation'],
  'faq-hojokin-05': ['subsidies-guide'],
  'faq-hojokin-06': ['subsidies-guide'],
  'faq-hojokin-07': ['subsidies-guide'],
  'faq-hojokin-09': ['fip-and-bess'],
  'faq-hojokin-10': ['subsidies-guide'],
  'faq-sonota-02': ['local-ordinance-and-resident-consultation'],
  'faq-sonota-03': ['island-microgrid-bess'],
  'faq-sonota-06': ['bess-stakeholder-map'],
  'faq-sonota-07': ['bess-stakeholder-map'],
  'faq-sonota-08': ['bess-insurance-guide'],
  'faq-sonota-09': ['environmental-assessment-bess'],
  'faq-sonota-10': ['lcoe-and-power-mix'],
  'faq-lv-01': ['vs-high-voltage'],
  'faq-lv-02': ['is-it-profitable'],
  'faq-lv-03': ['five-numbers-to-check'],
  'faq-lv-04': ['fifteen-questions-guide'],
  'faq-lv-05': ['3min-guide'],
  'faq-lv-06': ['subsidies-guide'],
};

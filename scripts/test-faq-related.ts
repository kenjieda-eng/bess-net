#!/usr/bin/env tsx
/**
 * scripts/test-faq-related.ts — /faq の関連用語・関連解説の付け替え（src/lib/faq-related.ts）と、出典欄のリンク（src/lib/source-links.ts）の試験（2026-12-24）
 * 実行: npx tsx scripts/test-faq-related.ts（失敗があれば exit 1）。microCMS には触れない。
 * 本番の確かめは、/faq の「▶ 関連用語」「▶ 関連解説」のリンクが全部 200 であること（行き先の無い slug は、ビルドのログに「[faq] WARN」で出る）。
 */
import { FAQ_DEFAULT_EXPLAINERS, FAQ_EXPLAINER_ALIASES, FAQ_GLOSSARY_ALIASES } from '../src/data/faq-related-aliases';
import { isExcludedExplainer } from '../src/lib/explainer-excluded';
import { resolveFaqExplainer, resolveFaqGlossary, type FaqRelatedLink } from '../src/lib/faq-related';
import { isGlossaryListExcluded } from '../src/lib/glossary-301';
import { linkifyPlainSources } from '../src/lib/source-links';
export {};

let pass = 0;
let fail = 0;
const ok = (c: boolean, name: string) => {
  if (c) pass++;
  else {
    fail++;
    console.error(`  NG ${name}`);
  }
};

// 1. 別名の表: 行き先は 1〜2 つ・同じ名前へ戻らない・別名から別名へつながない・一覧から外した用語や非表示の解説へ向けない
for (const [label, map, hidden] of [
  ['用語', FAQ_GLOSSARY_ALIASES, isGlossaryListExcluded],
  ['解説', FAQ_EXPLAINER_ALIASES, isExcludedExplainer],
] as const) {
  for (const [from, to] of Object.entries(map)) {
    ok(to.length >= 1 && to.length <= 2 && new Set(to).size === to.length, `${label} ${from}: 行き先の数`);
    for (const t of to) {
      ok(/^[a-z0-9][a-z0-9-]*$/.test(t), `${label} ${from} → ${t}: slug の書き方`);
      ok(!(t in map), `${label} ${from} → ${t}: 行き先が、また別名になっている`);
      ok(!hidden(t), `${label} ${from} → ${t}: 一覧に出していないページ`);
    }
  }
}
for (const [faq, to] of Object.entries(FAQ_DEFAULT_EXPLAINERS)) {
  ok(/^faq-[a-z]+-\d{2}$/.test(faq), `欄が空の FAQ ${faq}: slug の書き方`);
  ok(to.length >= 1 && to.length <= 2 && to.every((t) => /^[a-z0-9][a-z0-9-]*$/.test(t) && !(t in FAQ_EXPLAINER_ALIASES) && !isExcludedExplainer(t)), `欄が空の FAQ ${faq}: 行き先`);
}

// 2. 付け替え
const T = (base: string, o: Record<string, string>) => new Map<string, FaqRelatedLink>(Object.entries(o).map(([s, name]) => [s, { href: `${base}/${s}`, name }]));
const G = T('/glossary', { 'battery-management-system': 'BMS', 'n-1-densei': 'N-1電制', 'curtailment': '出力制御', 'site-selection': '用地選定', 'connection-study': '接続検討' });
const E = T('/explainer', { 'bess-safety-and-fire': '蓄電所の火災', 'balancing-market': '需給調整市場', 'fip-and-bess': 'FIP制度' });
const names = (r: { links: FaqRelatedLink[] }) => r.links.map((l) => `${l.name}=${l.href}`).join();
ok(names(resolveFaqGlossary('bms', G)) === 'BMS=/glossary/battery-management-system', '別名へ付け替え・名前で出す');
ok(names(resolveFaqGlossary('n1-control\r\nn1-control-bess', G)) === 'N-1電制=/glossary/n-1-densei', '同じ行き先は 1 つ');
ok(names(resolveFaqGlossary('output-control', G)) === '出力制御=/glossary/curtailment', '301 の元は宛先へ');
ok(names(resolveFaqGlossary('bess-business-entry', G)) === '用地選定=/glossary/site-selection,接続検討=/glossary/connection-study', '行き先が 2 つ');
ok(resolveFaqGlossary('nai-yougo', G).dead.join() === 'nai-yougo' && resolveFaqGlossary('nai-yougo', G).links.length === 0, '行き先の無い slug は出さずに dead');
ok(resolveFaqGlossary('constructor', G).dead.length === 1, '別名の表に無い名前（constructor）を引かない');
ok(resolveFaqGlossary('bms', new Map()).dead.length === 0, '一覧が取れないときは、出さず・警告もしない');
ok(resolveFaqGlossary(undefined, G).links.length === 0, '欄が空');
ok(names(resolveFaqGlossary('bms', new Map([...G, ['bms', { href: '/glossary/bms', name: 'BMS（新）' }]]))) === 'BMS（新）=/glossary/bms', '書いてある slug のページが在れば、そちらが先');
ok(names(resolveFaqExplainer('faq-seido-06', 'balancing-market\nbess-fire-safety', E)) === '需給調整市場=/explainer/balancing-market,蓄電所の火災=/explainer/bess-safety-and-fire', '解説（欄に書いてあれば、欄の方だけ）');
ok(names(resolveFaqExplainer('faq-seido-06', undefined, E)) === 'FIP制度=/explainer/fip-and-bess', '解説の欄が空なら、決めておいた解説');
ok(resolveFaqExplainer('faq-nai-99', '', E).links.length === 0, '決めた解説も無ければ、何も出さない');
ok(resolveFaqExplainer('faq-gijutsu-99', 'soc-soh-degradation-management', E).dead.length === 0, '非表示の解説は dead に数えない');

// 3. 出典欄のリンク
const A = (u: string) => `<a href="${u}" target="_blank" rel="noopener noreferrer" style="word-break:break-all">${u}</a>`;
const LAW = 'https://laws.e-gov.go.jp/law/339AC0000000170';
ok(linkifyPlainSources(`e-Gov「電気事業法」 ${LAW}`) === `e-Gov「電気事業法」 ${A(LAW)}`, '素の文字の欄');
const HTML = '<p><a href="https://example.com/a">公式サイト</a></p>';
ok(linkifyPlainSources(HTML) === HTML, 'HTML の欄は変わらない');
ok(linkifyPlainSources(`${HTML}\ne-Gov「電気事業法」 ${LAW}`) === `${HTML}\ne-Gov「電気事業法」 ${A(LAW)}`, 'HTML の欄に足した素の URL');
ok(linkifyPlainSources('<p><a href="https://example.com/a">https://example.com/a</a></p>') === '<p><a href="https://example.com/a">https://example.com/a</a></p>', '<a> の中の URL は触らない');
ok(linkifyPlainSources('<p><img src="https://example.com/x.png"></p>') === '<p><img src="https://example.com/x.png"></p>', 'タグの属性は触らない');
ok(linkifyPlainSources('') === '', '空の欄');

console.log(`[test-faq-related] ${pass} 件 ok・${fail} 件 NG（別名: 用語 ${Object.keys(FAQ_GLOSSARY_ALIASES).length}・解説 ${Object.keys(FAQ_EXPLAINER_ALIASES).length}／欄が空の FAQ ${Object.keys(FAQ_DEFAULT_EXPLAINERS).length}）`);
if (fail) process.exit(1);

/**
 * src/lib/news-related-explainers.ts — ニュースの「関連解説」の選び方（ニュースのページの直し便・2026-12-25）
 *
 * なぜ: それまでの選び方（related-cards.ts の findRelatedExplainers の Step 3）は、ニュースの本文から機械で切り出した語
 * （「Mega」「Energy」「エナジー」「合同会社」「運転開始」など）が、解説の題名か導入文に 1 つでも部分一致すれば採っていた。
 * そのため、パワーエックスの納入の記事に「Tesla Autobidderとは」（「Mega」が「Megapack」に部分一致）、
 * プロジェクトファイナンスの記事に「Fluence…」（「Energy」）と「トヨタ…」（「エナジー」）が出ていた（2026-12-25 に本番で確認）。
 *
 * ここでの選び方（上から順に、limit 本まで。同じ解説は 1 回だけ）:
 *   1. 題名とタグの決まり（NEWS_TOPIC_RULES）: 「浸水」「接続検討」「融資」「売却」など、出来事の言葉 → 人が決めた解説。
 *   2. 用語での照合: 用語集の用語（＝人が登録した、この分野の言葉。会社の名前も入っている）のうち、ニュースに出てくるものが、
 *      解説の題名の「主題」（「──」「：」「？」の前。かっこの中は見ない）に入っている解説。
 *      点数 ＝ 用語の重み（その用語を主題に持つ解説が少ないほど重い）×（ニュースの題名・タグにあれば 2 倍）×（主題の先頭なら 1.25 倍）の合計に、
 *      「主題の用語のうち、ニュースと重なる割合」の平方根を掛ける。
 *   3. 都道府県: 題名かタグに都道府県の名前があり、「○○県の系統用蓄電池動向」の解説があれば、それ（題名で先に出てくる 1 県だけ）。
 *   4. カテゴリの既定（NEWS_CATEGORY_DEFAULTS）: 上で埋まらなかった枠に、ニュースの category ごとの入門の解説。
 *   1 と 2 は交互に取る（決まりの 1 本目 → 用語の 1 本目 → …）。解説の一覧に無い slug は黙って飛ばす。
 *
 * React も microCMS も読まない 1 つのファイル。検査: scripts/verify-news-related.ts（npm run verify:news-related）。
 */
import { isBoundaryMatchAt } from './match-boundary';

export type TermExplainer = {
  id: string;
  slug: string;
  title: string;
  lead?: string;
  category?: string[];
  publishedAt?: string;
};

/** どの記事にも出てくる語。ニュースの「題名かタグ」にあるときだけ数える（本文の決まり文句では数えない） */
export const TITLE_ONLY_TERMS: ReadonlySet<string> = new Set<string>([
  '需給調整市場',
  '容量市場',
  '卸電力市場',
  '卸電力取引所',
  '日本卸電力取引所',
  'JEPX',
  '系統連系',
  '補助金',
  'アグリゲーター',
  'アグリゲーション',
  '再生可能エネルギー',
  'EPC',
  'O&M',
  'VPP',
  '変電所',
]);

/** 物差しにしない語（この分野のほぼ全部の記事・解説に出る語、単位、何にでも当たる語） */
export const IGNORED_TERMS: ReadonlySet<string> = new Set<string>([
  '蓄電所',
  '蓄電池',
  '蓄電所とは',
  '系統用蓄電池',
  '系統用蓄電所',
  '系統蓄電所',
  '系統蓄電池',
  '蓄電システム',
  '蓄電池システム',
  '日本蓄電池',
  'BESS',
  'PCS',
  'EMS',
  'MW',
  'MWh',
  'kW',
  'kWh',
  'GW',
  'GWh',
  '発電所',
  '発電事業者',
  '事業者',
  '電力会社',
  '電力系統',
  '電力市場',
  '運転開始',
  '商業運転',
  '定格出力',
  '定格容量',
  '公称容量',
  '蓄電容量',
  '充放電',
  '脱炭素',
  'カーボンニュートラル',
  '再エネ',
  '太陽光',
  '太陽光発電',
  'リチウム',
  'リチウムイオン',
  'リース',
  'プロジェクト',
  'エネルギー',
  'システム',
  'サービス',
  'モジュール',
  'パック',
  'セル',
  '国家プロジェクト',
]);

const MIN_TERM_LENGTH = 3;

/** 解説の題名の「主題」: 「──」「：」「？」などの前。かっこの中は外す */
export function mainTitle(title: string): string {
  const head = (title || '').split(/\s*(?:[─━—]{1,}|[:：?？])\s*/u)[0] || '';
  return head.replace(/[（(][^）)]*[）)]/g, ' ').replace(/\s+/g, ' ').trim();
}

/** 用語の一覧を、物差しに使う形にそろえる（「GW（ギガワット）」→「GW」も足す・短い語と使わない語を落とす・重複を落とす） */
export function buildTermVocabulary(rawTerms: readonly string[]): string[] {
  const out = new Set<string>();
  for (const raw of rawTerms) {
    const t = (raw || '').trim();
    if (!t) continue;
    const variants = [t];
    const beforeParen = t.split(/[（(]/)[0].trim();
    if (beforeParen && beforeParen !== t) variants.push(beforeParen);
    for (const v of variants) {
      if (v.length < MIN_TERM_LENGTH) continue;
      if (IGNORED_TERMS.has(v)) continue;
      out.add(v);
    }
  }
  return Array.from(out);
}

/** text に term があるか（英数字で始まる・終わる用語は、前後が英数字なら当てない＝「EMS」を「BEMS」に、「Mega」を「Megapack」に当てない） */
export function hasTerm(text: string, term: string): boolean {
  return termIndex(text, term) >= 0;
}
function termIndex(text: string, term: string): number {
  if (!text || !term) return -1;
  let from = 0;
  while (true) {
    const idx = text.indexOf(term, from);
    if (idx < 0) return -1;
    if (isBoundaryMatchAt(text, idx, term, 'alnum')) return idx;
    from = idx + 1;
  }
}

/** 見つかった語のうち、もっと長い語の中に入っているものを落とす（「一次調整力」があれば「調整力」は数えない） */
function dropContained(terms: string[]): string[] {
  return terms.filter((t) => !terms.some((u) => u !== t && u.length > t.length && u.includes(t)));
}

/** 「○○県の系統用蓄電池動向」の形の題名から、都道府県の名前を取る（その形でなければ null） */
export function outlookPrefecture(title: string): string | null {
  const m = /^(北海道|東京都|(?:京都|大阪)府|.{2,3}県)の系統用蓄電池動向/u.exec((title || '').trim());
  return m ? m[1] : null;
}

export type RelatedIndex = {
  explainers: readonly TermExplainer[];
  bySlug: Map<string, TermExplainer>;
  /** 都道府県の名前 → 「○○県の系統用蓄電池動向」の解説 */
  byPrefecture: Map<string, TermExplainer>;
  vocab: string[];
  /** slug → その解説の主題に入っている用語（長い語に入る短い語は落としてある） */
  mainTerms: Map<string, string[]>;
  /** 用語 → その用語を主題に持つ解説の数 */
  df: Map<string, number>;
};

/** 解説の一覧と用語の一覧から、照合の下ごしらえを作る（プロセスの中で 1 回作って使い回す） */
export function buildRelatedIndex(explainers: readonly TermExplainer[], rawTerms: readonly string[]): RelatedIndex {
  const vocab = buildTermVocabulary(rawTerms);
  const bySlug = new Map<string, TermExplainer>();
  const mainTerms = new Map<string, string[]>();
  const df = new Map<string, number>();
  const byPrefecture = new Map<string, TermExplainer>();
  for (const e of explainers) {
    bySlug.set(e.slug, e);
    const pref = outlookPrefecture(e.title);
    if (pref && !byPrefecture.has(pref)) byPrefecture.set(pref, e);
    const main = mainTitle(e.title);
    const found = dropContained(vocab.filter((t) => hasTerm(main, t)));
    mainTerms.set(e.slug, found);
    for (const t of found) df.set(t, (df.get(t) || 0) + 1);
  }
  return { explainers, bySlug, byPrefecture, vocab, mainTerms, df };
}

export type TermHit = { explainer: TermExplainer; score: number; matched: string[]; headline: boolean };

/** 用語での照合（点数の高い順・全部）。headline＝ニュースの題名とタグ */
export function scoreByTerms(
  index: RelatedIndex,
  input: { headline: string; bodyPlain: string; excludeSlug?: string },
): TermHit[] {
  const { headline, bodyPlain, excludeSlug } = input;
  // 解説の主題に 1 回も出てこない用語は、見ても候補が増えないので見ない
  const inHead = new Set<string>();
  const foundAll: string[] = [];
  for (const t of index.df.keys()) {
    if (hasTerm(headline, t)) {
      inHead.add(t);
      foundAll.push(t);
    } else if (!TITLE_ONLY_TERMS.has(t) && hasTerm(bodyPlain, t)) {
      foundAll.push(t);
    }
  }
  if (foundAll.length === 0) return [];
  const found = new Set(dropContained(foundAll));
  const n = index.explainers.length;
  const hits: TermHit[] = [];
  for (const e of index.explainers) {
    if (excludeSlug && e.slug === excludeSlug) continue;
    const mains = index.mainTerms.get(e.slug) || [];
    if (mains.length === 0) continue;
    const matched = mains.filter((t) => found.has(t));
    if (matched.length === 0) continue;
    const main = mainTitle(e.title);
    let score = 0;
    let headline2 = false;
    for (const t of matched) {
      const w = Math.log((n + 1) / ((index.df.get(t) || 0) + 1)) + 0.5;
      const head = inHead.has(t);
      if (head) headline2 = true;
      score += w * (head ? 2 : 1) * (main.startsWith(t) ? 1.25 : 1);
    }
    score *= Math.sqrt(matched.length / mains.length);
    hits.push({ explainer: e, score, matched, headline: headline2 });
  }
  hits.sort((a, b) => {
    if (a.headline !== b.headline) return a.headline ? -1 : 1; // 題名・タグで当たったものが先
    if (b.score !== a.score) return b.score - a.score;
    const pa = a.explainer.publishedAt || '';
    const pb = b.explainer.publishedAt || '';
    if (pa !== pb) return pa < pb ? 1 : -1;
    return a.explainer.slug < b.explainer.slug ? -1 : a.explainer.slug > b.explainer.slug ? 1 : 0;
  });
  return hits;
}

/** 題名とタグの決まり（上から順に見る。当たった決まりの 1 本目を順に取り、枠が余れば 2 本目）。slug は解説の slug */
export const NEWS_TOPIC_RULES: ReadonlyArray<{ key: string; test: RegExp; slugs: readonly string[] }> = [
  { key: 'incident', test: /火災|発火|出火|浸水|水害|冠水|事故|被災/, slugs: ['bess-safety-and-fire', 'bess-insurance-guide', 'bess-emergency-response-manual'] },
  { key: 'grid-study', test: /接続検討/, slugs: ['grid-connection-study-fee', 'grid-interconnection-negotiation-process'] },
  { key: 'pf', test: /プロジェクト・?ファイナンス|融資|ローン/, slugs: ['bess-pf-merchant-vs-multiuse', 'dscr-llcr-bess-pf'] },
  { key: 'bond', test: /ボンド|社債/, slugs: ['green-bond-bess', 'bess-esg-green-finance'] },
  { key: 'fund', test: /ファンド/, slugs: ['bess-investment-funds', 'bess-irr-sensitivity'] },
  // 「取得」は、認証やラベルの取得に当てない（蓄電所・案件・株式などの取得だけ）
  {
    key: 'deal',
    test: /売買|売却|譲渡|買収|M&A|取得(?:予定|対象|案件)|(?:蓄電所|発電所|案件|プロジェクト|設備|株式|持分|固定資産|接続権)[^、。─]{0,20}取得/,
    slugs: ['bess-ma-valuation', 'buying-operating-bess-checklist', 'selling-bess-process'],
  },
  // 会社どうしの「連携協定」に当てないよう、「協定」は見ない（自治体との協定は category「地域自治体」の既定で出る）
  { key: 'community', test: /条例|住民|近隣|説明会/, slugs: ['local-ordinance-and-resident-consultation', 'bess-site-acquisition'] },
  { key: 'colocated', test: /併設/, slugs: ['solar-bess-hybrid', 'dc-vs-ac-coupling-pv-bess'] },
  { key: 'lv', test: /低圧/, slugs: ['low-voltage-resources-and-vpp', 'low-voltage-balancing-market-launch'] },
  { key: 'ltda', test: /長期脱炭素電源オークション/, slugs: ['long-term-decarbonization-auction', 'ltdc-3rd-auction-ccs-ldes'] },
  { key: 'reuse', test: /リユース|リサイクル/, slugs: ['battery-second-life-market', 'battery-recycling-economics'] },
  { key: 'subsidy', test: /補助金/, slugs: ['subsidies-guide', 'storage-parity-aggregation'] },
];

/** ニュースの category ごとの既定（上の 2 つで埋まらなかった枠に使う） */
export const NEWS_CATEGORY_DEFAULTS: Readonly<Record<string, readonly string[]>> = {
  連系: ['grid-connection-process', 'multi-use-operation-strategy'],
  開発計画: ['bess-site-acquisition', 'grid-connection-process'],
  投資: ['bess-investment-funds', 'bess-irr-sensitivity'],
  技術: ['container-bess-comparison', 'bess-epc-selection'],
  地域自治体: ['local-ordinance-and-resident-consultation', 'decarbonization-leading-regions-detail'],
  制度: ['grid-scale-bess', 'multi-use-operation-strategy'],
  市場統計: ['balancing-market-indicators', 'jepx-arbitrage'],
  オークション: ['long-term-decarbonization-auction', 'capacity-market'],
  海外: ['global-bess-trends-2026', 'container-bess-comparison'],
  補助金: ['subsidies-guide', 'storage-parity-aggregation'],
  事故: ['bess-safety-and-fire', 'bess-insurance-guide'],
};

/** 決まりと既定に書いてある slug の全部（検査用） */
export function curatedSlugs(): string[] {
  const s = new Set<string>();
  for (const r of NEWS_TOPIC_RULES) for (const x of r.slugs) s.add(x);
  for (const k of Object.keys(NEWS_CATEGORY_DEFAULTS)) for (const x of NEWS_CATEGORY_DEFAULTS[k]) s.add(x);
  return Array.from(s).sort();
}

export type NewsRelatedPick = { explainer: TermExplainer; via: 'rule' | 'term' | 'prefecture' | 'category'; note: string };

export function pickNewsRelatedExplainers(
  index: RelatedIndex,
  input: { title: string; tags?: string; bodyPlain: string; category?: string; limit: number },
): NewsRelatedPick[] {
  const limit = input.limit;
  if (limit <= 0 || index.explainers.length === 0) return [];
  const headline = `${input.title || ''} ${input.tags || ''}`;

  // 1. 決まり: 当たった決まりの 1 本目を順に、次に 2 本目…
  const matchedRules = NEWS_TOPIC_RULES.filter((r) => r.test.test(headline));
  const ruleQueue: NewsRelatedPick[] = [];
  const maxLen = matchedRules.reduce((m, r) => Math.max(m, r.slugs.length), 0);
  for (let i = 0; i < maxLen; i++) {
    for (const r of matchedRules) {
      const e = r.slugs[i] ? index.bySlug.get(r.slugs[i]) : undefined;
      if (e) ruleQueue.push({ explainer: e, via: 'rule', note: r.key });
    }
  }

  // 2. 用語: 同じ用語だけで当たる解説が続かないように、まだ出ていない用語を持つものを先に
  const termHits = scoreByTerms(index, { headline, bodyPlain: input.bodyPlain });
  const termQueue: NewsRelatedPick[] = [];
  {
    const covered = new Set<string>();
    const rest = [...termHits];
    while (rest.length > 0 && termQueue.length < limit * 2) {
      let at = rest.findIndex((h) => h.matched.some((t) => !covered.has(t)));
      if (at < 0) at = 0;
      const [h] = rest.splice(at, 1);
      for (const t of h.matched) covered.add(t);
      termQueue.push({ explainer: h.explainer, via: 'term', note: h.matched.join('・') });
    }
  }

  const out: NewsRelatedPick[] = [];
  const seen = new Set<string>();
  const push = (p: NewsRelatedPick | undefined) => {
    if (!p || out.length >= limit || seen.has(p.explainer.slug)) return;
    seen.add(p.explainer.slug);
    out.push(p);
  };
  // 決まりと用語を交互に
  for (let i = 0; out.length < limit && (i < ruleQueue.length || i < termQueue.length); i++) {
    push(ruleQueue[i]);
    push(termQueue[i]);
  }
  // 3. 都道府県（題名で先に出てくる 1 県。題名に無ければタグで先に出てくる 1 県）
  if (out.length < limit && index.byPrefecture.size > 0) {
    let best: { pref: string; at: number } | null = null;
    for (const src of [input.title || '', input.tags || '']) {
      for (const pref of index.byPrefecture.keys()) {
        const at = src.indexOf(pref);
        if (at >= 0 && (!best || at < best.at)) best = { pref, at };
      }
      if (best) break;
    }
    if (best) {
      const e = index.byPrefecture.get(best.pref);
      if (e) push({ explainer: e, via: 'prefecture', note: best.pref });
    }
  }
  // 4. カテゴリの既定（category が「地域自治体,連系」のように並んでいれば、先頭を使う）
  const category = (input.category || '').split(/[,、]/)[0].trim();
  if (out.length < limit && category) {
    for (const slug of NEWS_CATEGORY_DEFAULTS[category] || []) {
      const e = index.bySlug.get(slug);
      if (e) push({ explainer: e, via: 'category', note: category });
    }
  }
  return out;
}

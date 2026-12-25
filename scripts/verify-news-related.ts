/**
 * scripts/verify-news-related.ts — ニュースのページの直し便（2026-12-25）の試験
 *
 * 固定するもの:
 *  1. 名前の照合の境目（src/lib/match-boundary.ts）: 「ハニカム11合同会社」に「ハニカム1」を当てない。
 *  2. 自動リンク（src/lib/linkify.ts）: 上の決まりが自動リンクに効いていること。
 *  3. ニュースの「関連解説」の選び方（src/lib/news-related-explainers.ts）:
 *     2026-12-25 に本番で見た食い違い（パワーエックスの納入の記事 → Tesla Autobidder／PF の記事 → Fluence・トヨタ）が出ないこと、
 *     題名とタグの決まり → 用語 → 都道府県 → category の既定の順で選ぶこと。
 *  4. /news の上の枠（src/lib/news-shelves.ts）: 古い「今週のまとめ」を出さないこと。
 *
 * 使い方: npm run verify:news-related（失敗があれば exit 1）。microCMS は読まない。
 *   --cms を付けると、決まりと既定に書いた解説の slug が、いまの microCMS の解説にあるかも見る（無いものは WARN。exit は変えない）。
 */
import { indexOfBounded, isBoundaryMatchAt } from '../src/lib/match-boundary';
import { linkifyHTML, type LinkTarget } from '../src/lib/linkify';
import {
  buildRelatedIndex,
  buildTermVocabulary,
  curatedSlugs,
  hasTerm,
  mainTitle,
  outlookPrefecture,
  pickNewsRelatedExplainers,
  scoreByTerms,
  NEWS_CATEGORY_DEFAULTS,
  NEWS_TOPIC_RULES,
  type TermExplainer,
} from '../src/lib/news-related-explainers';
import { isFreshWeekly, latestPublishedAt, WEEKLY_FRESH_DAYS } from '../src/lib/news-shelves';

export {};

const TAG = '[verify:news-related]';
let ng = 0;
let n = 0;
function check(name: string, got: unknown, want: unknown) {
  n++;
  const a = JSON.stringify(got);
  const b = JSON.stringify(want);
  if (a !== b) {
    ng++;
    console.log(`${TAG} NG   ${name}: ${a}（期待 ${b}）`);
  }
}

// ───────────────────────── 1. 境目 ─────────────────────────
check('ハニカム11 に ハニカム1 を当てない', indexOfBounded('事業はハニカム3合同会社とハニカム11合同会社による', 'ハニカム1'), -1);
check('ハニカム1合同会社 には当てる', indexOfBounded('事業はハニカム1合同会社による', 'ハニカム1'), 3);
check('全角の数字も見る', indexOfBounded('ハニカム１１合同会社', 'ハニカム１'), -1);
check('後ろの方の正しい位置を返す', indexOfBounded('ハニカム11とハニカム1の', 'ハニカム1'), 7);
check('PP6号 には当てる', indexOfBounded('PP6号の5カ所', 'PP6'), 0);
check('PP60 には当てない', indexOfBounded('PP60', 'PP6'), -1);
check('数字で始まる語は、前が数字なら当てない', indexOfBounded('第11号', '1号'), -1);
check('数字で始まる語は、前が数字でなければ当てる', indexOfBounded('第1号', '1号'), 1);
check('数字で終わらない語は今までどおり', indexOfBounded('三菱UFJ銀行との間', '三菱UFJ銀行'), 0);
check('digit の決まりは英字を見ない', isBoundaryMatchAt('NTTアノードエナジー', 0, 'NTT', 'digit'), true);
check('alnum: BEMS に EMS を当てない', hasTerm('BEMSを導入', 'EMS'), false);
check('alnum: Megapack に Mega を当てない', hasTerm('Megapackを採用', 'Mega'), false);
check('alnum: JEPXで は当てる', hasTerm('12月9日にJEPXでの運用を開始', 'JEPX'), true);
check('alnum: 日本語の語は今までどおり', hasTerm('一次調整力市場に参入', '一次調整力'), true);

// ───────────────────────── 2. 自動リンク ─────────────────────────
const targets: LinkTarget[] = [
  { text: 'ハニカム1合同会社', url: '/operators/honeycomb-1', type: 'operator', isPrimary: true },
  { text: 'ハニカム1', url: '/operators/honeycomb-1', type: 'operator' },
  { text: '三菱UFJ銀行', url: '/operators/mufg-bank', type: 'operator' },
];
const hexa = '<p>事業はハニカム3合同会社（北海道美唄市）とハニカム11合同会社（熊本県熊本市）による2案件で構成され、三菱UFJ銀行との間で</p>';
const hexaOut = linkifyHTML(hexa, targets, { firstOnly: true });
check('ハニカム11合同会社 にリンクを付けない', hexaOut.includes('/operators/honeycomb-1'), false);
check('ハニカム11合同会社 の文字はそのまま', hexaOut.includes('ハニカム11合同会社（熊本県熊本市）'), true);
check('ほかの名前のリンクは今までどおり', hexaOut.includes('<a href="/operators/mufg-bank" class="auto-link auto-link-operator" data-link-type="operator">三菱UFJ銀行</a>'), true);
check(
  'ハニカム1合同会社 には今までどおりリンク',
  linkifyHTML('<p>ハニカム1合同会社は</p>', targets, { firstOnly: true }),
  '<p><a href="/operators/honeycomb-1" class="auto-link auto-link-operator" data-link-type="operator">ハニカム1合同会社</a>は</p>',
);

// ───────────────────────── 3. 関連解説 ─────────────────────────
// 解説（題名は 2026-12-20 の本番のもの）と、用語集の用語の一部
const E = (slug: string, title: string, publishedAt = '2026-01-01T00:00:00.000Z'): TermExplainer => ({ id: slug, slug, title, publishedAt });
const explainers: TermExplainer[] = [
  E('tesla-autobidder-japan', 'Tesla Autobidderとは ── Megapack統合の自動入札・運用最適化プラットフォーム'),
  E('fluence-japan-entry', 'Fluence(米Siemens・AES合弁)の日本市場本格参入 ── SmartStackとMosaic投入'),
  E('toyota-bess-2025', 'トヨタグループ系統用蓄電池事業の検討本格化 ── EV・住宅・系統の3軸統合戦略'),
  E('kanagawa-bess-outlook', '神奈川県の系統用蓄電池動向 ── パワーエックス本拠地と京浜工業地帯連動'),
  E('iwate-bess-outlook', '岩手県の系統用蓄電池動向 ── 三陸沿岸洋上風力潜在性と災害レジリエンス'),
  E('stem-japan-entry', 'Stem(米国系AIアグリゲーター)とは ── 2025年日本市場本格進出の戦略的位置'),
  E('aggregator-business', 'アグリゲーター事業の仕組み：リソース集約による市場参加'),
  E('frt-test-certificate', 'FRT試験成績書 ── 系統連系適合性試験の実務とPCS選定への影響'),
  E('grid-connection-process', '系統連系の手順と空き容量問題：開発担当者のための実務ガイド'),
  E('multi-use-operation-strategy', '容量市場×需給調整市場×JEPXのマルチユース運用 ── 蓄電所収益最大化の実務'),
  E('balancing-market', '需給調整市場と蓄電池：応答速度の優位性と収益機会'),
  E('balancing-market-fcr-detail', '需給調整市場 一次調整力（FCR）詳解 ── 高速応答が要求される最高峰市場'),
  E('jepx-arbitrage', 'JEPXと蓄電池：アービトラージで稼ぐ仕組み'),
  E('bess-pf-merchant-vs-multiuse', '系統用蓄電池プロジェクトファイナンス ── フルマーチャント vs マルチユース'),
  E('dscr-llcr-bess-pf', 'DSCR・LLCRの実務 ── 蓄電所プロジェクトファイナンスの核心指標'),
  E('long-term-decarbonization-auction', '長期脱炭素電源オークション（LTDC）── 蓄電池の20年契約モデルを徹底解説'),
  E('container-bess-comparison', 'コンテナ型BESSパッケージ完全解説 ── Megapack/PowerTitan/EnerC の比較'),
  E('bess-epc-selection', '蓄電所のEPC選定ガイド：失敗しない事業者選びの判断軸'),
  E('bess-safety-and-fire', '蓄電池の安全性と火災対策：消防法・離隔距離・近隣対応の実務'),
  E('bess-insurance-guide', '蓄電池の保険：火災・賠償責任への備えの選び方'),
  E('bess-site-acquisition', '蓄電所立地問題と土地確保 ── 既存インフラ活用モデル'),
  E('redox-flow-vs-lfp', 'レドックスフロー電池 vs LFP ── 長時間放電型の選択肢を比較する'),
  E('grid-scale-bess', '系統用蓄電池とは？仕組みと収益源、参入手順を解説'),
];
const terms = [
  '需給調整市場', '容量市場', 'JEPX', '系統連系', '一次調整力', '調整力', 'アグリゲーター', 'プロジェクトファイナンス',
  '長期脱炭素電源オークション', 'レドックスフロー電池', 'パワーエックス', 'Megapack', 'Tesla Autobidder', 'EMS', 'PCS', '蓄電池',
  '系統用蓄電池', 'GW（ギガワット）', 'フルマーチャント', 'EPC', 'リチウム',
];
const index = buildRelatedIndex(explainers, terms);
const pick = (title: string, bodyPlain: string, category: string, tags = '', limit = 2) =>
  pickNewsRelatedExplainers(index, { title, tags, bodyPlain, category, limit }).map((p) => `${p.via}:${p.explainer.slug}`);

check('mainTitle: ── の前', mainTitle('神奈川県の系統用蓄電池動向 ── パワーエックス本拠地と京浜工業地帯連動'), '神奈川県の系統用蓄電池動向');
check('mainTitle: かっこの中を外す', mainTitle('Stem(米国系AIアグリゲーター)とは ── 2025年日本市場本格進出の戦略的位置'), 'Stem とは');
check('mainTitle: ：の前', mainTitle('系統連系の手順と空き容量問題：開発担当者のための実務ガイド'), '系統連系の手順と空き容量問題');
check('mainTitle: ？の前', mainTitle('系統用蓄電池とは？仕組みと収益源、参入手順を解説'), '系統用蓄電池とは');
check('用語のそろえ方: かっこの前も足す・使わない語は落とす', buildTermVocabulary(['GW（ギガワット）', '蓄電池', 'PCS', 'DR', '一次調整力']).sort(), ['GW（ギガワット）', '一次調整力'].sort());
check('都道府県の解説の題名', outlookPrefecture('岩手県の系統用蓄電池動向 ── 三陸沿岸洋上風力潜在性と災害レジリエンス'), '岩手県');
check('都道府県の解説でない題名', outlookPrefecture('系統連系の手順と空き容量問題：開発担当者のための実務ガイド'), null);
check('副題だけに用語がある解説は、主題の用語を持たない', index.mainTerms.get('kanagawa-bess-outlook'), []);
check('かっこの中だけに用語がある解説は、主題の用語を持たない', index.mainTerms.get('stem-japan-entry'), []);
check('長い用語に入る短い用語は落とす', index.mainTerms.get('balancing-market-fcr-detail'), ['需給調整市場', '一次調整力']);

// 2026-12-25 に本番で見た食い違い（1）: パワーエックスの納入の記事
const pxTitle = 'パワーエックス、バンプージャパンの福島県会津若松市「会津若松蓄電所」に系統用蓄電システム40台（公称容量109.6MWh）を納入 ─ PCS出力26MW、2027年度に運転開始予定';
const pxBody = '納入内容によると、所在地は福島県会津若松市、蓄電コンテナ数は40台、公称容量は109.6MWh、PCS出力は26MW。「Mega Power 2700A」は20フィートコンテナ型で、電池はリン酸鉄リチウムイオン。';
const px = pick(pxTitle, pxBody, '技術');
check('パワーエックスの納入の記事に Tesla Autobidder を出さない', px.some((x) => x.endsWith('tesla-autobidder-japan')), false);
check('パワーエックスの納入の記事に 神奈川県の動向（副題の一致）を出さない', px.some((x) => x.endsWith('kanagawa-bess-outlook')), false);
check('パワーエックスの納入の記事は category の既定', px, ['category:container-bess-comparison', 'category:bess-epc-selection']);

// 食い違い（2）: プロジェクト・ファイナンスの記事（Fluence・トヨタが出ていた）
const pfTitle = 'ヘキサ・エネルギーサービスの北海道美唄市・熊本県熊本市の系統用蓄電池2件（計90MW）、三菱UFJ銀行とのプロジェクト・ファイナンスで初回融資';
const pfBody = '事業はハニカム3合同会社とハニカム11合同会社による2案件で構成され、プロジェクト・ファイナンス契約に基づき、初回融資が実行された。2023年度の「長期脱炭素電源オークション」で落札された案件としている。Aurora Energy Research（オーロラ・エナジー・リサーチ）が経済性分析を行った。';
const pf = pick(pfTitle, pfBody, '投資');
check('PF の記事: 決まり → 用語（本文の長期脱炭素電源オークション）', pf, ['rule:bess-pf-merchant-vs-multiuse', 'term:long-term-decarbonization-auction']);
check('PF の記事に Fluence・トヨタを出さない', pf.some((x) => /fluence|toyota/.test(x)), false);
check('PF の記事: タグに長期脱炭素電源オークションがあれば、本文が無くても 2 本目に出る', pick(pfTitle, '', '投資', '長期脱炭素電源オークション,北海道'), ['rule:bess-pf-merchant-vs-multiuse', 'term:long-term-decarbonization-auction']);
check('PF の記事: 用語集が空なら、決まりの 1 本目どうし', pickNewsRelatedExplainers(buildRelatedIndex(explainers, []), { title: pfTitle, tags: '長期脱炭素電源オークション', bodyPlain: '', category: '投資', limit: 2 }).map((p) => `${p.via}:${p.explainer.slug}`), ['rule:bess-pf-merchant-vs-multiuse', 'rule:long-term-decarbonization-auction']);

// 用語: 題名の用語が、解説の主題にある
check(
  '一次調整力の記事（タグに需給調整市場）',
  pick('Birdman、鳥取県境港市の系統用蓄電池設備が12月17日に一次調整力市場へ参入', '需給調整市場の一次調整力市場に参入し、本格稼働を始めた。', '連系', '一次調整力,需給調整市場,鳥取県'),
  ['term:balancing-market-fcr-detail', 'term:balancing-market'],
);
check(
  '一次調整力の記事（題名だけ）: 用語 → category の既定',
  pick('Birdman、鳥取県境港市の系統用蓄電池設備が12月17日に一次調整力市場へ参入', '需給調整市場の一次調整力市場に参入し、本格稼働を始めた。', '連系'),
  ['term:balancing-market-fcr-detail', 'category:grid-connection-process'],
);
check(
  '題名に無い「需給調整市場」（本文の決まり文句）は数えない',
  pick('日本蓄電池、長野県茅野市「NC茅野市宮川蓄電所」が11月30日に受電開始', '主用途は需給調整市場・JEPX・容量市場への対応としている。', '連系'),
  ['category:grid-connection-process', 'category:multi-use-operation-strategy'],
);
check(
  '題名の「系統連系」: 主題にある解説（副題だけの FRT 試験成績書は出さない）',
  pick('TAOKE ENERGY、三重県四日市市の蓄電所の系統連系を完了', '', '連系'),
  ['term:grid-connection-process', 'category:multi-use-operation-strategy'],
);
check(
  '題名の「アグリゲーター」: かっこの中だけの Stem は出さない',
  pick('クラダシ、岐阜県下呂市の系統用蓄電所が稼働 ─ アグリゲーターは東芝', '', '連系').includes('term:stem-japan-entry'),
  false,
);
check(
  '同じ用語だけで当たる解説を続けない（JEPX と 需給調整市場 の両方が題名にあるとき）',
  pick('○○、JEPXと需給調整市場で運用を開始', '', '連系'),
  ['term:multi-use-operation-strategy', 'term:jepx-arbitrage'],
);

// 決まり
check('浸水の延期の記事', pick('JALCOホールディングス、千葉県成田市「成田蓄電所」の引渡しを2027年1月末に変更 ─ 9月の豪雨で浸水', '', '開発計画'), ['rule:bess-safety-and-fire', 'rule:bess-insurance-guide']);
check('レドックスフロー電池の記事（本文の用語）', pick('新出光、熊本県長洲町の系統用蓄電池「長洲蓄電所」の本格運用を開始', '住友電気工業のレドックスフロー電池を採用した。', '連系')[0], 'term:redox-flow-vs-lfp');

check('取得: 蓄電所の取得は売買の決まり', NEWS_TOPIC_RULES.find((r) => r.key === 'deal')!.test.test('ヒラソル・エナジー、系統用蓄電所ファンドを組成 ─ 稼働中の蓄電所2カ所（合計出力4MW）を取得'), true);
check('取得: 認証の取得は売買の決まりに当てない', NEWS_TOPIC_RULES.find((r) => r.key === 'deal')!.test.test('RENON POWER、低圧・高圧系統用蓄電池3製品で「JC-STAR★1」適合ラベルを取得'), false);
check('取得: OpenADR 認証の取得も当てない', NEWS_TOPIC_RULES.find((r) => r.key === 'deal')!.test.test('Bluefield Energy、自社開発ソフトウェア（VEN）が「OpenADR 2.0b」認証を取得'), false);
check('会社どうしの連携協定は、地域の決まりに当てない', NEWS_TOPIC_RULES.find((r) => r.key === 'community')!.test.test('A社とB社、蓄電池事業で包括連携協定を締結'), false);

// 都道府県
check(
  '都道府県の解説 → category の既定',
  pick('デジタルグリッド、子会社保有の岩手県盛岡市「盛岡市下田石羽根蓄電所」が12月15日に受電開始', '', '連系', '受電開始,岩手県,東北エリア'),
  ['prefecture:iwate-bess-outlook', 'category:grid-connection-process'],
);
check('題名に無ければタグの都道府県', pick('○○蓄電所が受電開始', '', '連系', '受電開始,岩手県'), ['prefecture:iwate-bess-outlook', 'category:grid-connection-process']);
check('解説の無い都道府県は飛ばす', pick('○○、鳥取県境港市の蓄電所が受電開始', '', '連系'), ['category:grid-connection-process', 'category:multi-use-operation-strategy']);

// 既定・端
check('category が並んでいれば先頭', pick('○○のお知らせ', '', '地域自治体,連系'), []); // 地域自治体の既定の解説は、この試験の一覧に無い
check('category が無く、何も当たらなければ空', pick('本社移転のお知らせ', '', ''), []);
check('limit を超えない', pick(pfTitle, pfBody, '投資', '', 1).length, 1);
check('同じ解説を 2 回出さない', new Set(pick(pfTitle, pfBody, '投資', '', 5)).size, pick(pfTitle, pfBody, '投資', '', 5).length);
check('解説の一覧が空なら空', pickNewsRelatedExplainers(buildRelatedIndex([], terms), { title: pfTitle, bodyPlain: pfBody, category: '投資', limit: 2 }), []);
check(
  '用語集が空でも、決まりと既定は効く',
  pickNewsRelatedExplainers(buildRelatedIndex(explainers, []), { title: pfTitle, bodyPlain: pfBody, category: '投資', limit: 2 }).map((p) => `${p.via}:${p.explainer.slug}`),
  ['rule:bess-pf-merchant-vs-multiuse', 'rule:dscr-llcr-bess-pf'],
);
check('点数の順は毎回同じ', scoreByTerms(index, { headline: pxTitle, bodyPlain: pxBody }).map((h) => h.explainer.slug), scoreByTerms(index, { headline: pxTitle, bodyPlain: pxBody }).map((h) => h.explainer.slug));

// 決まりと既定の表の形
const curated = curatedSlugs();
check('決まりと既定の slug の形', curated.every((s) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)), true);
check('決まりの鍵は重ならない', new Set(NEWS_TOPIC_RULES.map((r) => r.key)).size, NEWS_TOPIC_RULES.length);
check('決まりは 1 つに 1 本以上', NEWS_TOPIC_RULES.every((r) => r.slugs.length >= 1), true);
check('既定は category 1 つに 2 本', Object.values(NEWS_CATEGORY_DEFAULTS).every((v) => v.length === 2 && v[0] !== v[1]), true);

// ───────────────────────── 4. /news の上の枠 ─────────────────────────
check('WEEKLY_FRESH_DAYS', WEEKLY_FRESH_DAYS, 10);
check('3 か月前のまとめは出さない', isFreshWeekly('2026-09-25T09:00:00.000Z', '2026-12-25T03:00:00.000Z', WEEKLY_FRESH_DAYS), false);
check('3 日前のまとめは出す', isFreshWeekly('2026-12-22T09:00:00.000Z', '2026-12-25T03:00:00.000Z', WEEKLY_FRESH_DAYS), true);
check('ちょうど 10 日前は出す', isFreshWeekly('2026-12-15T03:00:00.000Z', '2026-12-25T03:00:00.000Z', WEEKLY_FRESH_DAYS), true);
check('まとめがいちばん新しい記事なら出す', isFreshWeekly('2026-12-25T03:00:00.000Z', '2026-12-25T03:00:00.000Z', WEEKLY_FRESH_DAYS), true);
check('日付が読めなければ出さない', isFreshWeekly('', '2026-12-25T03:00:00.000Z', WEEKLY_FRESH_DAYS), false);
check('いちばん新しい日', latestPublishedAt([{ publishedAt: '2026-12-18T03:00:00.000Z' }, { publishedAt: '2026-12-25T03:00:00.000Z' }, { publishedAt: null }, {}]), '2026-12-25T03:00:00.000Z');
check('記事が無ければ空', latestPublishedAt([]), '');

async function main() {
  if (process.argv.includes('--cms')) {
    try {
      const { getAllExplainerSlugs } = await import('../src/lib/microcms');
      const have = new Set((await getAllExplainerSlugs()).map((x) => x.slug));
      const missing = curated.filter((s) => !have.has(s));
      console.log(`${TAG} --cms: 決まりと既定の slug ${curated.length} 個のうち、microCMS の解説に無いもの ${missing.length} 個${missing.length ? '（WARN: ' + missing.join(', ') + '）' : ''}`);
    } catch (e) {
      console.log(`${TAG} --cms: microCMS を読めなかった（WARN）: ${(e as Error).message}`);
    }
  }
  if (ng > 0) {
    console.log(`${TAG} 失敗 ${ng} 件（${n} 件中）`);
    process.exit(1);
  }
  console.log(`${TAG} OK（${n} 件）`);
}
main();

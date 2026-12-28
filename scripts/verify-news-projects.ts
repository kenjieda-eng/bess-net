/**
 * scripts/verify-news-projects.ts — ニュースの記事から「蓄電所一覧」へつなぐ照合（src/lib/news-projects.ts）の試験
 *（ニュースのページの直し便・その 2・2026-12-25）
 *
 * 固定するもの: 名前（芯）での照合が別の蓄電所に当たらないこと、検索の件数が蓄電所一覧の検索と同じ数え方であること。
 * 蓄電所の行は、2026-12-25 の本番の /projects のもの（14 行＋同じ名前の 2 行）。
 * 使い方: npm run verify:news-projects（失敗があれば exit 1）。microCMS は読まない。
 */
import {
  buildNewsProjectSection,
  findProjectsByName,
  cityForms,
  findProjectsBySource,
  normalizeSourceUrl,
  indexOfCore,
  isCorroborated,
  isMatchableCore,
  operatorParts,
  operatorShortName,
  projectCoreName,
  searchProjects,
  MAX_PROJECT_CARDS,
  MAX_PROJECT_SEARCHES,
} from '../src/lib/news-projects';
import { matchKeyword, tokens, toListRow, type ProjectLike } from '../src/lib/projects-list';

export {};

const TAG = '[verify:news-projects]';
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

const P = (slug: string, name: string, prefecture: string, city: string, outputMw: number | null, capacityMwh: number | null, operator: string): ProjectLike => ({
  slug, name, prefecture, city, outputMw, capacityMwh, operator, status: ['稼働中'],
});
const projects: ProjectLike[] = [
  P('orix-maibara', '米原湖東蓄電所（オリックス・東芝プラント）', '滋賀県', '米原市', 134, 548, 'オリックス'),
  P('kepco-orix-kinokawa', '紀の川蓄電所（オリックス・関西電力）', '和歌山県', '紀の川市', 48, 113, '関西電力・オリックス（共同出資）'),
  P('will-kinokawa', '紀の川蓄電所（ウィル）', '和歌山県', '紀の川市', 1.99, 8.128, 'ウィル（アグリゲーション：RE100電力）'),
  P('renova-tomakomai', '苫小牧蓄電所（レノバ）', '北海道', '苫小牧市', 90, 360, 'レノバ'),
  P('marubeni-ina', '伊那蓄電所（丸紅・パワーエックス・ニシム電子）', '長野県', '伊那市', 2, 8, '丸紅'),
  P('kirishima-bess', '霧島蓄電所', '鹿児島県', '霧島市', 1.99, 8.128, '合同会社霧島蓄電所'),
  P('yonden-matsuyama', '松山蓄電所（四国電力・CHC Japan）', '愛媛県', '松山市', 12, 35.8, '四国電力・CHC Japan（松山みかんエナジー合同会社）'),
  P('osakagas-suita', '千里蓄電所', '大阪府', '吹田市', 11, 23, '大阪ガス他3社'),
  P('banpu-fukushima-bess', '会津若松蓄電所（バンプージャパン）', '福島県', '会津若松市', 26, 109.6, '会津若松バッテリー事業合同会社（バンプージャパン株式会社の出資先）'),
  P('tadasunomori-kani-bess', '岐阜県可児市の系統用蓄電所（糺の森）', '岐阜県', '可児市', 1.999, 6.266, '株式会社糺の森'),
  P('nc-ikeda-yawata-bess', 'NC池田町八幡蓄電所', '岐阜県', '揖斐郡池田町', 1.988, 8.146, '日本蓄電池株式会社'),
  P('nc-ibigawa', 'NC揖斐川町谷汲名札蓄電所', '岐阜県', '揖斐郡揖斐川町', 1.988, 8.146, '合同会社NCパイオニア（リミックスポイント×日本蓄電池）'),
  P('js-tamana-nagasu-bess', '熊本県玉名郡長洲町の系統用蓄電所（J＆S蓄電）', '熊本県', '長洲町', 1.999, 8.4, 'J＆S蓄電合同会社'),
  P('pr-co69153-ibaraki-3', 'ノーバル・パワーC2（ノーバル・ソーラー）', '茨城県', '常総市', 1.927, 4.888, '合同会社ノーバル・ソーラー（ノーバル・ホールディングス）'),
  P('tagawa-130mwh', '田川蓄電所（ヘキサ・エネルギーサービス）', '福岡県', '田川市', 29.97, 130.39, 'ヘキサ・エネルギーサービス合同会社'),
  P('tagawa-ntt-kyuden-bess', '田川蓄電所', '福岡県', '田川市', 1.4, null, 'NTTアノードエナジー／九州電力／三菱商事'),
  P('tsu-bess', '津蓄電所', '三重県', '津市', 2, 8, 'A社'),
];
const slugs = (text: string, limit = 3) => findProjectsByName(text, projects, limit).map((p) => p.slug);

// ───────────────────────── 芯 ─────────────────────────
check('芯: かっこを外す', projectCoreName('米原湖東蓄電所（オリックス・東芝プラント）'), '米原湖東蓄電所');
check('芯: 説明の形は使わない', isMatchableCore(projectCoreName('岐阜県可児市の系統用蓄電所（糺の森）')), false);
check('芯: 説明の形は使わない（長洲町）', isMatchableCore(projectCoreName('熊本県玉名郡長洲町の系統用蓄電所（J＆S蓄電）')), false);
check('芯: 4 文字は使わない', isMatchableCore('津蓄電所'), false);
check('芯: 「の」が入っていても、説明の形でなければ使う', isMatchableCore('でんきの駅富合'), true);
check('芯: 5 文字は使う', isMatchableCore('霧島蓄電所'), true);

// ───────────────────────── 位置 ─────────────────────────
check('別の名前の一部には当てない（JAPEX苫小牧蓄電所）', indexOfCore('JAPEX苫小牧蓄電所で系統用蓄電システムが採用', '苫小牧蓄電所'), -1);
check('別の名前の一部には当てない（三峰川伊那蓄電所）', indexOfCore('丸紅株式会社の「三峰川伊那蓄電所」に納入', '伊那蓄電所'), -1);
check('かぎ括弧の中は当てる', indexOfCore('レノバの「苫小牧蓄電所」が着工', '苫小牧蓄電所'), 5);
check('ひらがなの後ろは当てる', indexOfCore('国内最大級の米原湖東蓄電所で稼働予定', '米原湖東蓄電所'), 6);
check('文の頭は当てる', indexOfCore('千里蓄電所の商業運転開始について', '千里蓄電所'), 0);
check('数字の境目（C2 を C20 に当てない）', indexOfCore('「ノーバル・パワーC20」を開発', 'ノーバル・パワーC2'), -1);
check('数字の境目（C2 は当てる）', indexOfCore('「ノーバル・パワーC2」を開発', 'ノーバル・パワーC2'), 1);

// ───────────────────────── 事業者の名前 ─────────────────────────
check('法人の形を外す', operatorShortName('オリックス株式会社'), 'オリックス');
check('全角の＆はそのまま', operatorShortName('株式会社グリーンエナジー＆カンパニー'), 'グリーンエナジー＆カンパニー');
check('1 社ずつに分ける（他3社）', operatorParts('大阪ガス他3社'), ['大阪ガス']);
check('1 社ずつに分ける（・とかっこ）', operatorParts('関西電力・オリックス（共同出資）'), ['関西電力・オリックス(共同出資)', '関西電力', 'オリックス', '共同出資']);

// ───────────────────────── 名前での照合 ─────────────────────────
check('米原湖東蓄電所', slugs('オリックス、滋賀県米原市「米原湖東蓄電所」（定格出力134MW／定格容量548MWh）の商業運転を12月1日に開始すると発表'), ['orix-maibara']);
check('JAPEX の苫小牧に、レノバの苫小牧を当てない', slugs('JAPEX苫小牧蓄電所で系統用蓄電システムが採用'), []);
check('説明の形の名前は当てない', slugs('TESSグループ、岐阜県可児市の系統用蓄電所で設置工事を受注'), []);
check(
  '2 つ出てくれば、出てくる順',
  slugs('日本蓄電池、岐阜県揖斐郡の「NC池田町八幡蓄電所」と「NC揖斐川町谷汲名札蓄電所」が12月1日に受電開始'),
  ['nc-ikeda-yawata-bess', 'nc-ibigawa'],
);
check('同じ名前が 2 つ: 事業者が分からなければ当てない', slugs('国内初の長期脱炭素電源オークション採択案件「田川蓄電所」竣工式を開催'), []);
check('同じ名前が 2 つ: 事業者が記事にあれば、その 1 つ', slugs('ヘキサ・エネルギーサービス、「田川蓄電所」竣工式を開催'), ['tagawa-130mwh']);
check('同じ名前が 2 つ: 「・」で区切った 1 社でもよい', slugs('オリックスと関西電力の「紀の川蓄電所」が運転開始'), ['kepco-orix-kinokawa']);
check('短い名前: 数字が合えば当てる', slugs('Shizen Connect、四国初の特別高圧系統用蓄電所「松山蓄電所」（12MW/35.8MWh）の制御システムに採用'), ['yonden-matsuyama']);
check('短い名前: 市町村が合えば当てる', slugs('愛媛県松山市の「松山蓄電所」を見学'), ['yonden-matsuyama']);
check('短い名前: 事業者が合えば当てる（他3社）', slugs('大阪ガス国内第1号「千里蓄電所」が商業運転を開始'), ['osakagas-suita']);
check('短い名前: ほかに合うものが無ければ当てない', slugs('日立製作所の系統用蓄電システムを活用した松山蓄電所が運転開始'), []);
check('短い名前: 数字は別の数字の一部に当てない', isCorroborated(projects[6], '松山蓄電所（112MW／135.85MWh）'), false);
check('7 文字以上の名前は、名前だけで当てる', slugs('パワーエックス、「会津若松蓄電所」に系統用蓄電システム40台を納入'), ['banpu-fukushima-bess']);
check('limit', slugs('「NC池田町八幡蓄電所」と「NC揖斐川町谷汲名札蓄電所」', 1), ['nc-ikeda-yawata-bess']);
check('文字が無ければ空', slugs(''), []);

// ───────────────────────── 検索の件数 ─────────────────────────
const rows = projects.map((p) => toListRow(p, () => null));
const orix = searchProjects('オリックス', rows);
check('検索: オリックス（事業者の欄と名前に当たる 2 行）', [orix.count, orix.mw, orix.mwCount], [2, 182, 2]);
check('検索: 一覧の検索と同じ数', orix.count, rows.filter((r) => matchKeyword(r, tokens('オリックス')).hit).length);
const nc = searchProjects('日本蓄電池', rows);
check('検索: 日本蓄電池', [nc.count, Math.round(nc.mw * 1000) / 1000, nc.mwCount], [2, 3.976, 2]);
check('検索: 出力の無い行は合計に入れない', (() => { const s = searchProjects('田川', rows); return [s.count, s.mwCount]; })(), [2, 2]);
check('検索: 当たらなければ 0', searchProjects('存在しない会社', rows).count, 0);
check('検索: 空の語は 0', searchProjects('  ', rows).count, 0);

// ───────────────────────── 枠の中身 ─────────────────────────
const sec = buildNewsProjectSection(
  {
    title: 'オリックス、滋賀県米原市「米原湖東蓄電所」（定格出力134MW／定格容量548MWh）の商業運転を12月1日に開始すると発表',
    lead: 'オリックスは2026年11月24日、滋賀県米原市の蓄電所「米原湖東蓄電所」の商業運転を12月1日から始めると発表した。',
    bodyPlain: 'オリックスは2022年に蓄電所事業へ参入し、「紀の川蓄電所」を運営する。',
    sourceName: 'オリックス株式会社',
    operatorNames: ['オリックス株式会社', '関西電力株式会社'],
  },
  projects,
);
check('枠: 蓄電所は出てくる順（米原湖東 → 紀の川）', sec.cards.map((c) => c.slug), ['orix-maibara', 'kepco-orix-kinokawa']);
check('枠: 蓄電所の中身', sec.cards[0], { slug: 'orix-maibara', name: '米原湖東蓄電所（オリックス・東芝プラント）', place: '滋賀県米原市', outputMw: 134, capacityMwh: 548, status: '稼働中' });
check('枠: 検索は、出した会社 → 本文の事業者（同じ語は 1 回）', sec.searches.map((s) => `${s.q}:${s.count}`), ['オリックス:2', '関西電力:1']);
const sec2 = buildNewsProjectSection({ title: '新出光、熊本県長洲町の「長洲蓄電所」の本格運用を開始', bodyPlain: '', sourceName: '株式会社新出光', linkedSlugs: ['kirishima-bess'] }, projects);
check('枠: これまでの関連プロジェクトだけでも出る（位置が分からなくても）', sec2.cards.map((c) => c.slug), ['kirishima-bess']);
// 2026-12-25 夕の小さな直し: 記事に出てくる順（オリックスの記事で、米沢・由布が先・主題の米原湖東が 3 番目になっていた）
const orixBody = 'オリックスは2022年に蓄電所事業へ参入し、「紀の川蓄電所」を運営するほか、「由布蓄電所」「米沢蓄電所」の開発を進めている。';
const withYufu: ProjectLike[] = [
  ...projects,
  P('mufg-trust-yonezawa-bess', '米沢蓄電所', '山形県', '米沢市', 75, 309, ''),
  P('mufg-trust-yufu-bess', '由布蓄電所', '大分県', '由布市', 70, 280, ''),
];
const sec3 = buildNewsProjectSection(
  {
    title: 'オリックス、滋賀県米原市「米原湖東蓄電所」（定格出力134MW／定格容量548MWh）の商業運転を12月1日に開始すると発表',
    lead: 'オリックスは2026年11月24日、滋賀県米原市の蓄電所「米原湖東蓄電所」の商業運転を12月1日から始めると発表した。',
    bodyPlain: orixBody,
    sourceName: 'オリックス株式会社',
    linkedSlugs: ['mufg-trust-yonezawa-bess', 'mufg-trust-yufu-bess'],
  },
  withYufu,
);
check('枠: 記事に出てくる順（題名の米原湖東 → 本文の紀の川 → 由布。4 つ目の米沢は入らない）', sec3.cards.map((c) => c.slug), ['orix-maibara', 'kepco-orix-kinokawa', 'mufg-trust-yufu-bess']);
check(
  '枠: 位置が分からないものは後ろ',
  buildNewsProjectSection({ title: '「米原湖東蓄電所」の商業運転を開始', bodyPlain: '', linkedSlugs: ['kirishima-bess'] }, projects).cards.map((c) => c.slug),
  ['orix-maibara', 'kirishima-bess'],
);
check('枠: 当たらない会社の検索は出さない', sec2.searches, []);
check('枠: 2 文字の会社の名前では検索しない', buildNewsProjectSection({ title: 'x', bodyPlain: '', sourceName: '株式会社丸紅' }, projects).searches, []);
check('枠: 蓄電所の一覧が空なら空', buildNewsProjectSection({ title: '米原湖東蓄電所', bodyPlain: '', sourceName: 'オリックス株式会社' }, []), { cards: [], searches: [] });
check('枠の上限', [MAX_PROJECT_CARDS, MAX_PROJECT_SEARCHES], [3, 2]);

// ---- 出典での照合（2026-12-27）: 名前が説明の形の行を、同じ発表の記事とつなぐ ----
// 行は 2026-12-27 の本番の /projects のもの（ヘキサの 2 行・三木森HD の 4 行・サイトのトップが出典の行は作ったもの）
const S = (slug: string, name: string, prefecture: string, city: string, sourceUrl: string): ProjectLike => ({
  slug, name, prefecture, city, outputMw: null, capacityMwh: null, operator: '', status: ['計画中'], sourceUrl,
});
const HEXA_PR = 'https://prtimes.jp/main/html/rd/p/000000011.000167879.html';
const MIKI_PR = 'https://prtimes.jp/main/html/rd/p/000000032.000099599.html';
const srcRows: ProjectLike[] = [
  S('hexa-bibai-bess', '北海道美唄市の系統用蓄電所（ヘキサ・エネルギーサービス）', '北海道', '美唄市', HEXA_PR),
  S('hexa-kumamoto-bess', '熊本県熊本市の系統用蓄電所（ヘキサ・エネルギーサービス）', '熊本県', '熊本市', HEXA_PR),
  S('hexa-iga-bess', '三重県伊賀市の系統用蓄電所（ヘキサ・エネルギーサービス）', '三重県', '伊賀市', 'https://www.hexa-es.com/ja/projects'),
  S('mikimori-ise', '三重県伊勢市蓄電所（三木森HD）', '三重県', '伊勢市', MIKI_PR),
  S('mikimori-yame', '福岡県八女市蓄電所（三木森HD）', '福岡県', '八女市', MIKI_PR),
  S('mikimori-otawara', '栃木県大田原市蓄電所（三木森HD）', '栃木県', '大田原市', MIKI_PR),
  S('mikimori-hachioji', '東京都八王子市蓄電所（三木森HD）', '東京都', '八王子市', MIKI_PR),
  S('top-only', 'サイトのトップが出典の行', '東京都', '千代田区', 'https://www.example.co.jp/'),
  S('query-12', '? でページが決まるサイトの行', '東京都', '港区', 'https://www.example.co.jp/news/detail.php?id=12'),
];
check('出典: http・prtimes.com・# と末尾の / をそろえる', normalizeSourceUrl('http://PRTIMES.com/main/html/rd/p/000000011.000167879.html/#top'), HEXA_PR);
check('出典: ? より後ろは落とさない', normalizeSourceUrl('https://www.example.co.jp/news/detail.php?id=12'), 'https://www.example.co.jp/news/detail.php?id=12');
check('出典: サイトのトップは使わない', [normalizeSourceUrl('https://www.example.co.jp/'), normalizeSourceUrl('https://www.example.co.jp'), normalizeSourceUrl(''), normalizeSourceUrl('prtimes.jp/x')], ['', '', '', '']);
const hexaText = 'オーロラ・エナジー・リサーチ、ヘキサ・エネルギーサービスの熊本県熊本市・北海道美唄市の系統用蓄電池事業2案件（合計90MW）の経済性評価を支援';
check('出典: 同じ発表の 2 行（市町村が記事に出てくる順）', findProjectsBySource(HEXA_PR, hexaText, srcRows, 3).map((p) => p.slug), ['hexa-kumamoto-bess', 'hexa-bibai-bess']);
check('出典: .com の URL の記事でも当たる', findProjectsBySource('https://prtimes.com/main/html/rd/p/000000011.000167879.html', '', srcRows, 3).map((p) => p.slug), ['hexa-bibai-bess', 'hexa-kumamoto-bess']);
check('出典: 行が多いときは、市町村が記事に出てくる行を先に・3 件まで', findProjectsBySource(MIKI_PR, '三木森HD、東京都八王子市ほか10案件の系統用蓄電所を順次運転開始へ', srcRows, 3).map((p) => p.slug), ['mikimori-hachioji', 'mikimori-ise', 'mikimori-yame']);
check('出典: 別の出典の記事には当てない', findProjectsBySource('https://prtimes.jp/main/html/rd/p/000000010.000167879.html', hexaText, srcRows, 3), []);
check('出典: サイトのトップが出典の行は当てない', findProjectsBySource('https://www.example.co.jp/', '', srcRows, 3), []);
check('出典: ? の違うページには当てない', findProjectsBySource('https://www.example.co.jp/news/detail.php?id=13', '', srcRows, 3), []);
check('出典: 出典の無い記事は空', [findProjectsBySource('', hexaText, srcRows, 3), findProjectsBySource(undefined, hexaText, srcRows, 3)], [[], []]);
const secSrc = buildNewsProjectSection({ title: hexaText, bodyPlain: '', sourceName: 'Aurora Energy Research', sourceUrl: HEXA_PR }, srcRows);
check('枠: 名前が説明の形の行も、同じ出典なら出る', secSrc.cards.map((c) => c.slug), ['hexa-kumamoto-bess', 'hexa-bibai-bess']);
check('枠: 出典の無い記事では、名前が説明の形の行は出ない（これまでどおり）', buildNewsProjectSection({ title: hexaText, bodyPlain: '' }, srcRows).cards, []);
// 出典で当たった行が先頭・名前で当たった行はその後ろ・同じ行は 1 回だけ
const MIX_URL = 'https://www.example.co.jp/news/maibara-koto.html';
const mixRows: ProjectLike[] = projects.map((p) => (p.slug === 'orix-maibara' ? { ...p, sourceUrl: MIX_URL } : p));
const secMix = buildNewsProjectSection({ title: '霧島蓄電所に続き、「米原湖東蓄電所」の商業運転を開始', bodyPlain: '', sourceUrl: MIX_URL }, mixRows);
check('枠: 出典で当たった行が先頭（記事では後ろに出てくる名前でも）・名前で当たった行はその後ろ・同じ行は 1 回だけ', secMix.cards.map((c) => c.slug), ['orix-maibara', 'kirishima-bess']);

// ---- 「○○郡△△町」の行（2026-12-28）: 記事に「△△町」だけで出てくる行も、出てくる順に入れる ----
check('市町村の形: 郡を外した形も返す', [cityForms('三養基郡みやき町'), cityForms('高市郡高取町'), cityForms('球磨郡球磨村')], [['三養基郡みやき町', 'みやき町'], ['高市郡高取町', '高取町'], ['球磨郡球磨村', '球磨村']]);
check('市町村の形: 市の名前の中の「郡」は外さない', [cityForms('大和郡山市'), cityForms('郡山市'), cityForms('小郡市'), cityForms('蒲郡市'), cityForms('郡上市')], [['大和郡山市'], ['郡山市'], ['小郡市'], ['蒲郡市'], ['郡上市']]);
check('市町村の形: 空・1 文字は使わない', [cityForms(''), cityForms(undefined), cityForms('市')], [[], [], []]);
const BLUE_PR = 'https://prtimes.jp/main/html/rd/p/000000001.000000001.html';
const gunRows: ProjectLike[] = [
  S('bluesky-himeji', '兵庫県姫路市蓄電所', '兵庫県', '姫路市', BLUE_PR),
  S('bluesky-osaki', '宮城県大崎市蓄電所', '宮城県', '大崎市', BLUE_PR),
  S('bluesky-nakatsu', '大分県中津市蓄電所', '大分県', '中津市', BLUE_PR),
  S('bluesky-miyaki', '佐賀県みやき町蓄電所', '佐賀県', '三養基郡みやき町', BLUE_PR),
];
check('出典: 郡を外した町の名前でも、記事に出てくる順に入る', findProjectsBySource(BLUE_PR, '佐賀県みやき町、兵庫県姫路市、宮城県大崎市、大分県中津市の4カ所', gunRows, 3).map((p) => p.slug), ['bluesky-miyaki', 'bluesky-himeji', 'bluesky-osaki']);
check('出典: 郡つきで出てくる記事でも同じ', findProjectsBySource(BLUE_PR, '佐賀県三養基郡みやき町と兵庫県姫路市', gunRows, 2).map((p) => p.slug), ['bluesky-miyaki', 'bluesky-himeji']);
check('出典: 町の名前が記事に無ければ、これまでどおり後ろ', findProjectsBySource(BLUE_PR, '兵庫県姫路市ほか', gunRows, 4).map((p) => p.slug), ['bluesky-himeji', 'bluesky-osaki', 'bluesky-nakatsu', 'bluesky-miyaki']);

if (ng > 0) {
  console.log(`${TAG} 失敗 ${ng} 件（${n} 件中）`);
  process.exit(1);
}
console.log(`${TAG} OK（${n} 件）`);

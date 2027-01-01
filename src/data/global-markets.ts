/**
 * 海外5市場 (米国/EU/中国/インド/豪州) 蓄電池市場データ
 *
 * 2026-12-31 の半期更新から:
 *   - 各国の規制当局・系統運用者・政府統計・業界団体・当事者の公表資料で確かめた数字だけを載せる（出典は sources。ページの下に出す）。
 *   - 「累積」は、国ごとに時点・範囲・単位が違う。同じ物差しの統計が無いので、足し算・倍率・年率はしない
 *     （以前の marketSizeGWh2025・marketSizeGWh2030・cagr は、裏づけの資料が無い推計だったので外した）。
 *   - 確かめられない数字は書かない（価格の推計・「日本の約◯倍」など）。
 */

export type CountryKey = 'us' | 'eu' | 'cn' | 'in' | 'au';

/** 半期更新の本文を本番に出した日（JST）。JSON-LD の dateModified とページの注記に使う */
export const GLOBAL_MARKETS_UPDATED_ON = '2027-01-01';
/** ページの注記に出す時点 */
export const GLOBAL_MARKETS_AS_OF = '2026年12月末';

export interface MarketFigure {
  value: string; // 画面に出す値（単位つき）
  note: string; // 時点・範囲・公表元
}

export interface MarketSource {
  publisher: string;
  name: string;
  date: string; // 公表日（分かるところまで）
  url: string;
}

export interface CountryMarket {
  key: CountryKey;
  name: string; // 日本語名
  nameEn: string;
  flag: string; // 絵文字
  cumulative: MarketFigure; // 累積の導入量（時点・範囲は国ごとに違う）
  outlook: MarketFigure; // 先の見通し・目標
  topPolicies: string[]; // 主要政策
  keyPlayers: string[]; // 主要プレイヤー 5-10件
  priceTrend: string; // 価格・収入の動き
  japanComparison: string; // 日本市場との比較
  notes: string;
  overview: string; // 200字程度
  highlights: string[]; // 3-6 件、箇条書き
  sources: MarketSource[]; // 出典（ページの下にリンクで出す）
}

export const GLOBAL_MARKETS: Record<CountryKey, CountryMarket> = {
  us: {
    key: 'us',
    name: '米国',
    nameEn: 'United States',
    flag: '🇺🇸',
    cumulative: { value: '200GWh超', note: '2026年11月の公表で「200GWhを超えた」。家庭用なども含む（SEIA・Benchmark）' },
    outlook: { value: '708GWh', note: '2030年の累積の予測（SEIA・Benchmark、2026年11月）' },
    topPolicies: [
      '投資税額控除（48E）— 蓄電池は2033年末までに着工すれば満額の対象（2025年成立の OBBBA）。控除率は基本6%、賃金などの要件を満たすと30%',
      'FEOC/PFE（懸念外国主体）規制 — 蓄電池の資材コスト比率（MACR）の下限は、2026年の着工分が55%、2027年が60%、2028年が65%、2029年が70%、2030年以降が75%',
      'FERC Order 841/2222 — 蓄電池・分散リソースが卸電力市場に参加するための枠組み（継続）',
    ],
    keyPlayers: [
      'Tesla (Megapack)',
      'Fluence (Siemens × AES)',
      'Wärtsilä (フィンランド系)',
      'FlexGen (2025年に、破産手続中の Powin の主な事業と知的財産を取得)',
      'LG Energy Solution (韓国、米国工場展開)',
      'CATL (中国、FEOC規制の影響を受ける)',
      'NextEra Energy (デベロッパー)',
      'AES Clean Energy',
    ],
    priceTrend: '機器の価格は、一次資料で確かめられた統計が無いため、数字を載せていません。供給の側では、米国内のセルの製造能力が92.4GWhになりました（SEIA・Benchmark、2026年11月）。',
    japanComparison: '統計の範囲が違うため、規模の倍率は示していません。制度では、FERC Order 841 が卸電力市場に蓄電池の参加の枠組みを求めた点が、日本の市場の設計と比べやすいところです。税額控除に「どこの国の部材か」の要件が付いている点は、日本の補助金との違いです。',
    notes: '「200GWh超」は家庭用などを含む累積（GWh）、EIA の「約52GW」は系統用の出力（GW）で、範囲と単位が違います。',
    overview: '米国は2026年1〜9月に48.3GWhの蓄電池を導入し、累積は200GWhを超えました（SEIA・Benchmark）。系統用の出力は、2025年末の43.6GWから2026年6月末に約52GWへ増えています（米国エネルギー情報局＝EIA）。税額控除は2033年末までの着工分が満額の対象ですが、懸念外国主体（FEOC）の規制の下限は着工の年ごとに上がり、2027年の着工分は60%です。',
    highlights: [
      '2026年1〜9月の導入は48.3GWh、7〜9月は14.3GWh（うち系統用12.2GWh）（SEIA・Benchmark）',
      '系統用の出力は2026年6月末に約52GW。2026年の後半に14GW、2027年に26GWの運転開始が計画されている（EIA、2026年8月）',
      'FEOC規制の資材コスト比率の下限は、2026年の着工分の55%から、2027年の着工分は60%に上がる',
      '蓄電池の税額控除は2033年末までの着工分が満額の対象',
      '2030年の累積の予測は708GWh（SEIA・Benchmark）',
    ],
    sources: [
      { publisher: 'SEIA（米国太陽エネルギー産業協会）', name: 'REPORT: U.S. Exceeds 200 GWh of Energy Storage Capacity Installed to Date', date: '2026年11月17日', url: 'https://seia.org/news/u-s-exceeds-200-gwh-of-energy-storage-capacity/' },
      { publisher: '米国エネルギー情報局（EIA）', name: 'Battery storage capacity averaged 70% growth over the last three years', date: '2026年8月7日', url: 'https://www.eia.gov/todayinenergy/detail.php?id=67925' },
      { publisher: '米国下院 法令集', name: '26 U.S.C. § 7701(a)(52)（資材コスト比率の下限）', date: '2026年12月に確認', url: 'https://uscode.house.gov/us/usc/119-124/t26/s7701/' },
      { publisher: '米国下院 法令集', name: '26 U.S.C. § 48E（投資税額控除）', date: '2026年12月に確認', url: 'https://uscode.house.gov/us/usc/119-134/t26/s48E/' },
      { publisher: '米国議会調査局（CRS）', name: 'R48611（OBBBA の税制の解説。蓄電池の税額控除の期限）', date: '2026年12月に確認', url: 'https://www.congress.gov/crs_external_products/R/HTML/R48611.web.html' },
      { publisher: 'FlexGen', name: 'FlexGen Expands Global Battery Energy Storage Leadership with Court Approval of Powin Assets Acquisition', date: '2025年8月6日', url: 'https://www.flexgen.com/resource/press-release/flexgen-expands-global-battery-energy-storage-leadership-court-approval-powin-assets-acquisition' },
    ],
  },
  eu: {
    key: 'eu',
    name: 'EU',
    nameEn: 'European Union',
    flag: '🇪🇺',
    cumulative: { value: '77.3GWh', note: '2025年末・EU27か国（SolarPower Europe）' },
    outlook: { value: '約470GWh', note: '2030年・EU27か国の累積の予測（SolarPower Europe、2026年6月）' },
    topPolicies: [
      'イタリア MACSE（蓄電容量の調達の入札・Terna 運営）— 第1回（2025年9月30日）は2028年向けに10GWh、第2回（2026年11月24日）は2029年向けに16GWhを落札',
      'イタリア 容量市場 — 2026年12月21・22日の入札（2028年向け）で、蓄電池が定格12GWを落札',
      'ドイツ 新しい系統利用料（AgNes）— 2026年12月23日公表。蓄電池は2029年1月から容量に応じた料金を払う。2026年12月31日までの投資の最終決定などが、いまの免除を続ける条件',
      '英国（EUの外）長時間蓄電の cap and floor（収入の上限と下限を決めて支える制度）— 2026年12月4日、第1回の16件・7.65GWを承認（リチウムイオン電池・揚水など）',
      'EU ネットゼロ産業法 — ネットゼロ技術の全体で、2030年までに年間の導入に必要な量の40%以上を域内で造れるようにする目安（蓄電池だけの目標ではない）',
    ],
    keyPlayers: [
      'Wärtsilä (フィンランド)',
      'Siemens Energy (BESS + Power-to-X)',
      'Saft (TotalEnergies傘下、フランス)',
      'Fluence (ドイツ拠点で欧州展開)',
      'CATL Hungary (中国系、欧州製造拠点)',
      'BYD (中国系、欧州市場参入)',
      'Engie (フランス、デベロッパー)',
      'Enel (イタリア)',
    ],
    priceTrend: 'イタリアMACSEの落札価格の加重平均は、第1回の12,959ユーロ/MWh・年から、第2回は11,382ユーロ/MWh・年へ12%下がりました。第2回の応札は約43GWhで、募集の3倍近くです。機器の価格は、一次資料で確かめられた統計が無いため、数字を載せていません。',
    japanComparison: '統計の範囲が違うため、規模の倍率は示していません。イタリアのMACSEや英国の cap and floor は、国や系統運用者が長い期間の収入を支える仕組みで、日本の長期脱炭素電源オークションと比べやすい先行事例です。',
    notes: 'SolarPower Europe の数字は、EU27か国と「欧州全体」（英国・ウクライナなどを含む）の2とおりがあります。英国の動きは、EUの外ですがこのページにまとめています。',
    overview: 'EU27か国は2025年に27.1GWhの蓄電池を導入し、累積は77.3GWhになりました。英国などを含む欧州全体では36GWhを導入し、累積は100GWhを超えています（SolarPower Europe）。2026年後半は、イタリアの蓄電容量の第2回入札（16GWh）、英国の長時間蓄電16件の承認、ドイツの新しい系統利用料の決定が続きました。',
    highlights: [
      'EU27か国の2025年の導入は27.1GWh（前年比45%増）、累積は77.3GWh（SolarPower Europe）',
      '欧州全体の2025年の導入は36GWh（前年比48%増）。2026年は50GWhを超える見込み。上位5か国はドイツ・英国・イタリア・ウクライナ・ブルガリア（SolarPower Europe）',
      'イタリアMACSEの第2回入札は、16GWhの募集を全量落札。加重平均11,382ユーロ/MWh・年（2026年11月24日、Terna）',
      'ドイツは2029年1月から、蓄電池も容量に応じた系統利用料を払う。使った電力量に応じた料金は取らない（2026年12月23日、連邦ネットワーク庁）',
      '英国は長時間蓄電16件・7.65GWを承認（2026年12月4日、Ofgem）。一方、稼働中と接続待ちの蓄電池は約90GWで、2035年に必要とされる約29GWを大きく上回る（2026年9月17日、Ofgem）',
    ],
    sources: [
      { publisher: 'SolarPower Europe', name: 'New report: EU installs 27.1 GWh of new batteries in 2025 as utility-scale storage drives record growth', date: '2026年1月28日', url: 'https://www.solarpowereurope.org/press-releases/new-report-eu-installs-27-1-g-wh-of-new-batteries-in-2025-as-utility-scale-storage-drives-record-growth' },
      { publisher: 'SolarPower Europe', name: 'New report: European battery storage surges in 2025 as utility-scale drives next growth phase', date: '2026年6月23日', url: 'https://www.solarpowereurope.org/press-releases/new-report-european-battery-storage-surges-in-2025-as-utility-scale-drives-next-growth-phase' },
      { publisher: 'Terna（イタリアの送電会社）', name: 'Terna completes second MACSE auction: 16 GWh of energy storage capacity awarded', date: '2026年11月24日', url: 'https://www.terna.it/en/media/press-releases/detail/completed-second-macse-auction' },
      { publisher: 'Terna（イタリアの送電会社）', name: 'Terna, conclusa la prima asta MACSE: assegnati 10 GWh di capacità di accumulo di energia', date: '2025年10月1日', url: 'https://www.terna.it/it/media/comunicati-stampa/dettaglio/conclusa-prima-asta-macse' },
      { publisher: 'Terna（イタリアの送電会社）', name: 'Terna: assegnati 44 GW nell’asta del Capacity Market per il 2028', date: '2026年12月22日', url: 'https://www.terna.it/it/media/comunicati-stampa/dettaglio/esiti-asta-2028-capacity-market' },
      { publisher: 'ドイツ連邦ネットワーク庁（Bundesnetzagentur）', name: 'Bundesnetzagentur legt die Allgemeine Netzentgeltsystematik Strom („AgNes“) fest', date: '2026年12月23日', url: 'https://bundesnetzagentur.de/SharedDocs/Pressemitteilungen/DE/2026/20261223_Agnes.html' },
      { publisher: 'Ofgem（英国のガス・電力市場の規制機関）', name: 'Ofgem gives green light to first wave of long duration electricity storage projects', date: '2026年12月4日', url: 'https://www.ofgem.gov.uk/press-release/ofgem-gives-green-light-first-wave-long-duration-electricity-storage-projects' },
      { publisher: 'Ofgem（英国のガス・電力市場の規制機関）', name: 'Ofgem moves to free up grid capacity by tackling excess battery projects', date: '2026年9月17日', url: 'https://www.ofgem.gov.uk/press-release/ofgem-moves-free-grid-capacity-tackling-excess-battery-projects' },
      { publisher: 'EUR-Lex', name: 'Regulation (EU) 2024/1735（ネットゼロ産業法）', date: '2024年6月13日', url: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32024R1735' },
    ],
  },
  cn: {
    key: 'cn',
    name: '中国',
    nameEn: 'China',
    flag: '🇨🇳',
    cumulative: { value: '435GWh（167GW）', note: '2026年9月末・揚水を除く新型エネルギー貯蔵（国家能源局）' },
    outlook: { value: '300GW', note: '2030年の政府の目標。平均の放電時間は3時間ほど（国家発展改革委員会・国家能源局、2026年11月）' },
    topPolicies: [
      '「第15次五か年計画」新型エネルギー貯蔵の実施方案（2026年11月公表）— 2030年に300GW・平均3時間ほど。規模を広げる段階から、市場で動く段階へ進める',
      '発電側の容量電価の仕組みの通知（2026年1月、114号）— 系統側の独立した蓄電所に、各地が容量電価を出せる。水準は、地元の石炭火力の容量電価に、放電時間などに応じた比率（上限1）を掛けて決める',
      '136号文（2025年2月）— 再エネへの蓄電池の設置を、認可や系統接続の条件にすることをやめ、市場での取引へ',
    ],
    keyPlayers: [
      'CATL (寧徳時代、セルメーカー)',
      'BYD (自社EPC + システム)',
      'EVE Energy (セル + システム)',
      'Sungrow (PCS + システム)',
      'Hithium (海辰、セル)',
      'Trina Solar (太陽光、蓄電池参入)',
      'JinkoSolar (蓄電池参入)',
      'HiNa Battery (ナトリウムイオン)',
    ],
    priceTrend: '機器の価格は、一次資料で確かめられた統計が無いため、数字を載せていません。収入の側では、系統側の独立した蓄電所に容量電価を出す仕組みが2026年1月にでき、電力量・調整力の市場の収入と組み合わせる形へ移っています。',
    japanComparison: '統計の範囲が違うため、規模の倍率は示していません。容量電価を放電時間の長さで調整する考え方は、日本の容量市場で、蓄電池の評価が運転を続けられる時間で変わる点と比べやすいところです。',
    notes: '国家能源局の「新型エネルギー貯蔵」は、揚水を除く貯蔵の全体で、リチウムイオン電池のほか圧縮空気なども含みます（2025年末の出力の96.1%がリチウムイオン電池）。',
    overview: '中国の新型エネルギー貯蔵（揚水を除く）は、2025年末の136GW・351GWhから、2026年9月末に167GW・435GWhへ増えました（国家能源局）。2026年1月に、系統側の独立した蓄電所へ容量電価を出す仕組みができ、11月には、2030年に300GW・平均3時間ほどという目標を置いた実施方案が公表されました。',
    highlights: [
      '2026年9月末の累積は167GW・435GWh（前年同期比63%増）。平均の放電時間は2.61時間（国家能源局）',
      '2026年1〜9月の増加は約31GW・84GWh（公表された2025年末と2026年9月末の差から当サイトが計算）',
      '2030年の目標は300GW・平均3時間ほど。うち系統側の独立した蓄電所は約140GW（2026年11月の実施方案）',
      '系統側の独立した蓄電所への容量電価の仕組みができた（2026年1月の通知）',
      '2025年末の出力の96.1%がリチウムイオン電池（国家能源局）',
    ],
    sources: [
      { publisher: '国家能源局', name: '国家能源局新闻发布会文字实录', date: '2026年10月30日', url: 'https://www.nea.gov.cn/20261030/dd2b15f04b92441aa59f839a1a3413ba/c.html' },
      { publisher: '国家能源局', name: '国家能源局有关负责同志就《“十五五”新型储能实施方案》答记者问', date: '2026年11月13日', url: 'https://www.nea.gov.cn/20261113/6a2b2141529448ddb8650df1784abe73/c.html' },
      { publisher: '国家発展改革委員会・国家能源局', name: '关于完善发电侧容量电价机制的通知（发改价格〔2026〕114号）', date: '2026年1月27日', url: 'https://www.gov.cn/zhengce/zhengceku/202601/content_7056676.htm' },
      { publisher: '国家能源局', name: '国家能源局举行新闻发布会介绍2025年新型储能发展情况', date: '2026年1月30日', url: 'https://www.nea.gov.cn/20260130/50f657ce87f848e1a9a1861d1fd9aa23/c.html' },
      { publisher: '国家発展改革委員会・国家能源局', name: '关于深化新能源上网电价市场化改革 促进新能源高质量发展的通知（发改价格〔2025〕136号）', date: '2025年2月9日', url: 'https://www.ndrc.gov.cn/xxgk/zcfb/tz/202502/t20250209_1396066.html' },
    ],
  },
  in: {
    key: 'in',
    name: 'インド',
    nameEn: 'India',
    flag: '🇮🇳',
    cumulative: { value: '10GWh超', note: '2026年12月。アダニ社のカブダ1か所だけで10.14GWh（同社の発表）。国全体の公表値は、2026年3月の798MWhまで確認' },
    outlook: { value: '41.65GW', note: '2029〜30年度に必要な蓄電池の見込み（中央電力庁の推計・インド政府、2026年12月）' },
    topPolicies: [
      '新しいVGF（採算の不足を補う補助）— 2026年11月4日に内閣が承認。₹14,500 crore（約1,450億ルピー）で92GWh（蓄電池30GWh・揚水60GWh・新しい技術2GWh）。蓄電池は国産の比率40%以上が条件',
      'VGF 第1弾（2023年9月承認・約13.22GWh・₹3,760 crore）と第2弾（2025年6月承認・30GWh・₹5,400 crore）— 合わせて約44GWhのうち、運転を始めたのは約1GWh（2026年12月、電力省）',
      'PLI（生産に応じた補助）— 国内のセル製造を支援（継続）',
    ],
    keyPlayers: [
      'Reliance Industries (Reliance New Energy)',
      'Adani Group (Adani Green Energy、カブダで10.14GWhが稼働)',
      'Tata Power (再エネ + BESS)',
      'JSW Energy',
      'ReNew (再エネ)',
      'Greenko (再エネ + 揚水)',
      'Exide Industries (セル)',
      'Amara Raja (セル)',
    ],
    priceTrend: '入札の価格は、一次資料で確かめられた統計が無いため、数字を載せていません。',
    japanComparison: '統計の範囲が違うため、規模の倍率は示していません。インドは、国や州の機関の入札と、採算の不足を補う補助（VGF）で導入を進めています。日本の蓄電所は、需給調整市場・容量市場・卸電力市場の収入を組み合わせる形が中心で、しくみが大きく違います。',
    notes: 'インドの会計年度は4月から翌年3月までです。₹1 crore は1,000万ルピーです。',
    overview: 'インドでは2026年に、大型の蓄電池の運転開始が進みました。アダニ・グリーン・エナジーは12月8日、グジャラート州カブダの蓄電池が10.14GWhになったと発表し、国内の稼働中の蓄電池の半分近くにあたるとしています。政府は11月4日、92GWhの蓄電設備（うち蓄電池30GWh）を対象にする新しい補助（VGF、₹14,500 crore）を承認しました。',
    highlights: [
      '2026年11月4日に内閣が新しいVGFを承認（₹14,500 crore・92GWh、うち蓄電池30GWh。2026〜27年度から2030〜31年度）',
      'アダニ社のカブダの蓄電池は、2026年9月の6.63GWhから12月に10.14GWhへ（同社の発表）',
      'これまでのVGF 2回分は約44GWhが目標で、運転を始めたのは約1GWh（2026年12月21日、電力省）',
      '2029〜30年度に必要な蓄電池は41.65GWと見込まれている（中央電力庁の推計）',
    ],
    sources: [
      { publisher: 'インド政府 Press Information Bureau（電力省）', name: 'Cabinet approves Rs.14,500 crore Viability Gap Funding Scheme for development of 92 GWh Grid-Scale Energy Storage Systems', date: '2026年11月4日', url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2332486&lang=1&reg=3' },
      { publisher: 'インド政府 Press Information Bureau（電力省）', name: 'YEAR END REVIEW, 2026- Ministry of Power', date: '2026年12月21日', url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2352234&reg=3&lang=1' },
      { publisher: 'インド政府 Press Information Bureau', name: 'India’s Clean Energy Manufacturing: Strengthening the Domestic Supply Chain', date: '2026年12月4日', url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2345540&reg=48&lang=2' },
      { publisher: 'インド政府 Press Information Bureau（電力省）', name: 'DEVELOPMENT OF BATTERY ENERGY STORAGE SYSTEMS', date: '2026年3月30日', url: 'https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=2246898&reg=48&lang=2' },
      { publisher: 'Adani Green Energy', name: 'Adani Green Energy Crosses 10 GWh Battery Storage at Khavda, a Global First', date: '2026年12月8日', url: 'https://www.adanigreenenergy.com/newsroom/media-releases/adani-green-energy-crosses-10-gwh-battery-storage-at-khavda-a-global-first' },
    ],
  },
  au: {
    key: 'au',
    name: '豪州',
    nameEn: 'Australia',
    flag: '🇦🇺',
    cumulative: { value: '23GWh超（10GW超）', note: '2026年9月末・東部と南部の電力市場（NEM）の系統用。試運転中を含む（AEMO）' },
    outlook: { value: '35GW＋5GW', note: '2050年に NEM で必要な蓄電。短・中時間（4〜12時間）が35GW、長時間（新しい揚水）が5GW（AEMO 2026 ISP）' },
    topPolicies: [
      'CIS（容量投資スキーム）— 第8回入札（2026年6月24日公表）で、蓄電池15件・計16.1GWhを選定',
      'AEMO 2026 ISP（2026年6月25日公表）— 2050年までに、短・中時間（4〜12時間）の蓄電35GWと、長時間の蓄電（新しい揚水）5GWが必要',
      'NEM・FCAS（周波数を保つ調整力）市場 — 系統用の蓄電池の収入は、調整力から電力の値差へ移った（下の「価格動向」）',
    ],
    keyPlayers: [
      'Tesla (Hornsdale 等)',
      'Neoen (フランス系デベロッパー、Hornsdale所有)',
      'AGL Energy / Origin Energy (発電事業者、石炭火力の跡地で BESS を建設)',
      'Ampyr Energy (CIS第8回で4件)',
      'Potentia Energy (CIS第8回で3件)',
      'Edify Energy (CIS第8回で2件)',
      'Akaysha Energy / Eku Energy (CIS第8回)',
      'Genex Power (揚水+太陽光+BESS)',
    ],
    priceTrend: 'NEM の系統用蓄電池の2026年7〜9月期の純収入は約9,090万豪ドルで、前年の同じ期より2,100万豪ドル減りました（AEMO の推計）。調整力（FCAS）の収入は210万豪ドルと96%減り、収入に占める割合は2.3%です。残りは電力の値差の取引で、充電と放電の価格差の平均は、1MWhあたり123豪ドルから59豪ドルに縮みました。機器の価格は、一次資料で確かめられた統計が無いため、数字を載せていません。',
    japanComparison: '統計の範囲が違うため、規模の倍率は示していません。豪州では、蓄電池が増えるにつれて調整力の市場の収入が細り、値差の取引も利幅が縮みました。日本でも需給調整市場の上限価格の引き下げが続いており、1つの市場の収入に頼らない計画を考えるときの先行例になります（編集部の見方）。',
    notes: '「23GWh超」は NEM の数字で、西オーストラリア州の市場（WEM）は含みません。',
    overview: '豪州の東部と南部の電力市場（NEM）では、系統用の蓄電池が2026年9月末に10GW・23GWhを超えました（試運転中を含む・AEMO）。7〜9月期の放電は平均680MWで前年の3倍を超え、夕方のピークの供給の8.0%を担って、初めてガス火力（5.1%）を上回りました。一方で、調整力の市場の収入は大きく減り、充放電の価格差も縮んでいます。',
    highlights: [
      'NEM の系統用蓄電池は2026年9月末に10GW・23GWh超（試運転中を含む・AEMO）',
      '夕方のピークの供給に占める割合は8.0%。四半期として初めてガス火力（5.1%）を上回った（2026年7〜9月期・AEMO）',
      '収入に占める調整力（FCAS）の割合は2.3%まで下がった（前年の同じ期は約48%）',
      'CIS の第8回入札で、蓄電池15件・計16.1GWhを選定（2026年6月24日）',
      'AEMO 2026 ISP は、2050年までに短・中時間35GWと長時間（新しい揚水）5GWの蓄電が必要とした（2026年6月25日）',
    ],
    sources: [
      { publisher: 'AEMO（豪州の電力市場の運営者）', name: 'Quarterly Energy Dynamics Q3 2026', date: '2026年7〜9月期の報告', url: 'https://www.aemo.com.au/-/media/files/major-publications/qed/2026/qed-q3-2026.pdf?rev=921852e545444c2aa215f847859bc8e0&sc_lang=en' },
      { publisher: 'AEMO（豪州の電力市場の運営者）', name: '2026 Integrated System Plan', date: '2026年6月25日', url: 'https://www.aemo.com.au/energy-systems/major-publications/integrated-system-plan-isp' },
      { publisher: 'ASL（CIS の入札の運営者）', name: 'CIS Tender 8 – NEM Dispatchable Capacity', date: '2026年6月24日', url: 'https://asl.org.au/tenders/cis-tender-8-nem-dispatchable' },
    ],
  },
};

export const COUNTRY_ORDER: CountryKey[] = ['us', 'eu', 'cn', 'in', 'au'];

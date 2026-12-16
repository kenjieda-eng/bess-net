/**
 * src/lib/grid-refresh-log.ts — 各社データ再取込の「変化サマリ」記録
 *
 * 依頼BK（2026-08-16）: 空き容量の増減は投資判断に直結するため、取込ごとの要約を
 * /tracker/grid に残して埋もれさせない。数値は取込時の dry-run 差分レポート
 * （reports/grid-{area}-dryrun-*.md）の実測値をそのまま転記する（推測値を書かない）。
 *
 * 追記のみ。過去分は書き換えない（後から見て「いつ何が変わったか」を辿れるようにする）。
 * 例外（2026-11-17・小さな直し便その2）: 同日 ed45ca9 で足した関西・東京の行の言い回しの誤りを、足した当日に直した
 * （新綾部 2 件に電圧を添えた・関西の注記を算出の範囲どおりに・東京の注記から内部作業の括弧書きを外した）。数は変えていない。
 */

export type GridRefreshEntry = {
  /** 取込日（当サイトが反映した日・YYYY-MM-DD） */
  importedOn: string;
  areaJp: string;
  areaSlug: string;
  operator: string;
  /** 各社の公表版（表示用の文字列） */
  publishedVersion: string;
  /** 対象件数 */
  total: number;
  /** 空き容量が減った件数（うちゼロ化） */
  decreased: number;
  zeroed: number;
  /** 空き容量が増えた件数 */
  increased: number;
  /** 値が変わったレコード数 */
  changed: number;
  /** 設備の増減 */
  added: number;
  removed: number;
  /** 減少の代表例（上位） */
  topDecreases: Array<{ name: string; prefecture: string; from: number; to: number }>;
  /** 補足（未算定の現値維持など） */
  note?: string;
  /** 差分レポートのパス（リポジトリ内） */
  report?: string;
};

export const GRID_REFRESH_LOG: readonly GridRefreshEntry[] = [
  // BZ 北海道 本実行便（2026-12-16・その 2）: 数値は reports/grid-hokkaido-2026-12-16b.md (2)（書いた計画の実数・GET 全件照合で不一致 0）。
  // changed は数値 7 欄・N-1 が変わった 79 件・西中川の電圧 1 件・出力制御 9 件・対象設備 2 欄が変わったもの（上位系の半角の空白だけの
  // 違い 32 件は数えない＝EDAさん 12/16 の裁定。その 32 件のうち 26 件はほかに画面の値の変化が無い）の和で 146 件（空白だけを入れると 172）。
  // topDecreases は空き容量の減り幅の大きい順に 5 件（同じ幅は slug の順・−2 MW が 10 件）。
  {
    importedOn: '2026-12-16',
    areaJp: '北海道',
    areaSlug: 'hokkaido',
    operator: '北海道電力ネットワーク',
    publishedVersion: '2026年11月30日更新版ほか（25系統・版7種）',
    total: 459,
    decreased: 33,
    zeroed: 2,
    increased: 20,
    changed: 146,
    added: 0,
    removed: 0,
    topDecreases: [
      { name: '日の出変電所', prefecture: '北海道', from: 14, to: 6 },
      { name: '小清水変電所', prefecture: '北海道', from: 7, to: 3 },
      { name: '羽幌変電所', prefecture: '北海道', from: 5, to: 2 },
      { name: '声問変電所', prefecture: '北海道', from: 15, to: 13 },
      { name: '猿払変電所', prefecture: '北海道', from: 6, to: 4 },
    ],
    note: '西中川は公表の二次電圧が66kVから100kVに変わった（設備は同一・URLは維持）。'
      + '柏原は公表のNo.が14から16に変わった（URLは維持）。'
      + '出力制御の可能性と対象設備は公表どおりにした（訂正履歴に記録）。N-1電制の未算定8件は現値維持。',
    report: 'reports/grid-hokkaido-2026-12-16b.md',
  },
  // CA 北陸 本実行便（2026-12-16）: 数値は reports/grid-hokuriku-2026-12-16.md (2)（書いた計画の実数・GET 全件照合で不一致 0）。
  // changed は数値 6 欄が変わった 66 件と上位系設備が変わった 50 件（重なり 9）の 107 件。
  // topDecreases は空き容量の減り幅の大きい順に 5 件（同じ幅は slug の順・−2 MW が 19 件）。
  {
    importedOn: '2026-12-16',
    areaJp: '北陸',
    areaSlug: 'hokuriku',
    operator: '北陸電力送配電',
    publishedVersion: '2026年11月13日更新版（変圧器 4 ファイル同一版）',
    total: 274,
    decreased: 25,
    zeroed: 0,
    increased: 8,
    changed: 107,
    added: 0,
    removed: 0,
    topDecreases: [
      { name: '荒土', prefecture: '福井県', from: 20, to: 16 },
      { name: '丸岡', prefecture: '福井県', from: 15, to: 13 },
      { name: '松岡', prefecture: '福井県', from: 18, to: 16 },
      { name: '友江', prefecture: '福井県', from: 19, to: 17 },
      { name: '大野', prefecture: '福井県', from: 16, to: 14 },
    ],
    note: '対象設備（上位系）を公表どおりにした（訂正履歴に記録）。'
      + 'N-1電制の未算定212件・空欄13件は現値維持。',
    report: 'reports/grid-hokuriku-2026-12-16.md',
  },
  // BV 九州 本実行便（2026-11-18）: 数値は reports/grid-kyushu-2026-11-18.md (2)（書いた計画の実数・GET 全件照合で不一致 0）。
  // changed は数値 7 欄が変わった 87 件と電圧が変わった 3 件（重なり 0）の 90 件。
  // topDecreases は減り幅の大きい順に、県を一次で確かめたもの（src/data/kyushu-prefecture-map.json の verified）か、県をまたがない地区のものだけ
  // （確認中の行橋・宇島・高崎1 ほかと、規則に届かなかった泉ほか 14 件は使わない）。同じ幅の中では、同名の別設備がある橘・名前が島の名と紛らわしい壱岐を外した。
  {
    importedOn: '2026-11-18',
    areaJp: '九州',
    areaSlug: 'kyushu',
    operator: '九州電力送配電',
    publishedVersion: '2026年10月30日更新版（全31地区同一版）',
    total: 884,
    decreased: 30,
    zeroed: 4,
    increased: 10,
    changed: 90,
    added: 0,
    removed: 0,
    topDecreases: [
      { name: '串木野', prefecture: '鹿児島県', from: 22, to: 16 },
      { name: '木佐木（66/6kV）', prefecture: '福岡県', from: 5, to: 3 },
      { name: '土谷', prefecture: '佐賀県', from: 2, to: 0 },
      { name: '石原町', prefecture: '福岡県', from: 9, to: 7 },
      { name: '宮原', prefecture: '熊本県', from: 9, to: 7 },
    ],
    note: '原田・基山の3件は、公表の一次電圧が66kVから110kVに変わった（設備は同一・URLは維持）。'
      + '志和池の第3バンク・原田（22/6kV）の2件は、収録を保留のまま。'
      + 'N-1電制の未算定2件（大鶴・南関）は現値維持（「未算定」と表示）。出力制御の可能性の変化はなし。',
    report: 'reports/grid-kyushu-2026-11-18.md',
  },
  // BX 中部 本実行便（その 2・2026-11-17）: 数値は reports/grid-chubu-2026-11-17b.md (2)（書いた計画の実数・GET 全件照合で不一致 0）。
  // topDecreases は空き容量の減り幅の大きい順に 5 件（同じ幅は slug の順）。
  {
    importedOn: '2026-11-17',
    areaJp: '中部',
    areaSlug: 'chubu',
    operator: '中部電力パワーグリッド',
    publishedVersion: '2026年11月13日更新版（gridmap・全7レイヤ同一版）',
    total: 1107,
    decreased: 338,
    zeroed: 15,
    increased: 90,
    changed: 476,
    added: 0,
    removed: 0,
    topDecreases: [
      { name: '城北変電所', prefecture: '愛知県', from: 57, to: 28 },
      { name: '形原変電所', prefecture: '愛知県', from: 45, to: 28 },
      { name: '広小路変電所', prefecture: '愛知県', from: 57, to: 42 },
      { name: '池下変電所', prefecture: '愛知県', from: 57, to: 42 },
      { name: '烏森変電所（２）', prefecture: '愛知県', from: 49, to: 37 },
    ],
    note: '設備の増減なし（新規0・消滅0）。出力制御の3欄（平常時出力制御の可能性・対象設備の当該設備と上位系設備）を公表のとおりに表示'
      + '（「有り」727→1,102件・当該設備の「対象」9→27件・訂正履歴に記録）。'
      + '運用容量制約要因は長野県の32件が新たに「熱容量」に（公表の記載）。'
      + '座標は公表側の位置修正に追随して6件を更新（逆ジオコーダで県一致を確認・座標保有は1,082件のまま）。'
      + 'N-1電制は可148件・可否の変化なし。空容量が未公表（-）の193件は独自算出せず未設定のまま。',
    report: 'reports/grid-chubu-2026-11-17b.md',
  },
  // 小さな直し便（2026-11-17）: 10/30 九州・11/2 東京・11/5 関西・11/17 中国の本実行で足しもらしていた 4 件を追記（取込日の新しい順）。
  // 件数は各便の報告の実測値（書込の記録 reports/*.apply.jsonl の空容量の前後でも同じ数を確かめた）。減少の例は各報告の「減った上位」の表から。
  // 関西は、算出値が負の空容量を 0 と表示している（2026-11-07〜・grid-avail.ts）ので、例はその表示の値で減り幅の大きい順に選んだ。
  // 九州は、県の割り当てに疑いの残る行橋・飫肥を例に使わず、地名の所在を GSI の地名検索で表示の県と確かめられた 4 件だけ（報告 reports/small-fixes-2026-11-17.md (3)）。
  {
    importedOn: '2026-11-17',
    areaJp: '中国',
    areaSlug: 'chugoku',
    operator: '中国電力ネットワーク',
    publishedVersion: '2026年10月28日更新版（全27ファイル同一版）',
    total: 875,
    decreased: 43,
    zeroed: 5,
    increased: 19,
    changed: 128,
    added: 3,
    removed: 0,
    topDecreases: [
      { name: '大門変電所', prefecture: '広島県', from: 14, to: 11 },
      { name: '彦島(変)', prefecture: '山口県', from: 15, to: 12 },
      { name: '唐戸(変)', prefecture: '山口県', from: 16, to: 13 },
      { name: '沼隈変電所', prefecture: '広島県', from: 10, to: 8 },
      { name: '駅家北変電所', prefecture: '広島県', from: 11, to: 9 },
    ],
    note: '久世・大原・西市の66/22kVの3件を新規収録（配電系統として扱う設備が、10月28日更新版から公表の表に載った）。'
      + '久世・大原・西市の66/6kVは公表No.の振り直し（設備は同一・URLは維持）で、西市(変)は2台・設備容量23MWに。'
      + '湯原第一変電所の11/6kVの1件は最新版に掲載がないため更新を停止（凍結）。N-1電制の未算定6件は現値維持（「未算定」と表示）。',
    report: 'reports/grid-chugoku-2026-11-17.md',
  },
  {
    importedOn: '2026-11-05',
    areaJp: '関西',
    areaSlug: 'kansai',
    operator: '関西電力送配電',
    publishedVersion: '2026年11月2日更新版（154kV以上・未満とも同一版）',
    total: 1701,
    decreased: 142,
    zeroed: 11,
    increased: 55,
    changed: 274,
    added: 1,
    removed: 0,
    topDecreases: [
      { name: '東大阪', prefecture: '基幹系統', from: 356, to: 0 },
      { name: '洛南', prefecture: '基幹系統', from: 412, to: 266 },
      { name: '猪名川', prefecture: '基幹系統', from: 365, to: 230 },
      { name: '新綾部（275/77kV）', prefecture: '基幹系統', from: 259, to: 161 },
      { name: '新綾部（500/275kV）', prefecture: '基幹系統', from: 1108, to: 1039 },
    ],
    note: '咲洲２（22/6.6kV）を新規収録。名称の変更3件（西京都（154）・有馬の2件）。新大岩の2件は公表No.の振り直し（設備は同一・URLは維持）。'
      + '須磨（77/33kV）と間谷は最新版に掲載がないため更新を停止（凍結）。空容量が0以下になった11件を含む。'
      + '基幹系統とローカル系の一部の空容量は、公表の式（運用容量−予想潮流の絶対値）で当サイトが算出した値で、負になるものは0と表示している。'
      + '件数は算出値で数え、減少の例は表示の値で選んだ。'
      + 'N-1電制の未算定3件は現値維持（「未算定」と表示）。',
    report: 'reports/grid-kansai-2026-11-05.md',
  },
  {
    importedOn: '2026-11-02',
    areaJp: '東京',
    areaSlug: 'tokyo',
    operator: '東京電力パワーグリッド',
    publishedVersion: '2026年10月28日更新版（CSV版・全14ファイル）',
    total: 1718,
    decreased: 149,
    zeroed: 35,
    increased: 57,
    changed: 346,
    added: 0,
    removed: 0,
    topDecreases: [
      { name: '粟野', prefecture: '栃木県', from: 19, to: 0 },
      { name: '通洞', prefecture: '栃木県', from: 19, to: 2 },
      { name: '鹿沼', prefecture: '栃木県', from: 14, to: 0 },
      { name: '市塙', prefecture: '栃木県', from: 14, to: 0 },
      { name: '清原', prefecture: '栃木県', from: 14, to: 1 },
    ],
    note: '設備の増減なし。公表の表で新しく見えた9行は、ほかの系列の再掲と値0の参照の行で、新しい設備は0件。'
      + 'ゼロ化35件の都県は栃木21・千葉5・埼玉4・茨城3・静岡1・群馬1。'
      + 'N-1電制の未算定18件は「未算定」と表示。出力制御の可能性は公表に合わせて5件を空に・8件を「有り」に。',
    report: 'reports/grid-tokyo-2026-11-02.md',
  },
  {
    importedOn: '2026-10-30',
    areaJp: '九州',
    areaSlug: 'kyushu',
    operator: '九州電力送配電',
    publishedVersion: '2026年9月29日更新版（全31地区同一版）',
    total: 884,
    decreased: 49,
    zeroed: 9,
    increased: 28,
    changed: 151,
    added: 1,
    removed: 0,
    topDecreases: [
      { name: '新水俣(配変)', prefecture: '熊本県', from: 10, to: 4 },
      { name: '三潴', prefecture: '福岡県', from: 16, to: 12 },
      { name: '志佐', prefecture: '長崎県', from: 4, to: 0 },
      { name: '柏田', prefecture: '宮崎県', from: 6, to: 2 },
    ],
    note: '伊集院の66/22kVを新規収録。伊集院の66/6kVは公表No.の振り直し（設備は同一・URLは維持）。'
      + '志和池の第3バンク・原田の2件は、8月20日と同じく収録を保留。'
      + 'N-1電制の未算定2件（大鶴・南関）は現値維持（「未算定」と表示）。出力制御の可能性は公表に合わせて6件を空に・4件を「有り」に。',
    report: 'reports/grid-tokyo-kyushu-2026-10-30.md',
  },
  // Ck2g §4（2026-10-06）: 四国・沖縄（BS+BT 本実行 2026-10-05）を追記。数値は本実行の報告 (2)(3) と dry-run 報告の実測値。
  {
    importedOn: '2026-10-05',
    areaJp: '四国',
    areaSlug: 'shikoku',
    operator: '四国電力送配電',
    publishedVersion: '2026年10月1日版',
    total: 295,
    decreased: 144,
    zeroed: 5,
    increased: 10,
    changed: 208,
    added: 1,
    removed: 0,
    topDecreases: [
      { name: '政枝変電所', prefecture: '愛媛県', from: 35, to: 17 },
      { name: '朝日町変電所', prefecture: '愛媛県', from: 41, to: 23 },
      { name: '今治変電所', prefecture: '愛媛県', from: 34, to: 19 },
      { name: '富田変電所', prefecture: '愛媛県', from: 33, to: 20 },
      { name: '新居浜変電所', prefecture: '愛媛県', from: 38, to: 25 },
    ],
    note: '基幹の高知変電所 187/110kV バンクを新規収録。N-1電制の「－」（未算定）28件は現値維持（「未算定」と表示）。'
      + '公表で空になった既存値13件（「－」12件・空欄1件。波止浜変電所の22kVバンクの空容量など）は公表どおり空にした。',
    report: 'reports/grid-shikoku-okinawa-apply-2026-10-05.md',
  },
  {
    importedOn: '2026-10-05',
    areaJp: '沖縄',
    areaSlug: 'okinawa',
    operator: '沖縄電力',
    publishedVersion: '2026年8月末時点（サイト更新 2026-09-18）',
    total: 151,
    decreased: 1,
    zeroed: 0,
    increased: 9,
    changed: 14,
    added: 0,
    removed: 0,
    topDecreases: [
      { name: '馬天配電塔', prefecture: '沖縄県', from: 8, to: 7 },
    ],
    note: '松田変電所は公表 CSV（13）と PDF（12）の空容量が食い違うため現値12を据え置き（備考に両値）。',
    report: 'reports/grid-shikoku-okinawa-apply-2026-10-05.md',
  },
  {
    importedOn: '2026-08-20',
    areaJp: '九州',
    areaSlug: 'kyushu',
    operator: '九州電力送配電',
    publishedVersion: '2026年7月27日／28日更新版（地区により異なる・31地区）',
    total: 883,
    decreased: 55,
    zeroed: 10,
    increased: 25,
    changed: 164,
    added: 4,
    removed: 0,
    topDecreases: [
      { name: '水俣', prefecture: '熊本県', from: 8, to: 1 },
      { name: '飫肥', prefecture: '鹿児島県', from: 10, to: 4 },
      { name: '大和', prefecture: '福岡県', from: 13, to: 8 },
      { name: '京泊', prefecture: '長崎県', from: 5, to: 0 },
      { name: '愛野', prefecture: '長崎県', from: 9, to: 4 },
    ],
    note: '大口・ｱｲﾗﾝﾄﾞｼﾃｨはバンク分割掲載に伴う公表No.の変更（設備は同一・URLは維持）で、'
      + '分割で新設された第2バンク2件と宮人・枕崎第3バンクの計4件を新規収録。'
      + '侍金は名称修正1件（公表側の訂正「待金」→「侍金」に追随）。'
      + '志和池第3バンク・原田の2件は所在県を確定できるまで収録を保留。'
      + 'N-1電制は可69件（0MW可20件を含む三値を維持）・可否の変化なし・未算定2件は現値維持。'
      + '公表値がすべて空欄の実在変電所「南関」（熊本県）は従来どおり収録を維持。',
    report: 'reports/grid-kyushu-dryrun-2026-08-19.md',
  },
  {
    importedOn: '2026-08-19',
    areaJp: '中部',
    areaSlug: 'chubu',
    operator: '中部電力パワーグリッド',
    publishedVersion: '2026年8月17日更新版（gridmap・全7レイヤ同一版）',
    total: 1107,
    decreased: 120,
    zeroed: 4,
    increased: 231,
    changed: 369,
    added: 0,
    removed: 0,
    topDecreases: [
      { name: '常滑変電所', prefecture: '愛知県', from: 42, to: 26 },
      { name: '国府宮変電所', prefecture: '愛知県', from: 72, to: 59 },
      { name: '柳町変電所', prefecture: '長野県', from: 49, to: 37 },
      { name: '中御所変電所', prefecture: '長野県', from: 49, to: 37 },
      { name: '里小牧変電所', prefecture: '愛知県', from: 46, to: 40 },
    ],
    note: '設備の増減なし（新規0・消滅0）。足助水力変電所（２）は電圧階級が変わった1件'
      + '（33kV→77kV系・公表側の記載変更・設備は同一）。'
      + '座標修正14件（公表側の位置修正に追随・全件を逆ジオコーダで県一致確認のうえ適用）と'
      + '豊田変電所（１）への座標新規付与1件で、地図の座標保有は1,081→1,082件。'
      + 'N-1電制は可148件（0MW可15件を含む三値を維持）・可否の変化なし。'
      + '空容量が未公表（-）の193件は独自算出せず未設定のまま維持（公表側が算出式を明記していないため）。',
    report: 'reports/grid-chubu-dryrun-2026-08-19.md',
  },
  {
    importedOn: '2026-08-19',
    areaJp: '関西',
    areaSlug: 'kansai',
    operator: '関西電力送配電',
    publishedVersion: '2026年8月17日更新版（154kV以上・未満とも同一版）',
    total: 1702,
    decreased: 93,
    zeroed: 10,
    increased: 92,
    changed: 619,
    added: 83,
    removed: 0,
    topDecreases: [
      { name: '内原', prefecture: '関西ローカル系', from: 11, to: 0 },
      { name: '阪井', prefecture: '関西ローカル系', from: 14, to: 4 },
      { name: '西院', prefecture: '関西ローカル系', from: 28, to: 19 },
      { name: '本郷', prefecture: '関西ローカル系', from: 9, to: 3 },
      { name: '高浜', prefecture: '関西ローカル系', from: 18, to: 12 },
    ],
    note: '基幹系統79件（500/275kV等）を新規収録し、公表128件の全容を収録しました（従来は49件のみ）。'
      + '空容量は基幹が全行「運用容量−|予想潮流|」で算出（公表カラムに実値なし・PDF留意事項(2)）、'
      + 'ローカルはカラム直読1,296件＋同式で算出279件。空容量の新規充足326件。'
      + '篠山・山口・大池の3件は電圧階級が77kV系→22kV系に変更（公表側の記載変更・設備は同一）。'
      + '高時川は公表No.の振り直し（滋D→滋ED・設備は同一・URLは維持）。'
      + '玄妙・美豆・金剛南・金剛中・万波の5件は最新版に不掲載のため凍結（更新停止・ページ維持）。'
      + 'N-1電制の未算定2件・出力制御の未算定14件は現値維持。',
    report: 'reports/grid-kansai-dryrun-2026-08-17.md',
  },
  {
    importedOn: '2026-08-17',
    areaJp: '北海道',
    areaSlug: 'hokkaido',
    operator: '北海道電力ネットワーク',
    publishedVersion: '2026年7月31日更新版ほか（系統により2025年5月〜2026年8月7日）',
    total: 459,
    decreased: 29,
    zeroed: 4,
    increased: 29,
    changed: 95,
    added: 35,
    removed: 0,
    topDecreases: [
      { name: '東岩見沢変電所', prefecture: '北海道', from: 9, to: 6 },
      { name: '稚内西変電所', prefecture: '北海道', from: 10, to: 8 },
      { name: '浜頓別変電所', prefecture: '北海道', from: 3, to: 1 },
      { name: '新十津川変電所', prefecture: '北海道', from: 6, to: 4 },
      { name: '錦岡変電所', prefecture: '北海道', from: 2, to: 0 },
    ],
    note: '基幹系（187kV以上）35件を新規収録し、N-1電制適用可が3→24件になりました'
      + '（従来は基幹系そのものが未収録でした）。データ源をPDF抽出から公表CSVへ変更。'
      + 'N-1電制の未算定7件・出力制御の未算定9件は現値維持。',
    report: 'reports/grid-hokkaido-dryrun-2026-08-17.md',
  },
  {
    importedOn: '2026-08-16',
    areaJp: '中国',
    areaSlug: 'chugoku',
    operator: '中国電力ネットワーク',
    publishedVersion: '2026年8月6日更新版（岡山・島根・鳥取・山口は2026年7月27日更新）',
    total: 874,
    decreased: 44,
    zeroed: 2,
    increased: 24,
    changed: 167,
    added: 1,
    removed: 0,
    topDecreases: [
      { name: '用瀬変電所', prefecture: '鳥取県', from: 12, to: 6 },
      { name: '打吹変電所', prefecture: '鳥取県', from: 16, to: 10 },
      { name: '明塚変電所', prefecture: '島根県', from: 4, to: 1 },
      { name: '真加部変電所', prefecture: '岡山県', from: 7, to: 4 },
      { name: '岩国(変)', prefecture: '山口県', from: 17, to: 14 },
    ],
    note: 'N-1電制の未算定8件・出力制御の未算定15件は現値維持。玉造変電所に110/22kVバンクを新規収録。'
      + '安浦・大崎・玉造の3件は公表No.の振り直し（設備は同一・URLは維持）。',
    report: 'reports/grid-chugoku-dryrun-2026-08-16.md',
  },
  {
    importedOn: '2026-08-16',
    areaJp: '東北',
    areaSlug: 'tohoku',
    operator: '東北電力ネットワーク',
    publishedVersion: '2026年7月版（2026-07-03作成）',
    total: 884,
    decreased: 226,
    zeroed: 7,
    increased: 106,
    changed: 386,
    added: 0,
    removed: 0,
    topDecreases: [
      { name: '七戸', prefecture: '青森県', from: 10, to: 2 },
      { name: '酒田北港', prefecture: '山形県', from: 14, to: 7 },
      { name: '柏台', prefecture: '岩手県', from: 10, to: 4 },
      { name: '原町', prefecture: '福島県', from: 11, to: 5 },
      { name: '大越', prefecture: '福島県', from: 5, to: 0 },
    ],
    note: 'N-1電制の未算定20件・出力制御の未算定10件は上書きせず現値維持。',
    report: 'reports/grid-tohoku-dryrun-2026-08-16.md',
  },
  {
    importedOn: '2026-08-16',
    areaJp: '北陸',
    areaSlug: 'hokuriku',
    operator: '北陸電力送配電',
    publishedVersion: '2026年8月5日更新版',
    total: 274,
    decreased: 40,
    zeroed: 1,
    increased: 4,
    changed: 77,
    added: 3,
    removed: 0,
    topDecreases: [
      { name: '泊', prefecture: '富山県', from: 15, to: 8 },
      { name: '五百石', prefecture: '富山県', from: 8, to: 3 },
      { name: '安宅　77/6kV', prefecture: '石川県', from: 20, to: 16 },
      { name: '大野', prefecture: '福井県', from: 20, to: 16 },
      { name: '富来', prefecture: '石川県', from: 7, to: 4 },
    ],
    note: 'N-1電制の未算定222件は現値維持。早月第一66/22kV ほか3件を新規収録。',
  },
  {
    importedOn: '2026-08-16',
    areaJp: '東京',
    areaSlug: 'tokyo',
    operator: '東京電力パワーグリッド',
    publishedVersion: '2026年7月10日公表（CSV版）',
    total: 1718,
    decreased: 0,
    zeroed: 0,
    increased: 0,
    changed: 104,
    added: 1,
    removed: 0,
    topDecreases: [],
    note: '空き容量(当該)は全1,521件で変化なし。上位系等考慮空容量が10件減（うちゼロ化9件）。'
      + '湯船は最新公表に不掲載のため更新停止（凍結）。',
  },
] as const;

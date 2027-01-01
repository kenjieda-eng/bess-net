/**
 * scripts/import-news.ts
 *
 * PR TIMES キュレーション ニュース一括投入スクリプト
 *
 * 使い方（Ck2g §6・2026-10-06・#125: 既定は dry run。--apply を付けたときだけ POST する。--dry-run は受け付けて無視＝既定と同じ）:
 *   # スキーマ確認 + 全件 dry run（既定）
 *   MICROCMS_API_KEY=xxx npx tsx scripts/import-news.ts
 *
 *   # 先頭 2 件だけ実投入
 *   MICROCMS_API_KEY=xxx npx tsx scripts/import-news.ts --limit 2 --apply
 *
 *   # 先頭 2 件をスキップして残り 22 件を投入
 *   MICROCMS_API_KEY=xxx npx tsx scripts/import-news.ts --skip 2 --apply
 *
 *   # ファイル指定（デフォルト: scripts/news-import-2026-05.json）
 *   MICROCMS_API_KEY=xxx npx tsx scripts/import-news.ts --file scripts/other.json [--apply]
 *
 * セキュリティ:
 *   - MICROCMS_API_KEY は環境変数でのみ受け取る
 *   - API キーをログ出力しない
 *   - .env は一切変更しない
 */

import * as fs from 'node:fs';
import * as path from 'node:path';

// ─── 型定義 ───────────────────────────────────────────────────────────────────

type NewsInput = {
  slug: string;
  title: string;
  lead?: string;
  body?: string;
  tags?: string;
  sourceName?: string;
  sourceUrl?: string;
  categorySuggestion?: string;
  // microCMS には送らない (内部メモ用フィールド)
  _prtimesUrl?: string;
  relatedTerms?: string[];
  relatedOperators?: string[];
};

type NewsPayload = {
  slug: string;
  title: string;
  lead?: string;
  body?: string;
  tags?: string;
  sourceName?: string;
  sourceUrl?: string;
  category?: string[];
};

// ─── カテゴリマッピング ────────────────────────────────────────────────────────
// microCMS 既存カテゴリ: オークション / 制度 / 地域自治体 / 市場統計 / 技術 /
//                        投資 / 海外 / 編集部 / 補助金 / 連系 / 開発計画

/** categorySuggestion → microCMS category のデフォルトマッピング */
const CATEGORY_MAP: Record<string, string> = {
  ファイナンス: '投資',
  '市場・制度': 'オークション', // LTDCA 落札記事が主
  '市場参入・運開': '連系',     // 系統連系・需給調整市場参入
  '受注・EPC': '技術',
  '受注・製品納入': '技術',
  '受注・採用': '技術',
  '製品・サービス': '技術',
  協業: '開発計画',
  運用受託: '開発計画',
};

/**
 * slug 単位のオーバーライド
 * 同じ categorySuggestion でも内容によって category が異なる場合に使用
 */
const CATEGORY_OVERRIDE: Record<string, string> = {
  'shizen-connect-ac-ra-share-no1': '市場統計',       // 事業者動向: シェアNo.1 統計
  'shizen-connect-rikuden-alliance': '開発計画',       // 事業者動向: 北陸電力との協業
  'eneforward-corporate-site-renewal': '開発計画',     // 事業者動向: 事業体制・IR
  'mikimori-hd-bess-500sites': '開発計画',             // 事業者動向: 500拠点展開計画
  'taoke-wide-area-recycling-certification': '制度',   // 事業者動向: 環境大臣広域認定
  // 2026-06 追加: Eku 長野原は協業→開発計画で同じだが slug override で明示
  'eku-energy-naganohara-bess-30mw-2026-05': '開発計画', // 群馬県企業局と土地売買契約、2029年運開
  // 2026-07 月次（前月6月配信5件・手順3 マッピング）
  'itochu-mitsubishi-estate-tokyo-century-chikuzen-bess-67mw-2026-06': '開発計画', // 筑前町67MW着工
  'tepco-daiwa-house-bess-jv-1gw-2026-06': '開発計画',                              // 東電×大和ハウス業務提携
  'nippon-chikudenchi-nc-kuchiharu-bess-juden-2026-06': '連系',                    // NC口春 受電開始
  'nippon-chikudenchi-takayama-disaster-agreement-2026-06': '地域自治体',           // 高山市 防災協定
  're100-denryoku-will-aggregation-3sites-2026-06': '連系',                        // RE100×ウィル アグリ
  // 2026-08 月次（前月7月配信18件・原文照合対象）— 全 category は microCMS 実在値のみ
  'mikimori-hd-bess-10sites-81mwh-2026-07': '開発計画',                            // 三木森HD 10案件81MWh運開予定
  'sbi-moneyplaza-bess-fund-ota-shimane-2026-07': '投資',                          // SBIマネープラザ 蓄電所ファンド
  'ecokaku-technologies-bess-4sites-keiren-2026-07': '連系',                       // エコ革 4施設 初系統連系
  'jesdi-hachigata-bess-juden-2026-07': '連系',                                    // JESDI 鉢形蓄電所 受電
  'glome-hd-toyooka-1-bess-shiunten-2026-07': '連系',                              // グローム 豊岡1号 試運転
  'seela-hd-oyama-bess-2mw-2026-07': '投資',                                       // シーラHD 小山 取得（仕入れ）
  'nippon-chikudenchi-shirakawa-disaster-agreement-2026-07': '地域自治体',          // 日本蓄電池 白河市 防災協定
  'tensor-energy-rising-lv-bess-partnership-2026-07': '開発計画',                   // Tensor×ライジング 低圧提携
  'gates-bess-6sites-2026-07': '開発計画',                                         // GATES 6件推進
  'hexa-tokyo-gas-fukushima-bess-offtake-49mw-2026-07': '開発計画',                // ヘキサ×東京ガス 20年オフテイク
  'tokyo-gas-bess-1gw-mimasaka-2026-07': '開発計画',                               // 東京ガス 1GW突破・美作受託
  're100-denryoku-escript-aggregation-2026-07': '連系',                           // RE100×エスクリプト アグリ
  're100-denryoku-birdman-aggregation-2026-07': '連系',                           // RE100×Birdman アグリ
  'birdman-sakaiminato-bess-unten-2026-07': '連系',                               // Birdman 境港 完工・運開
  'tess-engineering-komoro-bess-43mw-epc-2026-07': '技術',                        // テス 小諸 EPC受注
  'sinexcel-matsusaka-bess-balancing-entry-2026-07': '連系',                      // SINEXCEL 松阪 需給調整参入
  'remixpoint-ogano-bess-10th-chakou-2026-07': '開発計画',                        // リミックス 小鹿野町 10か所目着工
  'juniper-assets-kyushu-bess-financial-close-2026-07': '海外',                    // Juniper 九州 FC（海外資本）
  // 金曜ワンセット#2（2026-08-14）
  'nihon-chikudenchi-kama-bousai-kyotei-2026-08': '地域自治体',                    // 嘉麻市 防災協定
  // 金曜ワンセット#5（2026-09-05 遅延実施・対象 9/1〜9/3＋救済1件）— 全 category は microCMS 実在値のみ
  'erex-bess-aggregation-start-2026-09': '連系',                                  // イーレックス アグリ開始（他社蓄電池の運用受託）
  'smart-energy-powerx-heisetsu-mou-2026-09': '開発計画',                          // スマートエナジー×パワーエックス 協業検討覚書
  'tokugin-tomoni-itano-shunko-2026-09': '連系',                                  // とくぎんトモニ 板野郡 竣工（アグリ Sustech）
  'glome-nishikata-no2-hikiwatashi-2026-08': '連系',                              // グローム 西方町第2号 検収引渡し（#4 救済）
  'eku-hirohara-sueteuke-2026-08': '開発計画',                                     // 広原 据付完了
  // 金曜ワンセット#4（2026-08-30 遅延実施）
  'bluefield-aggregation-100mw-2026-08': '市場統計',                               // 採用決定容量100MW突破（実績統計）
  // 月次バッチ 2026-09-01（categorySuggestion が microCMS の実在値そのものなので slug で明示）
  'occto-tsuika-auction-fy2027-kekka-2026-08': 'オークション',                      // 容量市場 追加オークション約定結果
  'marubeni-fip-solar-bess-balancing-2026-08': '連系',                             // FIP太陽光併設 需給調整市場 参入審査合格
  'tensor-tokyocentury-teikei-2026-08': '開発計画',                                // Tensor×東京センチュリー 包括業務提携
  'correc-okayama-sannyu-2026-08': '開発計画',                                     // コレックHD 系統用蓄電池事業参入
  // 金曜ワンセット#6（2026-09-11・対象 9/4〜9/10）— 全 category は microCMS 実在値のみ
  'daiwa-energy-eneos-shimizu-50mw-epc-2026-09': '技術',                          // 大和エネルギー EPC 本格参入（ENEOS Power 清水 50MW/109MWh）
  'hexa-fukushima-miyagi-merchant-bess-2026-09': '連系',                          // HEXA 高圧2件 商業運転・市場運用開始
  'nc-yanai-tosaki-balancing-entry-2026-09': '連系',                              // NC柳井市遠崎洛田 需給調整市場参入
  'sustainable-hd-bess-pivot-2026-09': '開発計画',                                // サステナブルHD 系統用蓄電池事業へ主軸移行
  'sustainable-hd-raptor-safety-design-2026-09': '技術',                          // Raptor 安全設計・基本保証期間
  'green-chord-lv-bess-package-2026-09': '技術',                                  // GREEN CHORD 低圧パッケージ提供開始
  // 金曜ワンセット#7（2026-09-25・対象 9/11〜9/24 の 2 週分）— 全 category は microCMS 実在値のみ
  'aoki-asunaro-ishikari-bess-cod-2026-09': '連系',                              // 北海道石狩市蓄電所 完成・商業運転開始（運転開始 8/1）
  'nozomi-energy-usuki-196mwh-financial-close-2026-09': '投資',                  // 臼杵 50MW/196MWh ファイナンシャル・クローズ
  'hirasol-izumizaki-negaposi-3800kw-2026-09': '連系',                           // 泉崎村 ネガポジ運用 事前審査合格
  'daihen-ems-orders-2026-09': '技術',                                           // ダイヘン EMS 受注高 450億円見通し
  'clover-saga-1988kw-groundbreaking-2026-09': '技術',                           // 佐賀市 EPC受注・着工（テス小諸EPC受注と同型）
  'buddynet-izumo-2mw-8mwh-completion-2026-09': '連系',                          // 出雲市古志町 完工・引き渡し
  'news-weekly-2026-09-w4': '市場統計',                                          // 週次まとめ（9/11〜9/24 の2週分合算）
  // 月次バッチ 10/1（2026-10-05 投入・対象 9/24 17:00〜9/30 配信）— 各件の _category（ユウ原稿）を正とする
  'vena-energy-nre-nakagawa-2-ltdc-2026-09': 'オークション',                     // NRE中川第二 長期脱炭素電源オークション落札
  'taoke-pp7-4sites-start-2026-09': '連系',                                     // PP7 4カ所 受電・運用開始
  'taoke-pp6-primary-reserve-entry-2026-09': '連系',                            // PP6 一次調整力 市場参入
  'kuradashi-shimane-yasugi-groundbreaking-2026-09': '開発計画',                // 島根安来 着工
  'ntt-anode-jera-cross-docomo-hourly-matching-2026-09': '技術',                // 時間単位マッチング
  'green-energy-fukuchiyama-haji-bess-start-2026-09': '連系',                   // 福知山市土師 運用開始
  'mufg-trust-yufu-yonezawa-bess-2026-09': '投資',                              // 由布・米沢 出資
  'hybrid-reu511-saga-honjo-2mw-2026-09': '開発計画',                           // RE.U511 佐賀市本庄町
  'watt-tune-lv-aggregation-fee-2026-09': '技術',                               // 低圧アグリ 料金体系
  'fit-founder-hokkaido-mukawa-2mw-2026-09': '開発計画',                        // むかわ町 2MW 案件
  // 月次バッチ 11/2（2026-11-02 投入・対象 10/1〜10/31 配信）— 各件の _category（ユウ原稿）を正とする
  'digitalgrid-bess-200mw-2026-10': '市場統計',                                 // 取扱量 200MW 突破（実績統計）
  'ntt-anode-aomori-misawa-cod-2026-10': '連系',                                // 青森三沢 商用運転開始
  'ibeet-shizuoka-gas-hamamatsu-bluestorage-2026-10': '技術',                   // 静岡ガス 浜松 Bluestorage 供給
  'nc-maniwa-tabane-juden-2026-10': '連系',                                     // NC真庭市田羽根 受電開始
  'nc-shunan-yuno-balancing-entry-2026-10': '連系',                             // NC周南市湯野 需給調整市場
  'tokyo-century-iizuka-solar-bess-start-2026-10': '連系',                      // 飯塚 FIP 併設蓄電池 運転開始
  'port-tensor-sassor-aggregation-2026-10': '開発計画',                         // ポート×Tensor／Sassor アグリ契約
  'powerx-daiwa-house-kurate-delivery-2026-10': '技術',                         // 大和ハウス 鞍手 蓄電システム納入
  'nc-kainan-kizu-setti-2026-10': '開発計画',                                   // NC海南市木津 蓄電池設置
  'keiyo-gas-isesaki-bess-start-2026-10': '連系',                               // 京葉ガス 伊勢崎 本格稼働
  'ocean-power-grid-kuribayashi-hachinohe-order-2026-10': '技術',               // 海上パワーグリッド 八戸 受注
  'nc-pioneer-smtb-project-finance-2026-10': '投資',                            // NCパイオニア プロジェクトファイナンス
  'gritz-3sites-juden-2026-10': '連系',                                         // GRITZ 3 件 受電開始
  'hexa-oyabe-50mw-2026-10': '開発計画',                                        // ヘキサ小矢部 事業概要
  'helios-ones-energy-lv-primary-reserve-test-2026-10': '技術',                 // 低圧 2 拠点 一次調整力の試験
  'marubeni-sunvillage-4sites-balancing-entry-2026-10': '連系',                 // 丸紅×サンヴィレッジ 4 件 参入完了
  'qenest-sano-primary-reserve-entry-2026-10': '連系',                          // Q.ENEST 佐野 一次調整力
  'trina-storage-nozu-196mwh-2026-10': '技術',                                  // AEJ野津 供給業者に選定
  'nc-nagahama-mikawa-balancing-entry-2026-10': '連系',                         // NC長浜市三川町 需給調整市場
  'amp-lify-mihama-200mwh-ing-finance-2026-10': '投資',                         // 美浜 ING ファイナンス
  'fantasista-nagahama-chakou-2026-10': '開発計画',                             // fantasista nagahama PSS 着工
  'sumitomo-namie-62mw-pf-2026-10': '投資',                                     // 住友商事 浪江 プロジェクトファイナンス
  'tess-yasugi-kani-bess-orders-2026-10': '技術',                               // TESS 安来・可児 受注
  'power-pool-pp7-gk-tk-45oku-2026-10': '投資',                                 // PP7号合同会社 GK-TK
  'nc-sbi-smart-energy-bess-fund-2026-10': '投資',                              // 日本蓄電池×SBIスマートエナジー ファンド
  'remixpoint-ena-iwamura3-site-2026-10': '開発計画',                           // 恵那岩村3 用地取得
  'mitsuuroko-kitahiroshima-primary-reserve-2026-10': '連系',                   // 北広島 第一・第二 一次調整力
  'nc-kuchiharu-balancing-entry-2026-10': '連系',                               // NC口春 需給調整市場
  'erex-sanbu-bess-cod-2026-10': '連系',                                        // 千葉県山武郡 商業運転開始
  'kanei-teras-bluefield-tk1-2026-10': '開発計画',                              // TK蓄電所1号 共同開発
  'sustech-soden-kyoto-2sites-2026-10': '連系',                                 // 綜電 綾部・福知山 アグリ受託
  'taoke-ota-ryumai-wake-renkei-2026-10': '連系',                               // 太田市龍舞町・和気郡 系統連系
  'kepco-eflow-solar-bess-multiuse-110mw-2026-10': '技術',                      // 関電×E-Flow 併設蓄電池マルチユース
  'tokyo-century-retail-registration-aggregation-2026-10': '開発計画',          // 東京センチュリー 小売登録・自社アグリ化
  'tensor-microgx-kyoto-fukuchiyama-2026-10': '技術',                           // Tensor 福知山市土師 システム提供
  'denki-no-eki-isahaya-16mw-chakou-2026-10': '開発計画',                       // でんきの駅諫早 着工
  'taoke-minamichita-renkei-2026-10': '連系',                                   // 南知多町 系統連系
  'powerx-kansai-td-grid-congestion-mou-2026-10': '制度',                       // パワーエックス×関西電力送配電 基本合意
  // 週次ニュース便 11/6（2026-11-06 起草・対象 11/1〜11/6 12:00 配信）— 各件の _category（ユウ原稿）を正とする
  'nc-izumo-minamiaizu-setti-2026-11': '開発計画',                              // NC出雲市国富町・NC南会津町田島 蓄電池設置（既定のマッピングでは決まらない）
  'sunpin-shiga-otsu-45mw-renkei-2026-11': '連系',                              // SP滋賀大津 系統接続（商業運転は 12 月予定）
  'nextes-kasama-bousai-bess-2026-11': '技術',                                  // 笠間 防災連携型 NEXTES 蓄電池採用
  'nc-makurazaki-juden-2026-11': '連系',                                        // NC枕崎市桜山東町 受電開始
  'bluefield-aggregation-150mw-2026-11': '市場統計',                            // 採用決定容量 150MW（内示を含む・既存 100MW 記事の続報）
  'digitalgrid-bess-250mw-2026-11': '市場統計',                                 // 取扱量 250MW（既存 200MW 記事の続報）
  'buddynet-3sites-completion-2026-11': '連系',                                 // 弟子屈・富士宮・佐久 完工（既存 buddynet-izumo の連系に合わせる。既定は技術）
  'powerx-energy-vault-partnership-2026-11': '海外',                            // Energy Vault 戦略的パートナーシップ（米国向け供給の検討。既定は開発計画）
  // 週次ニュース便 11/13（2026-11-13 起草・対象 11/6〜11/13 12:00 配信）— 各件の _category（ユウ原稿）を正とする
  'eflow-unyou-jutaku-1-5gw-2026-11': '市場統計',                                   // 運用受託容量 1.5GW 突破の見込み（既存 digitalgrid-bess-250mw・bluefield-aggregation-150mw に合わせる。既定は開発計画）
  'adw-miyazaki-nichinan-unten-2026-11': '連系',                                  // ADW宮崎日南市蓄電所 竣工・引渡し（稼働 3 か所目）
  'nc-karatsu-hamatama-jukyu-2026-11': '連系',                                    // NC唐津市浜玉町浜崎 需給調整市場への参入
  'ecokaku-11sites-keiren-2026-11': '連系',                                       // エコ革 11 か所の系統連系（容量の合計は一次の中で合わないので書いていない）
  'glome-nishikata-no2-unyou-2026-11': '連系',                                    // GM西方町金井2465 第 2 号施設の運用開始
  'nc-arao-setti-2026-11': '開発計画',                                              // NC荒尾市府本字打越 蓄電池設置開始
  'renon-power-1500sites-2026-11': '技術',                                        // 低圧系統用蓄電池の累計受注 1,500 サイト（規模は標準パッケージ換算）
  'nc-kainan-kizu-juden-2026-11': '連系',                                         // NC海南市木津 受電開始（リミックスポイント・日本蓄電池の 2 本を統合）
  'adw-chibagin-loan-2026-11': '投資',                                            // 千葉銀行の融資（2 件合計 11億4,310万円）
  'enblue-sakaiminato-hikiwatashi-2026-11': '連系',                               // 境港市新屋町1158 完工・NAMIJU へ引渡し（既存 buddynet-3sites-completion の連系に合わせる。既定は技術）
  'rearth-energy-development-2026-11': '開発計画',                                  // Rearth Energy Development 設立（NAXT と BLD Power Stations の共同出資）
  'digitalgrid-izumo-koshi-jukyu-2026-11': '連系',                                // 出雲古志 需給調整市場への参入（自社保有 3 か所目）
  'nomura-re-4sites-bess-2026-11': '投資',                                        // 野村不動産 4 拠点の取得（既定の 事業者動向→開発計画 ではない・蓄電所の取得）
  // 週次ニュース便 11/20（2026-11-20 起草・対象 11/13〜11/20 12:00 配信）— 各件の _category（ユウ原稿）を正とする
  'lehmansoft-bess-gateway-jc-star-2026-11': '技術',                              // LehmanSoft BESS Gateway の JC-STAR★1 適合ラベル取得
  'sunvillage-sendai-kamiayashi-heisetsu-2026-11': '開発計画',                     // 仙台市上愛子発電所への蓄電池併設（完工 2027年3月予定）。日本蓄電池の NC仙台市上愛子 とは別の設備
  'sonnedix-osakagas-oita-heisetsu-unten-2026-11': '連系',                        // 大分市の太陽光への併設蓄電池（約30MW／約125MWh）の運転開始（2 本を統合・運転開始の日付は一次に無い）
  'bluefield-openadr-2b-2026-11': '技術',                                         // Bluefield Energy の VEN が OpenADR 2.0b 認証
  'second-foundation-ray8-4projects-2026-11': '投資',                             // 4 件（各出力2MW）の売却（蓄電所の売買。nomura-re-4sites-bess-2026-11 に合わせる）
  'renon-power-jc-star-3products-2026-11': '技術',                                // RENON POWER 3 製品の JC-STAR★1
  'adw-kumamoto-mashiki-jukyu-2026-11': '連系',                                   // ADW熊本益城町蓄電所 需給調整市場への参入（取引開始の日付は一次に無い）
  'ecostyle-teiatsu-kiki-package-2026-11': '技術',                                // エコスタイル 低圧系統用蓄電所の機器パッケージ
  'powerx-averroes-gcc-partnership-2026-11': '海外',                              // パワーエックス×Averroes 中東湾岸の共同販売（powerx-energy-vault-partnership-2026-11 に合わせる）
  'digitalgrid-jukyu-150mw-2026-11': '市場統計',                                  // 需給調整市場に参入した運用受託の容量 150MW 突破（既存 digitalgrid-bess-250mw-2026-11 に合わせる）
  'hanwha-japan-teiatsu-bess-2026-11': '開発計画',                                // ハンファジャパン 低圧系統用蓄電池事業へ参入（2 本を統合）
  // 月次バッチ 12/1（2026-12-01 起草・対象 11/20 12:00〜11/30 配信）— 各件の _category（ユウ原稿）を正とする
  'nc-fuji-obuchi-setti-2026-11': '開発計画',                                     // NC富士市大渕 蓄電池設置開始（nc-izumo-minamiaizu-setti-2026-11 に合わせる。既定のマッピングでは決まらない）
  'green-energy-togo-baibai-2026-11': '投資',                                     // 愛知県東郷町の蓄電所の売買契約（蓄電所の売買。second-foundation-ray8-4projects-2026-11 に合わせる）
  'cosmo-shodoshima-heisetsu-2026-11': '開発計画',                                // 小豆島太陽光発電所への再エネ併設型蓄電池の導入（事業開始の発表）
  'billion-afterai-fcr-offline-vpp-test-2026-11': '技術',                         // 一次調整力（オフライン枠）向け VPP の実機検証（事前審査を想定した自主試験）
  'tess-kokuei-okayama-bess-order-2026-11': '技術',                               // TESS コクエイ 岡山市の設置工事を受注（tess-yasugi-kani-bess-orders-2026-10 に合わせる）
  'nc-izumo-aisho-juden-2026-11': '連系',                                         // NC出雲市国富町・NC愛知郡愛荘町 受電開始（2 本を統合）
  'nc-omaezaki-ikeshinden-jukyu-2026-11': '連系',                                 // NC御前崎市池新田 需給調整市場での運用開始
  'nc-karatsu-ochi-juden-2026-11': '連系',                                        // NC相知町長部田 受電開始（NC唐津市相知町蓄電所とは別の設備）
  'taoke-nishimurayama-hiki-renkei-2026-11': '連系',                              // TAOKE 西村山郡・比企郡 連系完了（受電日 11/13・連系の日付は一次に無い）
  'taoke-tahara-ota-jukyu-2026-11': '連系',                                       // TAOKE 田原市・太田市 需給調整市場で運用開始（2 本を統合）
  'kuradashi-gero-namegawa-start-2026-11': '連系',                                // クラダシ 岐阜下呂・埼玉滑川 稼働開始（クラダシ・Sustech の 2 本を統合）
  // 週次ニュース便 12/4（2026-12-04 起草・対象 12/1 00:00〜12/4 12:00 配信）— 各件の _category（ユウ原稿）を正とする
  'hirasol-tj-grid-fund-2sites-2026-12': '投資',                                  // ヒラソル TJグリッド 稼働中の蓄電所 2 カ所の取得（green-energy-togo-baibai-2026-11 に合わせる）
  'powerx-ces-shodoshima-heisetsu-order-2026-12': '技術',                         // パワーエックスら CES小豆島 併設型蓄電システムの受注（tess-kokuei-okayama-bess-order-2026-11 に合わせる）
  'nc-chino-miyagawa-juden-2026-12': '連系',                                      // NC茅野市宮川 受電開始（nc-karatsu-ochi-juden-2026-11 に合わせる）
  'nc-aira-kajiki-setti-2026-12': '開発計画',                                     // NC姶良市加治木町 蓄電池設置開始（nc-fuji-obuchi-setti-2026-11 に合わせる）
  'tekoma-kyushu-2sites-cod-tokyogas-2026-12': '連系',                            // Tekoma 九州 2 件 商業運転開始（kuradashi-gero-namegawa-start-2026-11 に合わせる）
  'nc-ikeda-ibigawa-juden-2026-12': '連系',                                       // NC池田町八幡・NC揖斐川町谷汲名札 受電開始（日本蓄電池 2 本＋リミックスポイントを統合・nc-izumo-aisho-juden-2026-11 に合わせる）
  'hexa-bibai-kumamoto-pf-aurora-2026-12': '投資',                                // ヘキサ 美唄市・熊本市 プロジェクト・ファイナンスの初回融資（オーロラの経済性分析支援の発表）
  // パシフィコの 2 件の記事便（2026-12-08 起草・同社のサイトの 12/1 と 12/4 の発表）— 各件の _category（ユウ原稿）を正とする
  'pacifico-oita-bess-50mw-chakko-2026-12': '投資',                               // パシフィコ・エナジー 大分市 50MW/200MWh 着工・プロジェクトファイナンス（hexa-bibai-kumamoto-pf-aurora-2026-12 に合わせる）
  'pacifico-nasushiobara-bess-unten-2026-12': '連系',                             // パシフィコ・エナジー 那須塩原市 下厚崎 商業運転開始（tekoma-kyushu-2sites-cod-tokyogas-2026-12 に合わせる）
  // 週次ニュース便 12/11（2026-12-11 起草・対象 12/4 12:00〜12/11 19:00 配信）— 各件の _category（ユウ原稿）を正とする
  'tensor-univers-novis-fukushima-lv100-2026-12': '連系',                         // Tensor・Univers・novis・ふくしまエナジー 福島の低圧 100 カ所 第 1 号の受電開始（nc-chino-miyagawa-juden-2026-12 に合わせる）
  'bluebank-ownersfund-energy-tome-2026-12': '投資',                              // BlueBank OwnersFund Energy 第 1 号 登米市 運転開始（hirasol-tj-grid-fund-2sites-2026-12 に合わせる）
  'rsaa-saft-tepco-area-2projects-2026-12': '技術',                               // RSアセットアドバイザーズ Saft 東京電力管内 2 件の供給契約（tess-kokuei-okayama-bess-order-2026-11 に合わせる）
  'nuvve-tainai-hirakida-jepx-2026-12': '連系',                                   // NUVVE JAPAN 胎内市平木田蓄電所 JEPX での運用開始（kuradashi-gero-namegawa-start-2026-11 に合わせる）
  'powerx-banpu-aizuwakamatsu-delivery-2026-12': '技術',                          // パワーエックス バンプージャパン 会津若松蓄電所への納入（powerx-daiwa-house-kurate-delivery-2026-10 に合わせる）
  'bluefield-aggregation-200mw-2026-12': '市場統計',                              // Bluefield Energy 採用決定容量 200MW（bluefield-aggregation-150mw-2026-11 に合わせる）
  'digitalgrid-bess-300mw-2026-12': '市場統計',                                   // デジタルグリッド 取扱量 300MW（digitalgrid-bess-250mw-2026-11 に合わせる）
  // 週次ニュース便 12/18（2026-12-18 起草・対象 12/12 00:00〜12/18 12:00 配信）— 各件の _category（ユウ原稿）を正とする
  'nc-omura-kamisuwa-setti-2026-12': '開発計画',                                  // 日本蓄電池 大村市上諏訪町 設置開始（nc-aira-kajiki-setti-2026-12 に合わせる）
  'nc-maniwa-bousai-kyotei-2026-12': '地域自治体',                                // 日本蓄電池 真庭市との災害時協定（自治体との災害時協定）
  'tess-2sites-delivery-2026-12': '技術',                                         // TESS 系統用蓄電所 2 件の納入（powerx-banpu-aizuwakamatsu-delivery-2026-12 に合わせる）
  'qenest-yorii-unyou-2026-12': '連系',                                           // Q.ENEST 寄居高圧蓄電所 運用開始（qenest-sano-primary-reserve-entry-2026-10 に合わせる）
  'soden-kainan-unten-2026-12': '連系',                                           // 操電 和歌山海南発電所 運転開始（nuvve-tainai-hirakida-jepx-2026-12 に合わせる）
  'digitalgrid-morioka-shimoda-juden-2026-12': '連系',                            // デジタルグリッド 盛岡市下田石羽根蓄電所 受電開始（nc-chino-miyagawa-juden-2026-12 に合わせる）
  'taoke-jalco-otawara-50mw-2026-12': '投資',                                     // TAOKE ENERGY・JALCO 大田原市 50MW 出資参画の合意
  'powerx-kinan-usa-mashiki-heisetsu-2026-12': '技術',                            // パワーエックスら キナン 宇佐市・益城町 併設の受注（powerx-ces-shodoshima-heisetsu-order-2026-12 に合わせる）
  'taoke-yokkaichi-ikuwa-renkei-2026-12': '連系',                                 // TAOKE ENERGY 四日市市生桑町 連系完了（taoke-nishimurayama-hiki-renkei-2026-11 に合わせる）
  // 取りこぼしニュース便 12/25（2026-12-25 起草・10/28〜12/17 の発表・PR TIMES に出ていない発表）— 各件の _category（ユウ原稿）を正とする
  'idex-nagasu-rf-unyou-2026-10': '連系',                                         // 新出光 長洲蓄電所 本格運用の開始（soden-kainan-unten-2026-12 に合わせる）
  'jrwest-chugoku-epco-bess-kyodo-kento-2026-10': '開発計画',                     // JR西日本・中国電力 共同検討の基本合意（個別の案件はまだ無い）
  'jalco-narita-shinsui-enki-2026-11': '開発計画',                                // JALCO 成田蓄電所 引渡し・運転開始の予定の変更（まだ運転していない）
  'orix-maibara-koto-134mw-unten-2026-11': '連系',                                // オリックス 米原湖東蓄電所 商業運転の開始
  'kaihan-soit31-sashikae-2026-11': '開発計画',                                   // 海帆 取得する案件の入れ替え
  'sce-choshu-shunan-unyou-2026-12': '連系',                                      // エスクリプトエナジー SCE長州周南蓄電所 運用開始
  'glome-toyooka-tanto-primary-2026-12': '連系',                                  // グローム 第1号施設 一次調整力への参入（qenest-sano-primary-reserve-entry-2026-10 に合わせる）
  'jellybeans-jbs-3sites-chushi-2026-12': '技術',                                 // ジェリービーンズグループ 蓄電池の受注の中止（受注・納入の記事は「技術」＝tess-2sites-delivery-2026-12）
  'birdman-sakaiminato-primary-entry-2026-12': '連系',                            // Birdman 境港市 一次調整力への参入
  // 週次ニュース便 12/25（2026-12-25 起草・12/18〜12/24 の発表）— 各件の _category（ユウ原稿）を正とする
  'kuradashi-pp7-6sites-tk-2026-12': '投資',                                      // クラダシ PP7号合同会社の匿名組合出資（bluebank-ownersfund-energy-tome-2026-12 に合わせる）
  'rstech-otawara-spc-henkou-2026-12': '投資',                                    // RS Technologies 大田原 出資先の SPC の変更
  'fantasista-nagahama-hannyu-2026-12': '開発計画',                               // fantasista 長浜蓄電所 建設中の搬入（nc-omura-kamisuwa-setti-2026-12 の設置開始に合わせる）
  'remixpoint-osaki-naruko-hikiwatashi-2026-12': '技術',                          // リミックスポイント 大崎市 販売案件の引き渡し（納入の記事 tess-2sites-delivery-2026-12 に合わせる）
  'tokyo-century-unzen-heisetsu-2026-12': '連系',                                 // 東京センチュリー・オムロン 雲仙市 併設蓄電池の運用開始（tokyo-century-iizuka-solar-bess-start-2026-10 に合わせる）
  'taoke-murakami-renkei-2026-12': '連系',                                        // TAOKE ENERGY 村上市 系統連系
  'taoke-sendai-juden-2026-12': '連系',                                           // TAOKE ENERGY 仙台市 受電
  'digitalgrid-chiba-kashiwai-juden-2026-12': '連系',                             // デジタルグリッド 千葉市 柏井町蓄電所 受電（digitalgrid-morioka-shimoda-juden-2026-12 に合わせる）
  'nc-miyakonojo-oiwata-setti-2026-12': '開発計画',                               // 日本蓄電池 都城市大岩田町 設置開始
  'nc-arao-fumoto-juden-2026-12': '連系',                                         // 日本蓄電池 荒尾市府本字打越 受電開始
  'kamisu-48mw-rsbm-mori-trust-enex-2026-12': '投資',                             // 神栖 48.8MW 森トラスト・GIM のファンド・伊藤忠エネクスの出資（taoke-jalco-otawara-50mw-2026-12 に合わせる）
  'daigas-izumi-heisetsu-chakou-2026-12': '開発計画',                             // 大阪ガス・DBJ 出水市 併設蓄電池の着工
  'bluebank-omaezaki-2nd-2026-12': '投資',                                        // BlueBank 御前崎市 2 件目（アセットマネージャーとして参画）
  'hexa-tokyogas-miyazaki-offtake-2026-12': '開発計画',                           // ヘキサ 宮崎県 東京ガスと長期オフテイク契約（2030年度運転開始予定の案件）
  // 今週のまとめ便 12/26（2026-12-26 起草・12/9〜12/24 の発表から 5 つ・12/25 に載せた記事 18 本の要約）
  'news-weekly-2026-12-w4': '市場統計',                                          // 週次まとめ（news-weekly-2026-09-w4 に合わせる）
  // 週次ニュース便 12/28（2026-12-28 起草・12/25〜12/28 正午の発表）— 各件の _category（ユウ原稿）を正とする
  'nc-takatori-shimizudani-setti-2026-12': '開発計画',                            // 日本蓄電池 高取町清水谷 蓄電池の設置開始（nc-miyakonojo-oiwata-setti-2026-12 に合わせる）
  'nakatsugawa-city-bess-guideline-2026-12': '地域自治体',                        // 中津川市 系統用蓄電池設備のガイドラインの施行（categorySuggestion「地域自治体」は CATEGORY_MAP に無いのでここで決める）
  'sce-satsuma-isa-hikiwatashi-henkou-2026-12': '開発計画',                       // エスクリプトエナジー 薩摩伊佐 引渡日の変更・まだ運用していない（jalco-narita-shinsui-enki-2026-11 に合わせる）
  'nomuraya-6sites-mirait-one-powerx-epc-2026-12': '技術',                        // ミライト・ワン／パワーエックス 野村屋HD の 6 拠点 EPC の完了と納入（powerx-banpu-aizuwakamatsu-delivery-2026-12 に合わせる）
  'mitsuboshi-shiga-primary-entry-2026-12': '連系',                               // 三ッ星 滋賀県内の蓄電所 一次調整力への参入（glome-toyooka-tanto-primary-2026-12 に合わせる）
  'tensor-lv-aggregation-2gwh-2026-12': '市場統計',                               // Tensor Energy 低圧の申込容量の累計 2GWh（bluefield-aggregation-200mw-2026-12・digitalgrid-bess-300mw-2026-12 に合わせる）
  // 週次ニュース便 12/30（2026-12-30 起草・12/28 正午〜12/30 正午の発表）— 各件の _category（ユウ原稿）を正とする
  'ecokaku-ranzan-finance-lease-2026-12': '投資',                                 // エコ革 嵐山町の蓄電所 設備の売却とファイナンスリース（SOP の表の「ファイナンス → 投資」）
  'birdman-nagato-2gouki-jouto-houshin-2026-12': '投資',                          // Birdman 長門市の 2 号基を第三者へ譲渡する方針（green-energy-togo-baibai-2026-11 に合わせる。categorySuggestion「事業者動向」のままだと「開発計画」になる）
  'nc-aira-kajiki-juden-2026-12': '連系',                                         // 日本蓄電池 姶良市加治木町 受電開始（nc-arao-fumoto-juden-2026-12 に合わせる）
  // 今週のまとめ便 1/1（2027-01-01 起草・12/25〜12/29 の発表から 4 つ・12/28 と 12/30 に載せた記事 9 本の要約）
  'news-weekly-2027-01-w1': '市場統計',                                          // 週次まとめ（news-weekly-2026-12-w4 に合わせる）
};

function mapCategory(slug: string, suggestion?: string): string[] | undefined {
  // 1. per-slug オーバーライド優先
  if (CATEGORY_OVERRIDE[slug]) return [CATEGORY_OVERRIDE[slug]];
  // 2. categorySuggestion デフォルトマッピング
  if (suggestion && CATEGORY_MAP[suggestion]) return [CATEGORY_MAP[suggestion]];
  return undefined;
}

// ─── 環境変数 ────────────────────────────────────────────────────────────────

const SERVICE_DOMAIN = process.env.MICROCMS_SERVICE_DOMAIN ?? 'bess-net';
const API_KEY = process.env.MICROCMS_API_KEY;

if (!API_KEY) {
  console.error('ERROR: MICROCMS_API_KEY 環境変数が必要です');
  console.error('  例: MICROCMS_API_KEY=xxx npx tsx scripts/import-news.ts（dry run）／ --apply で本実行');
  process.exit(1);
}

// ─── CLI オプション ───────────────────────────────────────────────────────────

// #125（Ck2g §6）: 既定は dry run。本実行は --apply を明示したときだけ（--dry-run は受け付けて無視）
const DRY_RUN = !process.argv.includes('--apply');

function getArgValue(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx === -1 || idx + 1 >= process.argv.length) return undefined;
  return process.argv[idx + 1];
}

const DEFAULT_FILE = path.join(process.cwd(), 'scripts', 'news-import-2026-05.json');
const INPUT_FILE = getArgValue('--file') ?? DEFAULT_FILE;

const rawLimit = getArgValue('--limit');
const rawSkip = getArgValue('--skip');
const LIMIT = rawLimit !== undefined ? parseInt(rawLimit, 10) : undefined;
const SKIP = rawSkip !== undefined ? parseInt(rawSkip, 10) : undefined;

if (LIMIT !== undefined && isNaN(LIMIT)) {
  console.error('ERROR: --limit の値が不正です');
  process.exit(1);
}
if (SKIP !== undefined && isNaN(SKIP)) {
  console.error('ERROR: --skip の値が不正です');
  process.exit(1);
}

// ─── API ─────────────────────────────────────────────────────────────────────

const BASE = `https://${SERVICE_DOMAIN}.microcms.io/api/v1/news`;

async function api<T = unknown>(method: string, url: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {
    'X-MICROCMS-API-KEY': API_KEY!,
  };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const resp = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`${method} ${url} → HTTP ${resp.status}: ${text.slice(0, 400)}`);
  }
  return resp.json() as T;
}

// ─── スキーマ確認 ─────────────────────────────────────────────────────────────

type CmsListResponse<T> = {
  totalCount: number;
  contents: T[];
};

type CmsNewsItem = {
  id: string;
  slug?: string;
  title?: string;
};

async function inspectEndpoint(): Promise<{ totalCount: number; sampleFields: string[] }> {
  const data = await api<CmsListResponse<CmsNewsItem>>('GET', `${BASE}?limit=1`);
  const sampleFields = data.contents.length > 0 ? Object.keys(data.contents[0]) : [];
  return { totalCount: data.totalCount, sampleFields };
}

// ─── 重複チェック ─────────────────────────────────────────────────────────────

async function findBySlug(slug: string): Promise<{ id: string } | null> {
  const url = `${BASE}?filters=slug[equals]${encodeURIComponent(slug)}&fields=id&limit=1`;
  const data = await api<CmsListResponse<{ id: string }>>('GET', url);
  return data.contents[0] ?? null;
}

// ─── 1 件投入 ─────────────────────────────────────────────────────────────────

async function postOne(input: NewsInput): Promise<'ok' | 'skip' | 'err'> {
  try {
    // --- 重複チェック ---
    const existing = await findBySlug(input.slug);
    if (existing) {
      console.log(`  [skip] ${input.slug} — 既存 (id=${existing.id})`);
      return 'skip';
    }

    // --- ペイロード構築 (送らないフィールドを除外) ---
    const payload: NewsPayload = { slug: input.slug, title: input.title };
    if (input.lead)       payload.lead       = input.lead;
    if (input.body)       payload.body       = input.body;
    if (input.tags)       payload.tags       = input.tags;
    if (input.sourceName) payload.sourceName = input.sourceName;
    if (input.sourceUrl)  payload.sourceUrl  = input.sourceUrl;
    // ※ categorySuggestion / _prtimesUrl / relatedTerms / relatedOperators は送らない

    const category = mapCategory(input.slug, input.categorySuggestion);
    if (category) payload.category = category;

    // --- dry-run ---
    if (DRY_RUN) {
      const catLabel = category ? `[category=${category[0]}]` : `[category=なし]`;
      console.log(`  [dry-run] POST ${input.slug} ${catLabel}`);
      console.log(`           title: ${input.title.slice(0, 70)}`);
      return 'ok';
    }

    // --- 実 POST ---
    const result = await api<{ id: string }>('POST', BASE, payload);
    console.log(`  [ok] ${input.slug} — created id=${result.id}`);
    return 'ok';
  } catch (e) {
    console.error(`  [err] ${input.slug}: ${(e as Error).message}`);
    return 'err';
  }
}

// ─── メイン ───────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  // 入力ファイル読み込み
  if (!fs.existsSync(INPUT_FILE)) {
    console.error(`ERROR: 入力ファイルが見つかりません: ${INPUT_FILE}`);
    process.exit(1);
  }
  const rawText = fs.readFileSync(INPUT_FILE, 'utf8');
  const allItems: NewsInput[] = JSON.parse(rawText);

  if (!Array.isArray(allItems)) {
    console.error('ERROR: 入力 JSON はルートが配列である必要があります');
    process.exit(1);
  }

  // ファイル内 slug 重複チェック
  const slugs = allItems.map((it) => it.slug);
  if (new Set(slugs).size !== slugs.length) {
    const dup = slugs.filter((s, i) => slugs.indexOf(s) !== i);
    console.error(`ERROR: 入力ファイル内に重複 slug があります: ${dup.join(', ')}`);
    process.exit(2);
  }

  // ─── スキーマ確認 ───
  console.log('━'.repeat(70));
  console.log('[import-news] スキーマ確認中...');
  let totalBefore = -1;

  try {
    const info = await inspectEndpoint();
    totalBefore = info.totalCount;
    console.log(`  news 現在件数  : ${totalBefore}`);
    console.log(`  サンプルフィールド: ${info.sampleFields.join(', ') || '(エンドポイントは空)'}`);
    console.log(`  カテゴリマッピング: ${Object.keys(CATEGORY_MAP).join(' / ')}`);
    console.log(`  slug オーバーライド: ${Object.keys(CATEGORY_OVERRIDE).length} 件`);
  } catch (e) {
    console.error(`  [error] スキーマ確認失敗: ${(e as Error).message}`);
    process.exit(1);
  }

  // ─── スライス ───
  let items = allItems;
  const skipN = SKIP ?? 0;
  if (skipN > 0) items = items.slice(skipN);
  if (LIMIT !== undefined) items = items.slice(0, LIMIT);

  const mode = DRY_RUN ? 'DRY-RUN' : 'EXECUTE';
  console.log('━'.repeat(70));
  console.log(
    `[import-news] mode=${mode}  入力=${allItems.length}件  処理対象=${items.length}件` +
      (skipN > 0 ? `  (先頭 ${skipN} 件スキップ)` : '')
  );
  console.log('━'.repeat(70));

  // dry-run: 投入予定一覧を先に表示
  if (DRY_RUN) {
    console.log('\n▼ 投入予定一覧:');
    allItems.forEach((item, i) => {
      const cat = mapCategory(item.slug, item.categorySuggestion);
      const catLabel = cat
        ? `[✓ ${cat[0]}]`
        : `[× カテゴリなし]`;
      const inRange =
        i >= skipN && (LIMIT === undefined || i < skipN + (LIMIT ?? Infinity));
      const marker = inRange ? '→' : '  ';
      const override = CATEGORY_OVERRIDE[item.slug] ? ' (override)' : '';
      console.log(`  ${marker} ${String(i + 1).padStart(2)}. ${catLabel}${override}`);
      console.log(`        slug : ${item.slug}`);
      console.log(`        title: ${item.title.slice(0, 70)}`);
    });
    console.log('');
  }

  // ─── 投入ループ ───
  let ok = 0,
    skip = 0,
    err = 0;
  for (const item of items) {
    const r = await postOne(item);
    if (r === 'ok') ok++;
    else if (r === 'skip') skip++;
    else err++;
    // 300ms スロットル（ピーク負荷: 24件 × 2req × 300ms ≈ 144 req/min << 5,000 req/min 警告閾値）
    await new Promise<void>((resolve) => setTimeout(resolve, 300));
  }

  // ─── 完了レポート ───
  console.log('━'.repeat(70));
  console.log(`[done] ok=${ok}  skip=${skip}  err=${err}`);

  if (!DRY_RUN) {
    try {
      const { totalCount } = await inspectEndpoint();
      console.log(
        `[news 総件数] 投入前=${totalBefore}  投入後=${totalCount}  差分=+${totalCount - totalBefore}`
      );
    } catch {
      // 総件数取得失敗は無視
    }
  }

  process.exit(err > 0 ? 1 : 0);
}

main().catch((e) => {
  console.error('FATAL:', e);
  process.exit(1);
});

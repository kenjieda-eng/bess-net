import type { MetadataRoute } from 'next';
import { siteConfig } from '@/lib/site-config';
import {
  NEWS_HUB_CATEGORIES,
  newsCountByCategory,
  newsYearList,
} from '@/lib/news-utils';
import {
  EXPLAINER_HUB_GROUPS,
  countByGroupUnion,
} from '@/lib/explainer-utils';
import { GLOSSARY_301_SOURCE_SLUGS, GLOSSARY_DISPLAY_EXCLUDED_SLUGS } from '@/lib/glossary-301';
import { isListExcludedProject } from '@/lib/projects-excluded';
import { prefOf, projectsPrefPagePath } from '@/lib/projects-list';
import { REAL_PREFECTURES } from '@/lib/grid-prefecture';
// noindex の詳細（名称非公開・凍結）はサイトマップに入れない。判定は page.tsx の robots と同じ関数（小さな直し便・2026-11-07）
import { isNoindexSubstation } from '@/lib/substation-noindex';
import operatorCategoryIndex from '@/lib/generated/operators-category-index.json';
import { isExcludedOperator } from '@/lib/operators-excluded';
import { POLICY_DETAIL_SLUGS } from '@/lib/policy-utils';
import { isLvInvestExplainer } from '@/lib/lv-invest';
import { isExcludedLink } from '@/lib/links-excluded';
// JEPX 週次マーケットメモ: 号は prebuild の生成物（src/lib/generated/market-weekly.json）にある週だけを載せる（無い号の URL を載せない）
import { marketWeeklyLastmod, marketWeeklyWeeks } from '@/lib/market-weekly-data';
// 更新日の便（2026-12-20）: category だけを書き換えた 46 本の lastmod は、書き換えの前の日時
import { explainerShownUpdatedAt } from '@/lib/explainer-display-dates';
// 蓄電所マーケット月報: 号は prebuild の生成物（src/lib/generated/market-monthly.json）にある月だけを載せる
import { marketMonthlyLastmod, marketMonthlyMonths } from '@/lib/market-monthly-data';
import {
  getAllExplainer,
  getAllGlossary,
  getAllSubsidies,
  getAllProjects,
  getIndustryNews,
  getSiteInfo,
  getAllOperators,
  getAllLinks,
  getAllSubstations,
  getAvailablePrefectures,
} from '@/lib/microcms';

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticUrls: MetadataRoute.Sitemap = [
    { url: siteConfig.url, lastModified: now, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${siteConfig.url}/news`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${siteConfig.url}/explainer`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${siteConfig.url}/glossary`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${siteConfig.url}/subsidies`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${siteConfig.url}/projects`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${siteConfig.url}/projects/prefecture`, lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
    { url: `${siteConfig.url}/operators`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    // Op4①②(2026-08-12): 事業者カテゴリ別一覧
    { url: `${siteConfig.url}/operators/makers`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${siteConfig.url}/operators/aggregators`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    // Op4③④(2026-08-20): EPC一覧＋都道府県別（県別ページは下の operatorPrefUrls で動的列挙）
    { url: `${siteConfig.url}/operators/epc`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${siteConfig.url}/operators/pref`, lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
    { url: `${siteConfig.url}/links`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${siteConfig.url}/grid`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${siteConfig.url}/grid/tohoku`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${siteConfig.url}/grid/hokuriku`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${siteConfig.url}/grid/shikoku`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    // Phase 2A 追加
    { url: `${siteConfig.url}/grid/kansai`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${siteConfig.url}/grid/chugoku`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${siteConfig.url}/grid/okinawa`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    // Phase 2B 追加
    { url: `${siteConfig.url}/grid/hokkaido`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    // Phase 2-C-1 追加
    { url: `${siteConfig.url}/grid/chubu`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    // Phase 3 追加: 九州エリアページ
    { url: `${siteConfig.url}/grid/kyushu`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    // v24 追加: 変電所名フリーテキスト検索ページ
    { url: `${siteConfig.url}/grid/search`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    // v25 追加: 都道府県インデックス
    { url: `${siteConfig.url}/grid/prefecture`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    // Phase 4-pre 追加: 中部Leafletマップページ
    { url: `${siteConfig.url}/grid/chubu/map`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    // 東京電力PG エリアデータページ（2026/6 収録）＋ 公開停止・再開の経緯ページ
    { url: `${siteConfig.url}/grid/tokyo`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${siteConfig.url}/grid/tokyo/status`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${siteConfig.url}/info`, lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
    // 稼働中蓄電所ご紹介（静的1枚ページ・/info 一覧は microCMS 由来のため明示追加、2026-07-11）
    { url: `${siteConfig.url}/info/operating-bess-introduction`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    // 10/14 セミナー案内（静的1枚ページ・An-1 2026-09-21）。依頼により掲載（前例 SEETEL の案内ページは sitemap 未掲載のまま）。
    // ページは開催後も記録として残す（SEETEL と同じ）
    { url: `${siteConfig.url}/info/seminar-bess-investment-2026-10-14`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    // 1/20 セミナー案内（静的1枚ページ・An-2 2026-12-28）。ページは開催後も記録として残す
    { url: `${siteConfig.url}/info/seminar-ai-datacenter-power-2027-01-20`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    // 入口再設計 3分岐LP（2026-07-15）
    { url: `${siteConfig.url}/start/buy`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${siteConfig.url}/start/sell`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    // 売る前にそろえる書類の便（2026-12-16）
    { url: `${siteConfig.url}/start/sell/documents`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${siteConfig.url}/start/operate`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${siteConfig.url}/start/partner`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    // 低圧クラスタ Stage1（2026-07-18）
    { url: `${siteConfig.url}/lv`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${siteConfig.url}/lv/what-is`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteConfig.url}/lv/revenue-model`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    // 低圧クラスタ Stage2（2026-07-19）
    { url: `${siteConfig.url}/lv/buying-guide`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteConfig.url}/lv/risks`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    // 低圧クラスタ Stage3（2026-07-19・シリーズ6本完結）
    { url: `${siteConfig.url}/lv/entry-guide`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteConfig.url}/lv/regulation-subsidy`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    // 低圧投資家ガイド W1（2026-07-20・入口ハブ）
    { url: `${siteConfig.url}/lv/invest`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    // Sprint 2 追加コーナー（依頼AB/AC/AD）
    { url: `${siteConfig.url}/policy-calendar`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    // P1: 政策イベント詳細（充実9件のみ SSG・POLICY_DETAIL_SLUGS と同期）
    ...POLICY_DETAIL_SLUGS.map((s) => ({
      url: `${siteConfig.url}/policy-calendar/${s}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    { url: `${siteConfig.url}/events`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${siteConfig.url}/faq`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    // Sprint 3 追加 (依頼AM、業界唯一 IRR シミュレーター)
    { url: `${siteConfig.url}/tools`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${siteConfig.url}/tools/irr-simulator`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    // Sprint 4 追加 (依頼AO、業界唯一 補助金マッチング)
    { url: `${siteConfig.url}/tools/subsidy-match`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    // Sprint 4 Day 2 (依頼AR、業界唯一 系統連系診断)
    { url: `${siteConfig.url}/tools/grid-connection-check`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    // Sprint 4 Day 3 (依頼AS、業界唯一 火災リスク自己診断、教育型)
    { url: `${siteConfig.url}/tools/fire-risk-check`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    // Sprint 4 Day 4 (依頼AT、業界唯一 容量市場応札試算、モック版)
    { url: `${siteConfig.url}/tools/capacity-market-bid`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    // T1 実装便（2026-10-08）: 需給調整 入札ベンチマーク。あわせて既存なのに無かった 2 本（T3 報告 (5) の範囲外所見）
    { url: `${siteConfig.url}/tools/balancing-benchmark`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${siteConfig.url}/tools/balancing-revenue`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${siteConfig.url}/tools/lcoe-lcos`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    // T3 台帳便（2026-10-08）: 系統用蓄電所 資産台帳テンプレート（xlsx 配布ページ）
    { url: `${siteConfig.url}/tools/asset-ledger`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    // T2 実装便（2026-10-10）: 蓄電所 評価軸セルフチェック
    { url: `${siteConfig.url}/tools/asset-check`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    // T5 騒音便（2026-10-12）: 蓄電所の騒音・離隔の目安チェッカー
    { url: `${siteConfig.url}/tools/noise-check`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    // T7 実装便（2026-10-15）: 蓄電所 残存価値の試算
    { url: `${siteConfig.url}/tools/residual-value`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    // 訂正履歴便（2026-10-16）: 訂正・表示の停止の記録の一覧
    { url: `${siteConfig.url}/corrections`, lastModified: now, changeFrequency: 'weekly', priority: 0.5 },
    // Sprint 4 後半 (業界分析 4ハブ集約 index)
    { url: `${siteConfig.url}/industry`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    // Sprint 5 開始準備 (業界レポート2026 プレビュー版)
    { url: `${siteConfig.url}/reports`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteConfig.url}/reports/2026`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    // Sprint 5 開始準備 (火災・トラブル事例DB シード版)
    { url: `${siteConfig.url}/incidents`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    // Buyer プレイヤー別 4ページ (2026-05-25 再設計、priority 0.9)
    { url: `${siteConfig.url}/buyer/new-entry`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${siteConfig.url}/buyer/investor`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${siteConfig.url}/buyer/landowner`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${siteConfig.url}/buyer/factory-commercial`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    // Buyer 収益深掘り (市場別、残置 priority 0.7)
    { url: `${siteConfig.url}/buyer/capacity-market`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${siteConfig.url}/buyer/balancing-market`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${siteConfig.url}/buyer/ppa-offtake`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${siteConfig.url}/seller/manufacturer`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${siteConfig.url}/seller/epc`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${siteConfig.url}/seller/developer`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${siteConfig.url}/seller/reuse-secondhand`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    // 更新履歴（主な公開と更新）。達成記念の詳細 4 枚は 2026-10-26 から 301（next.config.js）なので載せない
    { url: `${siteConfig.url}/milestones`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    // Sprint 4 後半 (依頼AP、業界唯一 業界カオスマップ)
    { url: `${siteConfig.url}/map/industry-chaos`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    // Sprint 4 後半 (依頼AN、業界唯一 JEPX ハブ)
    { url: `${siteConfig.url}/market/jepx`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    // 英語版の 2 本目（2026-12-12）: JEPX スポット価格ハブの英語版
    { url: `${siteConfig.url}/en/market/jepx`, lastModified: now, changeFrequency: 'daily', priority: 0.6 },
    // EIC Data 統合 (マーケットデータダッシュボード、29 系列)
    { url: `${siteConfig.url}/dashboard/market`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    // Sprint 4 後半 (依頼BC、業界唯一 海外5市場ハブ)
    { url: `${siteConfig.url}/global`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${siteConfig.url}/global/us`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteConfig.url}/global/eu`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteConfig.url}/global/cn`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteConfig.url}/global/in`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteConfig.url}/global/au`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    // Sprint 4 後半 (依頼BF、業界唯一 トラッカー4種)
    { url: `${siteConfig.url}/tracker`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: `${siteConfig.url}/tracker/subsidy`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: `${siteConfig.url}/tracker/grid`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: `${siteConfig.url}/tracker/ag`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: `${siteConfig.url}/tracker/pf`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    // 2026-05-28 需給調整 約定価格トラッカー (業界唯一性 #15)
    { url: `${siteConfig.url}/tracker/imbalance`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    // 2026-10-14 T8 実装便: 需給調整市場 制度変更トラッカー
    { url: `${siteConfig.url}/tracker/balancing-rules`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    // 売買事例の一覧便（2026-11-10）: 蓄電所の売買・出資 公表事例（balancing-rules と同じく monthly・0.8）
    { url: `${siteConfig.url}/tracker/deals`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    // Task 51 追加: /contact 6ページ (index + 5区分)
    { url: `${siteConfig.url}/contact`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteConfig.url}/contact/buyer`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${siteConfig.url}/contact/seller`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${siteConfig.url}/contact/media`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${siteConfig.url}/contact/investor`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${siteConfig.url}/contact/advisor`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    // Sprint 6 追加: /anken 流通案件サンプルページ（2026-06-10 index公開）
    { url: `${siteConfig.url}/anken`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    // /anken の下の 4 ページ（index, follow なのに sitemap に無かった・入口の掃除と計測便 2026-10-17）
    { url: `${siteConfig.url}/anken/buy`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteConfig.url}/anken/sell`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteConfig.url}/anken/flow`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteConfig.url}/anken/faq`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteConfig.url}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${siteConfig.url}/about/supervisor`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${siteConfig.url}/editorial-policy`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    // データと計算方法の便（2026-12-08）
    { url: `${siteConfig.url}/methodology`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${siteConfig.url}/privacy`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${siteConfig.url}/terms`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
  ];

  const safeFetch = async <T,>(fn: () => Promise<T[]>): Promise<T[]> => {
    try { return await fn(); } catch { return []; }
  };

  const [explainer, glossary, subsidies, projects, news, info, operators, links, substations, prefectures] = await Promise.all([
    safeFetch(getAllExplainer),
    safeFetch(getAllGlossary),
    safeFetch(getAllSubsidies),
    safeFetch(getAllProjects),
    safeFetch(getIndustryNews),
    safeFetch(getSiteInfo),
    safeFetch(getAllOperators),
    safeFetch(getAllLinks),
    safeFetch(() => getAllSubstations()),
    safeFetch(getAvailablePrefectures),
  ]);

  // 低圧投資家ガイド記事は /explainer には出さず /lv/invest/[slug] を正とする（W2・canonical と整合）
  const explainerPublic = explainer.filter((a) => !isLvInvestExplainer(a));
  const explainerUrls: MetadataRoute.Sitemap = explainerPublic.map((a) => ({
    url: `${siteConfig.url}/explainer/${a.slug}`,
    lastModified: new Date(explainerShownUpdatedAt(a.slug, a.updatedAt) ?? a.updatedAt),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));
  // 低圧投資家ガイド 記事（/lv/invest/[slug]・W2）
  const lvInvestUrls: MetadataRoute.Sitemap = explainer
    .filter((a) => isLvInvestExplainer(a))
    .map((a) => ({
      url: `${siteConfig.url}/lv/invest/${a.slug}`,
      lastModified: new Date(a.updatedAt),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }));
  // カテゴリ別 SSRハブ（/explainer/category/[category]・件数>0のみ・/news ハブと同方式）
  const explainerGroupCounts = countByGroupUnion(explainerPublic);
  const explainerCategoryUrls: MetadataRoute.Sitemap = EXPLAINER_HUB_GROUPS.filter(
    (g) => (explainerGroupCounts[g] || 0) > 0
  ).map((g) => ({
    url: `${siteConfig.url}/explainer/category/${encodeURIComponent(g)}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));
  // 301統合済スラッグは sitemap から除外（L-EIC-021）
  // P1 batch1 追加（2026-06-19）: Rule A 30件 + Rule B 100件 + 既存 2件 = 132件
  const GLOSSARY_SITEMAP_DENYLIST = new Set([
    // 低圧クラスタ Stage5（2026-07-19）: 低圧リソース重複解消（301→low-voltage-resource-term）
    'low-voltage-resource',
    // 既存（§3.5 炭素価格クラスタ）
    'eu-ets-detail', 'carbon-pricing-detail',
    // Rule A: -detail スタブ
    'capex-detail', 'ccs-detail', 'curtailment-detail', 'c-rate-detail', 'dscr-detail',
    'eu-battery-regulation-detail', 'iec-detail', 'ieee-detail', 'iot-detail',
    'mezzanine-detail', 'npv-detail', 'opex-detail', 'ppa-detail', 're100-detail',
    'scada-detail', 'spinning-reserve-detail', 'v2l-detail', 'aggregator-detail',
    'operating-lease-detail', 'green-bond-detail', 'container-bess-detail',
    'corporate-ppa-detail', 'finance-lease-detail', 'microgrid-detail', 'substation-detail',
    'tokyo-subsidy-detail', 'offshore-wind-detail', 'grid-scale-battery-detail',
    'decarbonization-leading-region-detail', 'battery-passport-detail',
    // Rule B: term 正規化重複
    'ah-detail',
    'bcp-detail', 'bcp-business-continuity-plan',
    'bems',
    'bess-battery-energy-storage-system', 'bess-detail-2',
    'bms-detail', 'bms-battery-management-system',
    'blackstart-detail',
    'bloomberg-nef',
    'caiso-california',
    'derms-detail',
    'dod-depth-of-discharge',
    'dr-demand-response', 'dr-detail',
    'ems-detail', 'ems-energy-management-system',
    'ercot-texas',
    'ess-detail',
    'enerc-catl-product',
    'ferc-usa',
    'ffr',
    'frt',
    'gwh-detail',
    'hems',
    'iea-international',
    'ira-usa-detail',
    'irr',
    'j-credit-japan',
    'jera-japan',
    'lfp-battery-detail',
    'mtbf-mean-time-between-failures',
    'mttr-mean-time-to-repair',
    'mwh-detail',
    'nedo',
    'om-operation-maintenance',
    'occto-japan-org', 'occto',
    'pbt',
    'pcs-detail',
    'pjm-interconnection',
    'powertitan-sungrow',
    'repower-eu',
    'rul-remaining-life',
    'sii',
    'sla-detail',
    'soc-state-of-charge',
    'soh-state-of-health',
    'spc', 'spc-special-purpose',
    'sustech-japan-ems',
    'tcfd-disclosure',
    'tensor-energy-ems',
    'ul-9540a-standard',
    'ul-9540-standard',
    'v2g-detail',
    'v2h-detail',
    'v2x-vehicle-to-x',
    'vpp-detail', 'vpp-virtual-power-plant',
    'kwh-unit-detail',
    'imbalance-fee-detail',
    'infra-fund',
    'gas-venting',
    'cobalt-resource',
    'day-ahead-market',          // #93 反転: spot-market が canonical
    'nickel-resource',
    'peak-cutting',
    'peak-shifting',
    'main-auction-jp',
    'lithium-resource',
    'tso-japan-detail',
    'mitsubishi-corporation',
    'marubeni-japan',
    'itochu-corporation',
    'sumitomo-corporation',
    'renewable-special-law',
    'renewable-surcharge',
    'fc-frequency-conv',
    'capacity-procurement-contract-amount',
    'performance-warranty',
    'fire-service-law',
    'specified-wholesale-supply-business',
    'ministry-of-environment',
    'dispatch-resource',         // #112 反転: dispatch-command-source が canonical
    'power-generation-business',
    'availability-rate',
    'jeac-9701',
    'meti',
    'earthquake-resistant-design',
    'local-subsidy',
    'chikudensho',
    'trial-operation',
    'additional-auction-jp',
    'kansai-electric',
    'setback-distance', 'separation-distance', // #123 反転: fire-separation-distance が canonical
    'chief-engineer-elec',
    'electricity-business-law',
    'non-fossil-value-market',
    // P1 batch2: Rule C — english 正規化重複統合（2026-06-21）
    // 除外: lfp / transformer-ai
    'cbi-standard-2',
    'fit-feed-in-tariff',
    'tesla-megapack-product',
    're100-detail-2', 're100-japan',
    'non-firm-detail',
    'multi-use-detail',
  ]);
  const glossaryUrls: MetadataRoute.Sitemap = glossary
    // P4 B-3: GLOSSARY_301 元slugは自動除外（手動DENYLISTとのunion・追補時の反映漏れ防止 L-EIC-021）
    .filter((g) => !GLOSSARY_SITEMAP_DENYLIST.has(g.slug) && !GLOSSARY_301_SOURCE_SLUGS.has(g.slug) && !GLOSSARY_DISPLAY_EXCLUDED_SLUGS.has(g.slug))
    .map((g) => ({
      url: `${siteConfig.url}/glossary/${g.slug}`,
      lastModified: new Date(g.updatedAt),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    }));
  const subsidyUrls: MetadataRoute.Sitemap = subsidies.map((s) => ({
    url: `${siteConfig.url}/subsidies/${s.slug}`,
    lastModified: new Date(s.updatedAt),
    changeFrequency: 'weekly' as const,
    priority: 0.6,
  }));
  // B-1 sitemap衛生（#109拡張・2026-08-07）: 301統合元（middlewareが301）と noindex（EXCLUDED）を除外
  const projectUrls: MetadataRoute.Sitemap = projects
    .filter((p) => !isListExcludedProject(p.slug))
    .map((p) => ({
      url: `${siteConfig.url}/projects/${p.slug}`,
      lastModified: new Date(p.updatedAt),
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    }));
  // 県別の蓄電所一覧便（2027-01）: /projects/prefecture/<県>（蓄電所が 1 件以上ある県だけ・県の決め方は /projects と同じ prefOf）。
  //   lastModified はその県の蓄電所の updatedAt のうち、いちばん新しい日時
  const projectPrefLatest = new Map<string, string>();
  for (const p of projects) {
    if (isListExcludedProject(p.slug)) continue;
    const pref = prefOf(p.prefecture);
    if (!pref) continue;
    const cur = projectPrefLatest.get(pref);
    if (!cur || p.updatedAt > cur) projectPrefLatest.set(pref, p.updatedAt);
  }
  const projectPrefUrls: MetadataRoute.Sitemap = Array.from(projectPrefLatest, ([pref, latest]) => ({
    url: `${siteConfig.url}${projectsPrefPagePath(pref)}`,
    lastModified: new Date(latest),
    changeFrequency: 'weekly' as const,
    priority: 0.6,
  }));
  const newsUrls: MetadataRoute.Sitemap = news.map((n) => ({
    url: `${siteConfig.url}/news/${n.slug}`,
    lastModified: new Date(n.updatedAt),
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));
  // カテゴリ別・年別 SSRハブ（/news/category/[category], /news/archive/[year]）
  // 件数>0 のみ収録。非ASCIIカテゴリは encodeURIComponent（sitemap の URL は実 URL）。
  const newsCatCounts = newsCountByCategory(news);
  const newsCategoryUrls: MetadataRoute.Sitemap = NEWS_HUB_CATEGORIES.filter(
    (c) => (newsCatCounts[c] || 0) > 0
  ).map((c) => ({
    url: `${siteConfig.url}/news/category/${encodeURIComponent(c)}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));
  const newsYearUrls: MetadataRoute.Sitemap = newsYearList(news).map((y) => ({
    url: `${siteConfig.url}/news/archive/${y.year}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.6,
  }));
  const infoUrls: MetadataRoute.Sitemap = info.map((n) => ({
    url: `${siteConfig.url}/info/${n.slug}`,
    lastModified: new Date(n.updatedAt),
    changeFrequency: 'monthly' as const,
    priority: 0.5,
  }));
  // 2026-08-23: 抽出断片（301元）は sitemap から除外（middleware が正エントリへ 301）
  const operatorUrls: MetadataRoute.Sitemap = operators.filter((o) => !isExcludedOperator(o.slug)).map((o) => ({
    url: `${siteConfig.url}/operators/${o.slug}`,
    lastModified: new Date(o.updatedAt),
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }));

  // Op4④(2026-08-20): 都道府県別 事業者一覧（実データのある実在都道府県のみ・実カウント）
  const operatorPrefUrls: MetadataRoute.Sitemap = [...new Set(
    (operatorCategoryIndex as Array<{ prefecture: string | null }>)
      .map((o) => o.prefecture)
      .filter((p): p is string => Boolean(p) && REAL_PREFECTURES.has(p as string))
  )].map((pref) => ({
    url: `${siteConfig.url}/operators/pref/${pref}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.6,
  }));
  // Lc-3 ■2: 除外エントリは sitemap からも外す（noindex と矛盾させない）
  const linkUrls: MetadataRoute.Sitemap = links.filter((l) => !isExcludedLink(l.slug)).map((l) => ({
    url: `${siteConfig.url}/links/${l.slug}`,
    lastModified: now,
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }));
  // 名称非公開の 23 件は noindex なので載せない（小さな直し便・2026-11-05）。凍結は getAllSubstations が既に外している（2026-11-07 から noindex）。
  // 判定は substation-noindex.ts の 1 か所（page.tsx の robots と同じ）
  const substationUrls: MetadataRoute.Sitemap = substations.filter((s) => !isNoindexSubstation(s)).map((s) => ({
    url: `${siteConfig.url}/grid/${s.slug}`,
    lastModified: s.last_updated ? new Date(s.last_updated) : now,
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }));
  // v25: 都道府県別ページ
  const prefectureUrls: MetadataRoute.Sitemap = prefectures.map((p) => ({
    url: `${siteConfig.url}/grid/prefecture/${encodeURIComponent(p)}`,
    lastModified: now,
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }));

  // JEPX 週次マーケットメモ（週次メモの便・2026-12-06）: 入口と号。lastmod は、その週の日曜（見どころを後から足した号は書いた日）。
  //   ビルドのたびに変わる日付にしない（中身が同じなのに毎日「更新」と言わない）。号が 1 本も無いときは入口だけ（生成時刻）。
  //   時刻は JST の朝 9 時（＝UTC の 0 時。XML に出る日付が JST の日付と同じになる。号が出るのは日曜の朝の再ビルド）。
  const weeklyWeeks = marketWeeklyWeeks();
  const jstMorning = (ymd: string) => new Date(`${ymd}T09:00:00+09:00`);
  const marketWeeklyUrls: MetadataRoute.Sitemap = [
    {
      url: `${siteConfig.url}/market/weekly`,
      lastModified: weeklyWeeks.length > 0 ? jstMorning(marketWeeklyLastmod(weeklyWeeks[0])) : now,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    },
    ...weeklyWeeks.map((m) => ({
      url: `${siteConfig.url}/market/weekly/${m}`,
      lastModified: jstMorning(marketWeeklyLastmod(m)),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
    // 英語版（英語版の便・2026-12-11）: 日本語版と同じ号・同じ lastmod
    {
      url: `${siteConfig.url}/en/market/weekly`,
      lastModified: weeklyWeeks.length > 0 ? jstMorning(marketWeeklyLastmod(weeklyWeeks[0])) : now,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    },
    ...weeklyWeeks.map((m) => ({
      url: `${siteConfig.url}/en/market/weekly/${m}`,
      lastModified: jstMorning(marketWeeklyLastmod(m)),
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    })),
  ];

  // 蓄電所マーケット月報（月報の便・2026-12-07）: 入口と号。lastmod は、号が出る日（月が終わった次の日。月の読みものを後から足した号は書いた日）。
  //   週次メモと同じく、ビルドのたびに変わる日付にしない。号が 1 本も無いときは入口だけ（生成時刻）。
  const monthlyMonths = marketMonthlyMonths();
  const marketMonthlyUrls: MetadataRoute.Sitemap = [
    {
      url: `${siteConfig.url}/market/monthly`,
      lastModified: monthlyMonths.length > 0 ? jstMorning(marketMonthlyLastmod(monthlyMonths[0])) : now,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    ...monthlyMonths.map((m) => ({
      url: `${siteConfig.url}/market/monthly/${m}`,
      lastModified: jstMorning(marketMonthlyLastmod(m)),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
    // 英語版の 3 本目（2026-12-12）: 入口と号。lastmod は日本語版の同じページと同じ
    {
      url: `${siteConfig.url}/en/market/monthly`,
      lastModified: monthlyMonths.length > 0 ? jstMorning(marketMonthlyLastmod(monthlyMonths[0])) : now,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    },
    ...monthlyMonths.map((m) => ({
      url: `${siteConfig.url}/en/market/monthly/${m}`,
      lastModified: jstMorning(marketMonthlyLastmod(m)),
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    })),
  ];

  return [
    ...staticUrls,
    ...marketWeeklyUrls,
    ...marketMonthlyUrls,
    ...newsCategoryUrls,
    ...newsYearUrls,
    ...newsUrls,
    ...infoUrls,
    ...explainerCategoryUrls,
    ...explainerUrls,
    ...lvInvestUrls,
    ...glossaryUrls,
    ...subsidyUrls,
    ...projectUrls,
    ...operatorUrls,
    ...operatorPrefUrls,
    ...linkUrls,
    ...substationUrls,
    ...prefectureUrls,
    ...projectPrefUrls,
  ];
}

/**
 * 1/20 セミナー案内ページの定数（An-2・2026-12-28）
 *
 * page.tsx は App Router の制約で既定以外の export を持てないため、テスト
 * （scripts/test-site-announcements.ts）から読む値はここに置く（前例 An-1 と同じ形）。
 * 一次: https://pps-net.org/seminar/183704（2026-12-28 取得）
 */
export const SEMINAR_SLUG = 'seminar-ai-datacenter-power-2027-01-20';
export const PPS_PAGE = 'https://pps-net.org/seminar/183704';
/** utm は前例（seminar_bess_investment_20261014）の形式に揃える */
export const PPS_URL = `${PPS_PAGE}?utm_source=bess-net&utm_medium=referral&utm_campaign=seminar_ai_datacenter_power_20270120`;
export const STARTS_AT = '2027-01-20T12:00:00+09:00';
/** 開催終了時刻。これ以降は「開催は終了しました」に切り替え、申込の案内を外す */
export const ENDS_AT = '2027-01-20T12:50:00+09:00';
/** 案内ページに出す掲載日（本番に出した日・JST）。実行日が違うときは、この 1 行だけ直す */
export const POSTED_ON = '2026-12-28';

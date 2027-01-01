/**
 * 更新の予定表（いまの運用）＋ 次回の予定日の計算
 *
 * はじめの設計は D-018（SOP 設計 v1・2026-05-30）の 5 リズム。2027-01-01 に、いまの運用に合わせて書き直した:
 *   - 毎日（自動）: 毎朝の再ビルド（2026-11-10 から）
 *   - 週 3 回（月・水・金）: ニュースの便（2026-12-28 から）
 *   - 毎週: 月曜＝補助金の巡回とデータ鮮度／金曜＝政策と「今週のまとめ」／週ごと＝解説の便・週次マーケットメモ
 *   - 毎月: 1 日＝月初の定例・月報（自動）／15 日＝系統空き容量の点検（2026-10-15 から）
 *   - 四半期（1・4・7・10 月の 1 日）・半期（6/30・12/31）・年 1 回・随時
 * このファイルを読むのは /ops/freshness（運用者向け・noindex）だけ。
 */

export type SopFrequency =
  | 'daily'              // 毎朝の自動の再ビルド
  | 'weekly-mon-wed-fri' // 月・水・金
  | 'weekly-monday'
  | 'weekly-friday'
  | 'weekly'             // 週ごと（曜日は決めていない。次回は次の月曜で出す）
  | 'monthly-1st'
  | 'monthly-15th'
  | 'quarterly-1st'      // 1/4/7/10 月 1 日
  | 'semi-annual-end'    // 6/30 と 12/31
  | 'yearly'
  | 'ad-hoc';            // 随時

export interface SopEntry {
  id: string;          // 'subsidies' / 'policy-calendar' / ...
  url: string;         // '/subsidies'
  label: string;       // '補助金'
  frequency: SopFrequency;
  persona: string;     // 担当（'ユウ' / '自動' など）
  sopDocPath?: string; // 手順書への参照（オプション）
  notes?: string;
}

export const SOP_ENTRIES: SopEntry[] = [
  // 毎日（自動）
  { id: 'market-jepx', url: '/market/jepx', label: 'JEPX スポット価格', frequency: 'daily', persona: '自動',
    notes: '毎朝の再ビルドで前日分まで（2026-11-10 から）' },
  { id: 'dashboard-market', url: '/dashboard/market', label: 'マーケットデータのダッシュボード', frequency: 'daily', persona: '自動',
    notes: '毎朝の再ビルド' },
  // 週 3 回（月・水・金）
  { id: 'news', url: '/news', label: 'ニュース', frequency: 'weekly-mon-wed-fri', persona: 'ユウ',
    sopDocPath: '02_計画・運営/ニュース月次キュレーション_標準手順SOP_2026-05-23.md',
    notes: '月・水・金 16:40 に下書き → GO（週 3 回は 2026-12-28 から）' },
  // 毎週 月曜
  { id: 'subsidies', url: '/subsidies', label: '補助金', frequency: 'weekly-monday', persona: 'ユウ',
    notes: '公募の巡回（2026-06-01 から）。毎月 1 日に総点検' },
  { id: 'freshness-check', url: '/ops/freshness', label: 'データ鮮度チェック', frequency: 'weekly-monday', persona: 'ユウ',
    notes: 'catalog の SLA 違反の検知' },
  // 毎週 金曜
  { id: 'policy-calendar-weekly', url: '/policy-calendar', label: '政策・法制度カレンダー', frequency: 'weekly-friday', persona: 'ユウ',
    notes: '審議会・意見募集（2026-06-05 から）' },
  { id: 'news-weekly-summary', url: '/news', label: 'ニュース「今週のまとめ」', frequency: 'weekly-friday', persona: 'ユウ',
    notes: '2026-12-26 から' },
  // 毎週（週ごと）
  { id: 'explainer', url: '/explainer', label: '解説（見直しと新しい記事）', frequency: 'weekly', persona: 'ユウ',
    notes: '週ごとの便（2026-12-24 から）。見直しは 2027 年 3 月末まで・新しい記事は月 10 本の計画' },
  { id: 'market-weekly', url: '/market/weekly', label: 'JEPX 週次マーケットメモ', frequency: 'weekly', persona: '自動',
    notes: '7 日分がそろうと号が増える（2026-12-07 公開）' },
  // 毎月 1 日
  { id: 'market-monthly', url: '/market/monthly', label: '蓄電所ネット月報', frequency: 'monthly-1st', persona: '自動',
    notes: '月が終わった翌日に号が増える（2026-12-07 公開）' },
  { id: 'glossary', url: '/glossary', label: '用語集（5 語ほど）', frequency: 'monthly-1st', persona: 'ユウ',
    notes: '月初の定例（月 5 語の計画は 2026 年 11 月から）' },
  { id: 'events', url: '/events', label: 'イベント', frequency: 'monthly-1st', persona: 'ユウ',
    notes: '月初の定例' },
  { id: 'policy-calendar-monthly', url: '/policy-calendar', label: '政策カレンダー 月次の総括', frequency: 'monthly-1st', persona: 'ユウ' },
  // 毎月 15 日
  { id: 'grid', url: '/grid', label: '系統空き容量（点検）', frequency: 'monthly-15th', persona: 'ユウ',
    notes: '古くなった会社から更新（1 回 2 社まで・2026-10-15 から）' },
  // 四半期 初頭
  { id: 'grid-review', url: '/grid', label: '系統空き容量（全体の見直し）', frequency: 'quarterly-1st', persona: 'ユウ' },
  { id: 'operators', url: '/operators', label: '事業者ナビ', frequency: 'quarterly-1st', persona: 'ユウ',
    notes: '件数は蓄電所一覧・ニュースから自動で数え直す' },
  { id: 'industry-chaos', url: '/map/industry-chaos', label: '業界カオスマップ', frequency: 'quarterly-1st', persona: 'ユウ' },
  { id: 'incidents-review', url: '/incidents', label: '火災・トラブル事例（四半期の見直し）', frequency: 'quarterly-1st', persona: 'ユウ',
    notes: '事例が出たときは、そのつど足す' },
  // 半期 末日
  { id: 'global', url: '/global', label: '海外 5 市場', frequency: 'semi-annual-end', persona: 'ユウ' },
  { id: 'faq', url: '/faq', label: 'よくある質問', frequency: 'semi-annual-end', persona: 'ユウ',
    notes: '制度が変わったときは、そのつど直す' },
  // 年 1 回
  { id: 'reports', url: '/reports', label: '業界レポート', frequency: 'yearly', persona: 'ユウ',
    notes: '2027 年版は 2〜3 月に公開の予定' },
  // 随時
  { id: 'projects', url: '/projects', label: '蓄電所一覧', frequency: 'ad-hoc', persona: 'ユウ',
    notes: 'ニュースに合わせて週 1〜3 回' },
  { id: 'tracker-deals', url: '/tracker/deals', label: '売買・出資の公表事例', frequency: 'ad-hoc', persona: 'ユウ' },
  { id: 'tracker-balancing-rules', url: '/tracker/balancing-rules', label: '需給調整市場の制度変更', frequency: 'ad-hoc', persona: 'ユウ' },
  { id: 'tools', url: '/tools', label: '道具（試算・診断）', frequency: 'ad-hoc', persona: 'ユウ' },
  { id: 'lv', url: '/lv', label: '低圧の蓄電所', frequency: 'ad-hoc', persona: 'ユウ' },
  { id: 'corrections', url: '/corrections', label: '訂正履歴', frequency: 'ad-hoc', persona: 'ユウ',
    notes: '直しのつど' },
];

/** 与えられた日付から次の指定曜日の日付を返す（JST 想定） */
function nextWeekday(from: Date, targetDay: number): Date {
  const result = new Date(from);
  const diff = (targetDay - result.getDay() + 7) % 7 || 7;
  result.setDate(result.getDate() + diff);
  return result;
}

/** 次の月初 1 日 */
function nextFirstOfMonth(from: Date): Date {
  const r = new Date(from.getFullYear(), from.getMonth() + 1, 1);
  return r;
}

/** あす（毎朝の再ビルド） */
function nextDay(from: Date): Date {
  return new Date(from.getFullYear(), from.getMonth(), from.getDate() + 1);
}

/** 次の月・水・金のうち、いちばん近い日 */
function nextMonWedFri(from: Date): Date {
  const c = [nextWeekday(from, 1), nextWeekday(from, 3), nextWeekday(from, 5)];
  return c.reduce((a, b) => (a < b ? a : b));
}

/** 次の 15 日 */
function nextFifteenth(from: Date): Date {
  const c = new Date(from.getFullYear(), from.getMonth(), 15);
  return c > from ? c : new Date(from.getFullYear(), from.getMonth() + 1, 15);
}

/** 次の四半期初頭 1 日（1/4/7/10 月） */
function nextQuarterFirst(from: Date): Date {
  const m = from.getMonth(); // 0-11
  const nextQuarterMonth = [3, 6, 9, 0][Math.floor(m / 3)];  // 0→3, 3→6, 6→9, 9→0
  const nextYear = m >= 9 ? from.getFullYear() + 1 : from.getFullYear();
  const candidate = new Date(nextYear, nextQuarterMonth, 1);
  return candidate > from ? candidate : new Date(nextYear, 3, 1);
}

/** 次の半期末日（6/30 or 12/31） */
function nextSemiAnnualEnd(from: Date): Date {
  const y = from.getFullYear();
  const jun30 = new Date(y, 5, 30);
  const dec31 = new Date(y, 11, 31);
  if (from < jun30) return jun30;
  if (from < dec31) return dec31;
  return new Date(y + 1, 5, 30);
}

/** 次の年次（業界レポートは 2〜3 月に公開の予定＝3/31 を目安にする） */
function nextYearReport(from: Date): Date {
  const y = from.getFullYear();
  const target = new Date(y, 2, 31);
  return from < target ? target : new Date(y + 1, 2, 31);
}

/** 次回更新予定日 ISO 文字列を返す */
export function nextScheduledAt(entry: SopEntry, now: Date = new Date()): string | null {
  switch (entry.frequency) {
    case 'daily':            return nextDay(now).toISOString();
    case 'weekly-mon-wed-fri': return nextMonWedFri(now).toISOString();
    case 'weekly-monday':    return nextWeekday(now, 1).toISOString();   // 月=1
    case 'weekly-friday':    return nextWeekday(now, 5).toISOString();   // 金=5
    case 'weekly':           return nextWeekday(now, 1).toISOString();   // 週ごと＝次の月曜で出す
    case 'monthly-1st':      return nextFirstOfMonth(now).toISOString();
    case 'monthly-15th':     return nextFifteenth(now).toISOString();
    case 'quarterly-1st':    return nextQuarterFirst(now).toISOString();
    case 'semi-annual-end':  return nextSemiAnnualEnd(now).toISOString();
    case 'yearly':           return nextYearReport(now).toISOString();
    case 'ad-hoc':           return null;
  }
}

/** 表示用日本語ラベル */
export const FREQ_LABEL: Record<SopFrequency, string> = {
  'daily':              '毎日（自動）',
  'weekly-mon-wed-fri': '週 3 回（月・水・金）',
  'weekly-monday':      '毎週（月曜）',
  'weekly-friday':      '毎週（金曜）',
  'weekly':             '毎週',
  'monthly-1st':        '毎月（1 日）',
  'monthly-15th':       '毎月（15 日）',
  'quarterly-1st':      '四半期（1・4・7・10 月の 1 日）',
  'semi-annual-end':    '半期（6/30・12/31）',
  'yearly':             '年 1 回',
  'ad-hoc':             '随時',
};

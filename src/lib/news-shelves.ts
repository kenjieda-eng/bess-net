/**
 * src/lib/news-shelves.ts — /news の上の枠の判定（ニュースのページの直し便・2026-12-25）
 * React も microCMS も読まない。検査: scripts/verify-news-related.ts。
 */

/** 「今週のまとめ」を出す日数（いちばん新しい記事の日から、この日数より前のまとめは出さない） */
export const WEEKLY_FRESH_DAYS = 10;

/** 記事の中でいちばん新しい publishedAt（1 本も無ければ空） */
export function latestPublishedAt(items: ReadonlyArray<{ publishedAt?: string | null }>): string {
  let best = '';
  let bestMs = -Infinity;
  for (const it of items) {
    const ms = it.publishedAt ? new Date(it.publishedAt).getTime() : NaN;
    if (!Number.isNaN(ms) && ms > bestMs) {
      bestMs = ms;
      best = it.publishedAt as string;
    }
  }
  return best;
}

/** まとめの日が、いちばん新しい記事の日から days 日以内か（どちらかの日付が読めなければ false＝出さない） */
export function isFreshWeekly(weeklyAt: string | null | undefined, newestAt: string | null | undefined, days: number): boolean {
  const w = weeklyAt ? new Date(weeklyAt).getTime() : NaN;
  const n = newestAt ? new Date(newestAt).getTime() : NaN;
  if (Number.isNaN(w) || Number.isNaN(n)) return false;
  return n - w <= days * 24 * 60 * 60 * 1000;
}

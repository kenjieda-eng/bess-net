/**
 * src/lib/market-weekly-data.ts — JEPX 週次マーケットメモの生成物の読み口（ページとサイトマップが使う 1 か所）
 *
 * src/lib/generated/market-weekly.json は prebuild の build:market-weekly（scripts/precompute-market-weekly.ts）が毎ビルド書く。
 * ここは型を付けて渡すだけ（計算は src/lib/market-weekly.ts・#119）。
 * ★ブラウザの部品（'use client'）から import しない。
 */
import generated from '@/lib/generated/market-weekly.json';
import { addDays, type MarketWeeklyFile, type MarketWeeklyIssueData } from './market-weekly';

export const MARKET_WEEKLY = generated as unknown as MarketWeeklyFile;

/** 号がある週の月曜（新しい順） */
export function marketWeeklyWeeks(): readonly string[] {
  return MARKET_WEEKLY.weeks;
}

export function marketWeeklyIssue(monday: string): MarketWeeklyIssueData | null {
  return MARKET_WEEKLY.issues[monday] ?? null;
}

/**
 * サイトマップの lastmod に使う日（YYYY-MM-DD）: その週の日曜（受渡日）。見どころがあって、書いた日がそれより後ならその日。
 * ビルドのたびに変わる日付は使わない（中身が変わらないのに毎日「更新」と言わない）。
 */
export function marketWeeklyLastmod(monday: string): string {
  const sunday = addDays(monday, 6);
  const written = MARKET_WEEKLY.issues[monday]?.note?.written;
  return written && written > sunday ? written : sunday;
}

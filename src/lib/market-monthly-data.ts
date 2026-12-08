/**
 * src/lib/market-monthly-data.ts — 蓄電所マーケット月報の生成物の読み口（ページとサイトマップが使う 1 か所）
 *
 * src/lib/generated/market-monthly.json は prebuild の build:market-monthly（scripts/precompute-market-monthly.ts）が毎ビルド書く。
 * ここは型を付けて渡すだけ（計算は src/lib/market-monthly.ts・#119）。
 * ★ブラウザの部品（'use client'）から import しない。
 */
import generated from '@/lib/generated/market-monthly.json';
import siteGenerated from '@/lib/generated/market-monthly-site.json';
import { monthIssueDay, type MarketMonthlyFile, type MarketMonthlyIssueData } from './market-monthly';
import type { MarketMonthlySiteFile, MonthSite } from './market-monthly-site';

export const MARKET_MONTHLY = generated as unknown as MarketMonthlyFile;

/** 号がある月（YYYY-MM・新しい順） */
export function marketMonthlyMonths(): readonly string[] {
  return MARKET_MONTHLY.months;
}

/** 号の「当サイトの一覧から」の節（月報便その2）。prebuild の build:market-monthly-site が毎ビルド書く */
export const MARKET_MONTHLY_SITE = siteGenerated as unknown as MarketMonthlySiteFile;
export function marketMonthlySite(month: string): MonthSite | null {
  return MARKET_MONTHLY_SITE.months[month] ?? null;
}

export function marketMonthlyIssue(month: string): MarketMonthlyIssueData | null {
  return MARKET_MONTHLY.issues[month] ?? null;
}

/**
 * サイトマップの lastmod に使う日（YYYY-MM-DD）: 号が出る日（月が終わった次の日）。月の読みものがあって、書いた日がそれより後ならその日。
 * ビルドのたびに変わる日付は使わない（中身が変わらないのに毎日「更新」と言わない）。
 */
export function marketMonthlyLastmod(month: string): string {
  const day = monthIssueDay(month);
  const written = MARKET_MONTHLY.issues[month]?.note?.written;
  return written && written > day ? written : day;
}

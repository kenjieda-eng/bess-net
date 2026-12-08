/**
 * src/components/MarketReportLinks.tsx — 週次メモと月報への入口（市場のページの直しの便・2026-12-08）
 *
 * それまで週次メモと月報へのリンクはフッターにしか無かった（12/8 の本番で確かめた）。
 * トップ（今週の動き）・業界分析ハブ・マーケットデータ（ヘッダーの「マーケット」の行き先）に、最新の号への入口を置く。
 * 号の代表値（システムプライスの平均と前との差）は、号のページの題名と同じ関数（diffPhrase）で出す（#119）。
 *
 * - 数字は prebuild の生成物（market-weekly.json・market-monthly.json）から。描画のときに外を読まない（鉄則 #2）。
 * - 号が 1 本も無いときは何も出さない。
 * - JEPX の値を出すので、出所の行（週次メモの号と同じ notice_lines）を箱の中に必ず出す（JEPX は出所の明示が利用の条件）。
 * ★サーバの部品（'use client' を付けない。生成物を import するため）。
 */
import Link from 'next/link';
import { MARKET_WEEKLY, marketWeeklyIssue, marketWeeklyWeeks } from '@/lib/market-weekly-data';
import { marketMonthlyIssue, marketMonthlyMonths } from '@/lib/market-monthly-data';
import { diffPhrase, fmt2, weekRangeLabel } from '@/lib/market-weekly';
import { issueLabel } from '@/lib/market-monthly';
import { jepxNoticeLines } from '@/lib/eic-license';

export default function MarketReportLinks({ level = 2 }: { level?: 2 | 3 }) {
  const week = marketWeeklyWeeks()[0];
  const weekly = week ? marketWeeklyIssue(week) : null;
  const month = marketMonthlyMonths()[0];
  const monthly = month ? marketMonthlyIssue(month) : null;
  if (!weekly && !monthly) return null;
  const H = level === 2 ? 'h2' : 'h3';
  const weekDiff = weekly ? diffPhrase(weekly.report.system, '前の週') : null;
  const monthDiff = monthly ? diffPhrase(monthly.report.system, '前の月') : null;

  return (
    <section className="mrl" aria-label="JEPX の週次メモと月報">
      <H className="mrl-h">スポット市場の週次メモと月報（JEPX）</H>
      <ul className="mrl-list">
        {weekly && week ? (
          <li>
            <Link href={`/market/weekly/${week}`}>JEPX 週次マーケットメモ {weekRangeLabel(week)}</Link>
            <span className="mrl-num">
              システムプライスの週平均 {fmt2(weekly.report.system.spot)} 円/kWh{weekDiff ? `（${weekDiff}）` : ''}
            </span>
          </li>
        ) : null}
        {monthly && month ? (
          <li>
            <Link href={`/market/monthly/${month}`}>蓄電所マーケット月報 {issueLabel(month)}</Link>
            <span className="mrl-num">
              システムプライスの月平均 {fmt2(monthly.report.system.spot)} 円/kWh{monthDiff ? `（${monthDiff}）` : ''}
            </span>
          </li>
        ) : null}
      </ul>
      <p className="mrl-more">
        <Link href="/market/weekly">週次メモの号の一覧</Link>
        {' ・ '}
        <Link href="/market/monthly">月報の号の一覧</Link>
        {' ・ '}
        <Link href="/market/jepx">JEPX スポット価格ハブ</Link>（日ごとの値）
      </p>
      <p className="mrl-src">
        {jepxNoticeLines(MARKET_WEEKLY.notice_lines.join('\n')).join(' ')} 週と月の平均と差は、当サイトが日ごとの値から計算しました。
      </p>
    </section>
  );
}

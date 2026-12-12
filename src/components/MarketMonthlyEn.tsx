/**
 * src/components/MarketMonthlyEn.tsx — 蓄電所マーケット月報の英語版の表示（サーバの部品・英語版の 3 本目・2026-12-12）
 *
 * 日本語版（src/components/MarketMonthly.tsx）と同じ生成物の数を、英語の見出しで並べる。計算はしない（棒の長さの割合だけ）。
 * 月の読みもの（編集部が書く節）は訳さず、日本語版の号へリンクする。当サイトの一覧から抜き出す節（制度・蓄電所・補助金）は、
 * 件数と表を英語の見出しで出し、蓄電所の名前・場所・事業者は日本語のまま（lang="ja"）出す。見た目の class は週次メモと同じ（mw-*）。
 * ★'use client' を付けない。
 */
import Link from 'next/link';
import { WEEKLY_LOW_THRESHOLD, fmt2, fmtSigned2 } from '@/lib/market-weekly';
import type { MarketMonthlyIssueData } from '@/lib/market-monthly';
import type { MonthSite } from '@/lib/market-monthly-site';
import { isClosedSubsidyStatus } from '@/lib/market-monthly-site';
import { fmtTotal } from '@/lib/projects-list';
import { WEEKLY_AREA_LABEL_EN, areasEn, daysEn, ymEn, ymdEn } from '@/lib/market-weekly-en';
import { SITE_STATUS_EN, bandLabelsEn, codEn, dayListEn, monthSentencesEn } from '@/lib/market-monthly-en';

function barPct(value: number | null, max: number): number {
  if (value === null || !(max > 0) || value <= 0) return 0;
  return Math.round((value / max) * 1000) / 10;
}

function Bar({ value, max }: { value: number | null; max: number }) {
  return (
    <span className="mw-bar-track" aria-hidden="true">
      <span className="mw-bar" style={{ width: `${barPct(value, max)}%` }} />
    </span>
  );
}

const daysCell = (n: number | null) => (n === null ? '—' : daysEn(n));
/** 出力・容量（空は「—」・0 は当サイトで未確認） */
const fmtMwEn = (n: number | null, unit: 'MW' | 'MWh') => (n == null ? '—' : n === 0 ? 'Not confirmed' : `${n.toLocaleString('en-US')} ${unit}`);

/** 1 号ぶんの本体（要点・表 4 つ・月の読みものへの案内）。level は見出しの段。issueMonths は号がある月（推移の表から英語版の号へつなぐ） */
export function MarketMonthlyIssueEn({ issue, level, issueMonths, jaHref }: { issue: MarketMonthlyIssueData; level: 2 | 3; issueMonths: readonly string[]; jaHref: string }) {
  const H = level === 2 ? 'h2' : 'h3';
  const r = issue.report;
  const maxTop8 = Math.max(0, ...r.rows.map((x) => x.top8 ?? 0));
  const maxTrend = Math.max(0, ...r.trend.map((t) => t.spotSystem));
  const bands = bandLabelsEn();
  const sentences = monthSentencesEn(r);

  return (
    <div className="mw-issue">
      <section className="mw-summary">
        <H className="mw-summary-title">Key figures this month</H>
        <ul className="mw-summary-list">
          {sentences.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <p className="mw-summary-note">
          This summary does not explain why prices moved and does not forecast them. A spread is a difference between observed market prices, not the actual earnings of a battery storage plant.
        </p>
      </section>

      <section className="mw-section">
        <H className="mw-h">Average price by area</H>
        <p className="mw-lead">Mean of the daily averages (simple mean of the 48 half-hourly prices) over the {r.days} delivery days of the month. Unit: JPY/kWh.</p>
        <div className="mw-table-wrap">
          <table className="mw-table">
            <thead>
              <tr>
                <th scope="col">Area</th>
                <th scope="col" className="num">
                  This month
                </th>
                <th scope="col" className="num">
                  Change from previous month
                </th>
                <th scope="col" className="num">
                  Previous month
                </th>
                <th scope="col" className="num">
                  Same month a year earlier
                </th>
              </tr>
            </thead>
            <tbody>
              {r.rows.map((x) => (
                <tr key={x.area} className={x.area === 'system' ? 'mw-row-system' : undefined}>
                  <th scope="row">{WEEKLY_AREA_LABEL_EN[x.area]}</th>
                  <td className="num mw-strong">{fmt2(x.spot)}</td>
                  <td className="num">{fmtSigned2(x.spotDiff)}</td>
                  <td className="num">{fmt2(x.spotPrev)}</td>
                  <td className="num">{fmt2(x.spotYearAgo)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mw-small">
          The previous month is {ymEn(r.prevMonth)}; the same month a year earlier is {ymEn(r.yearAgoMonth)}.
        </p>
      </section>

      <section className="mw-section">
        <H className="mw-h">Intraday spread (from a battery&apos;s point of view)</H>
        <p className="mw-lead">
          The 4-hour spread is the average of the 8 most expensive half-hours of the day minus the average of the 8 cheapest. The 2-hour spread uses the 4 most expensive and the 4 cheapest. The monthly value is the mean of the daily values. Unit: JPY/kWh.
        </p>
        <div className="mw-table-wrap">
          <table className="mw-table">
            <thead>
              <tr>
                <th scope="col">Area</th>
                <th scope="col" className="num">
                  4-hour spread
                </th>
                <th scope="col" aria-hidden="true" />
                <th scope="col" className="num">
                  Change from previous month
                </th>
                <th scope="col" className="num mw-wrap">
                  Same month a year earlier
                </th>
                <th scope="col" className="num">
                  2-hour spread
                </th>
                <th scope="col" className="num mw-wrap">
                  Days with bottom-8 average ≤ {WEEKLY_LOW_THRESHOLD} JPY
                </th>
              </tr>
            </thead>
            <tbody>
              {r.rows.map((x) => (
                <tr key={x.area} className={x.area === 'system' ? 'mw-row-system' : undefined}>
                  <th scope="row">{WEEKLY_AREA_LABEL_EN[x.area]}</th>
                  <td className="num mw-strong">
                    {fmt2(x.top8)}
                    {x.top8 !== null && x.top8Days < r.days ? <span className="mw-days"> ({daysEn(x.top8Days)})</span> : null}
                  </td>
                  <td className="mw-bar-cell">
                    <Bar value={x.top8} max={maxTop8} />
                  </td>
                  <td className="num">{fmtSigned2(x.top8Diff)}</td>
                  <td className="num">{fmt2(x.top8YearAgo)}</td>
                  <td className="num">{fmt2(x.top4)}</td>
                  <td className="num">{daysEn(x.lowDays)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mw-small">
          Spreads are calculated only for days with all 48 half-hourly prices. In a month with missing days, the number of days included is shown next to the value.
        </p>
      </section>

      <section className="mw-section">
        <H className="mw-h">System price: daily values</H>
        <p className="mw-lead">
          The daily average was highest on {dayListEn(r.systemMax.dates)} ({fmt2(r.systemMax.value)} JPY) and lowest on {dayListEn(r.systemMin.dates)} ({fmt2(r.systemMin.value)} JPY). The table below counts the days by the level of the daily average.
        </p>
        <div className="mw-table-wrap">
          <table className="mw-table">
            <thead>
              <tr>
                <th scope="col">Daily average (JPY/kWh)</th>
                <th scope="col" className="num">
                  This month
                </th>
                <th scope="col" className="num">
                  Previous month
                </th>
                <th scope="col" className="num">
                  Same month a year earlier
                </th>
              </tr>
            </thead>
            <tbody>
              {r.bands.map((b, i) => (
                <tr key={b.label}>
                  <th scope="row">{bands[i]}</th>
                  <td className="num mw-strong">{daysCell(b.days)}</td>
                  <td className="num">{daysCell(b.daysPrev)}</td>
                  <td className="num">{daysCell(b.daysYearAgo)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mw-section">
        <H className="mw-h">Last {r.trend.length} months</H>
        <div className="mw-table-wrap">
          <table className="mw-table">
            <thead>
              <tr>
                <th scope="col">Month (delivery)</th>
                <th scope="col" className="num mw-wrap">
                  System price average
                </th>
                <th scope="col" aria-hidden="true" />
                <th scope="col" className="num mw-wrap">
                  4-hour spread (system)
                </th>
                <th scope="col" className="mw-wrap">
                  Area with the largest spread
                </th>
              </tr>
            </thead>
            <tbody>
              {r.trend.map((t) => (
                <tr key={t.month} className={t.month === r.month ? 'mw-row-system' : undefined}>
                  <th scope="row" className="mw-nowrap">
                    {t.month !== r.month && issueMonths.includes(t.month) ? <Link href={`/en/market/monthly/${t.month}`}>{ymEn(t.month)}</Link> : ymEn(t.month)}
                  </th>
                  <td className="num mw-strong">{fmt2(t.spotSystem)}</td>
                  <td className="mw-bar-cell">
                    <Bar value={t.spotSystem} max={maxTrend} />
                  </td>
                  <td className="num">{fmt2(t.top8System)}</td>
                  <td>{t.top8TopArea && t.top8TopValue !== null ? `${areasEn(t.top8TopArea)} (${fmt2(t.top8TopValue)})` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {issue.note ? (
        <section className="mw-section">
          <H className="mw-h">Editor&apos;s notes</H>
          <p className="mw-lead">
            This month&apos;s notes, written only from primary sources with the sources cited, are in Japanese:{' '}
            <Link href={jaHref} hrefLang="ja">
              Japanese edition of this issue
            </Link>
            .
          </p>
        </section>
      ) : null}
    </div>
  );
}

/**
 * 当サイトの一覧から抜き出す節（制度・蓄電所・補助金）の英語版。件数は日本語版と同じ生成物。
 * 制度の出来事と補助金は題名が日本語なので件数だけ出し、日本語版の号へ案内する。蓄電所は表を出す（名前・場所・事業者は日本語のまま）。
 */
export function MarketMonthlySiteEn({ site, level, runDate, jaHref }: { site: MonthSite; level: 2 | 3; runDate: string; jaHref: string }) {
  const H = level === 2 ? 'h2' : 'h3';
  const month = ymEn(site.month);
  const open = site.subsidies.filter((x) => !isClosedSubsidyStatus(x.status)).length;
  const closed = site.subsidies.length - open;
  return (
    <section className="mw-section">
      <H className="mw-h">From this site&apos;s databases</H>
      <p className="mw-lead">
        <strong>Policy:</strong> {site.events.length} {site.events.length === 1 ? 'event is' : 'events are'} dated in {month} in this site&apos;s policy calendar.{' '}
        <strong>Subsidies:</strong> {site.subsidies.length} {site.subsidies.length === 1 ? 'subsidy has its' : 'subsidies have their'} deadline in {ymEn(site.subsidyMonth)}
        {site.subsidies.length > 0 ? ` (${open} not closed and ${closed} already closed as of ${ymdEn(runDate)})` : ''}. The titles are in Japanese; see the{' '}
        <Link href={jaHref} hrefLang="ja">
          Japanese edition of this issue
        </Link>
        .
      </p>
      <p className="mw-lead">
        <strong>Battery storage plants:</strong> {site.started.length} {site.started.length === 1 ? 'plant' : 'plants'} in this site&apos;s project list started operation in {month}
        {site.startedMwCount > 0 ? ` (total ${fmtTotal(site.startedMw)} MW for the ${site.startedMwCount} with a known output)` : ''}. Names, locations and operators are shown in Japanese.
      </p>
      {site.started.length > 0 ? (
        <div className="mw-table-wrap">
          <table className="mw-table">
            <thead>
              <tr>
                <th scope="col">Start of operation</th>
                <th scope="col">Plant</th>
                <th scope="col">Location</th>
                <th scope="col" className="num">
                  Output
                </th>
                <th scope="col" className="num">
                  Capacity
                </th>
              </tr>
            </thead>
            <tbody>
              {site.started.map((p) => {
                const cod = codEn(p.cod);
                return (
                  <tr key={p.slug}>
                    <td className="mw-nowrap">{cod ?? <span lang="ja">{p.cod}</span>}</td>
                    <td className="mw-cell-text">
                      <Link href={`/projects/${p.slug}`} hrefLang="ja" lang="ja">
                        {p.name}
                      </Link>
                      {p.operator ? (
                        <span className="mw-events-issuer" lang="ja">
                          {p.operator}
                        </span>
                      ) : null}
                    </td>
                    <td className="mw-cell-text" lang="ja">
                      {p.prefecture}
                      {p.city}
                    </td>
                    <td className="num">{fmtMwEn(p.outputMw, 'MW')}</td>
                    <td className="num">{fmtMwEn(p.capacityMwh, 'MWh')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
      <p className="mw-small">
        Plants added to the list in {month}: {site.added.total}
        {site.added.byStatus.length > 0 ? ` (${site.added.byStatus.map((b) => `${SITE_STATUS_EN[b.status] ?? 'other'} ${b.count}`).join(', ')})` : ''}. The list contains only plants that this site has confirmed in primary announcements, not all plants in Japan. Plants whose start of operation is known only to the fiscal year or the year are not included in the table above.
      </p>
    </section>
  );
}

/** 数字の読み方（入口と号で同じ文） */
export function MarketMonthlyReadingEn() {
  return (
    <section className="mw-section">
      <h2 className="mw-h">How to read the figures</h2>
      <ul className="mw-reading">
        <li>A month is the delivery days from the 1st to the last day of the month. Spot prices are set on the day before delivery, so each issue appears automatically on the day after the month ends.</li>
        <li>
          The spread is a rough guide to the price difference per kWh when a battery charges in cheap half-hours and discharges in expensive ones. The expensive and cheap half-hours are not necessarily consecutive, and the order of charging and discharging is not considered.
        </li>
        <li>
          A spread is a difference between observed market prices, not the actual earnings of a battery storage plant (losses, use in other markets and output limits are not included).
        </li>
        <li>
          Monthly averages are simple means of the half-hourly prices (48 × the days of the month). They can differ by 0.01 JPY from the mean of the daily averages shown on the JEPX website because of the order of rounding. &quot;Change from previous month&quot; is the difference between the two-decimal values shown in the table.
        </li>
        <li>The table of daily values counts the days by the system price daily average (two decimals), split at 10, 20 and 30 JPY.</li>
        <li>This report does not explain why prices moved and does not forecast them. The editor&apos;s notes in the Japanese edition give only what primary sources state, with the sources cited.</li>
        <li>
          Weekly figures are in the <Link href="/en/market/weekly">JEPX Weekly Market Memo</Link>, and daily figures in the <Link href="/en/market/jepx">JEPX Spot Price Hub</Link>.
        </li>
      </ul>
    </section>
  );
}

/** 出所とデータ（JEPX の利用条件: 出所の明示と、加工した旨。license_notice は日本語の逐語のまま・リンクは JEPX のトップだけ） */
export function MarketMonthlySourceEn({ noticeLines, runDate }: { noticeLines: readonly string[]; runDate: string }) {
  return (
    <section className="mw-section mw-source">
      <h2 className="mw-h">Sources and data</h2>
      <p className="mw-source-line">
        Source: Japan Electric Power Exchange (JEPX), spot market. The data have been processed by this site: the monthly averages, changes, rankings and day counts are calculated from the daily values. The original values are published on the{' '}
        <a href="https://www.jepx.jp/" target="_blank" rel="noopener noreferrer">
          JEPX website
        </a>
        . The source notice below is shown in the original Japanese.
      </p>
      {noticeLines.map((line) => (
        <p key={line} className="mw-source-line" lang="ja">
          {line}
        </p>
      ))}
      <p className="mw-source-line">
        The data are loaded from{' '}
        <a href="https://data.eic-jp.org/" target="_blank" rel="noopener noreferrer">
          EIC Data
        </a>{' '}
        (data.eic-jp.org), published by the operator of this site, <span lang="ja">一般社団法人エネルギー情報センター</span> (EIC).
      </p>
      <p className="mw-source-line">
        The policy, battery storage and subsidy section is taken from this site&apos;s policy calendar, project list and subsidy calendar each time the site is rebuilt. When those lists are corrected, the issue changes as well.
      </p>
      <p className="mw-source-line">
        Compiled on {ymdEn(runDate)}. The figures are recalculated each time the site is rebuilt. If the original published values are revised, the figures in the issues change as well.
      </p>
    </section>
  );
}

/** 関連するページ（入口と号から） */
export function MarketMonthlyRelatedEn({ jaHref }: { jaHref: string }) {
  return (
    <section className="mw-section">
      <h2 className="mw-h">Related pages</h2>
      <ul className="mw-related">
        <li>
          <Link href="/en/market/weekly">JEPX Weekly Market Memo</Link> (weekly summary, in English)
        </li>
        <li>
          <Link href="/en/market/jepx">JEPX Spot Price Hub</Link> (daily and monthly prices, in English)
        </li>
        <li>
          <Link href={jaHref} hrefLang="ja" lang="ja">
            蓄電所マーケット月報
          </Link>{' '}
          (the Japanese edition of this page)
        </li>
        <li>
          <Link href="/tools/irr-simulator" hrefLang="ja" lang="ja">
            蓄電池 IRR シミュレーター
          </Link>{' '}
          (battery IRR simulator, in Japanese)
        </li>
      </ul>
    </section>
  );
}

/**
 * src/components/MarketWeeklyEn.tsx — JEPX 週次マーケットメモの英語版の表示（サーバの部品・英語版の便・2026-12-11）
 *
 * 日本語版（src/components/MarketWeekly.tsx）と同じ号の数字を、英語の見出しと定型の文で並べる。計算はしない。
 * 見た目の class は日本語版と同じ（mw-*）。英語の文は src/lib/market-weekly-en.ts。
 * ★'use client' を付けない。ブラウザの部品から読まない（scripts/verify-market-weekly.ts が確かめる）。
 */
import Link from 'next/link';
import { WEEKLY_LOW_THRESHOLD, fmt1, fmt2, fmtSigned1, fmtSigned2, type MarketWeeklyIssueData } from '@/lib/market-weekly';
import {
  WEEKLY_AREA_LABEL_EN,
  WEEKLY_WEATHER_STATION_EN,
  areasEn,
  dayMonthEn,
  shortRangeEn,
  weekSentencesEn,
  ymdEn,
} from '@/lib/market-weekly-en';

/** 棒の長さ（%）。値が無い・最大が 0 以下のときは 0（日本語版と同じ） */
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

/** 1 号ぶんの本体（英語）。level は見出しの段。issueWeeks は号がある週の月曜（推移の表から英語版の号へつなぐ） */
export function MarketWeeklyIssueEn({ issue, level, issueWeeks }: { issue: MarketWeeklyIssueData; level: 2 | 3; issueWeeks: readonly string[] }) {
  const H = level === 2 ? 'h2' : 'h3';
  const w = issue.report;
  const weather = issue.weather ?? null;
  const sentences = weekSentencesEn(w);
  const maxTop8 = Math.max(0, ...w.rows.map((r) => r.top8 ?? 0));
  const maxTrend = Math.max(0, ...w.trend.map((t) => t.spotSystem));

  return (
    <div className="mw-issue">
      <section className="mw-summary">
        <H className="mw-summary-title">Key figures this week</H>
        <ul className="mw-summary-list">
          {sentences.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <p className="mw-summary-note">
          This summary does not explain why prices moved and does not forecast them. A spread is a difference between observed market prices, not the actual earnings of a battery storage plant.
        </p>
      </section>

      {issue.note ? (
        <section className="mw-section">
          <H className="mw-h">Editor&apos;s notes</H>
          <p className="mw-lead">
            The editor&apos;s notes for this week are written in Japanese only:{' '}
            <Link href={`/market/weekly/${w.monday}`} hrefLang="ja">
              Japanese edition of this issue
            </Link>
            .
          </p>
        </section>
      ) : null}

      <section className="mw-section">
        <H className="mw-h">Average price by area</H>
        <p className="mw-lead">Mean of the daily averages (simple mean of the 48 half-hourly prices) over the 7 delivery days. Unit: JPY/kWh.</p>
        <div className="mw-table-wrap">
          <table className="mw-table">
            <thead>
              <tr>
                <th scope="col">Area</th>
                <th scope="col" className="num">
                  This week
                </th>
                <th scope="col" className="num mw-wrap">
                  Change from previous week
                </th>
                <th scope="col" className="num mw-wrap">
                  Previous week
                </th>
                <th scope="col" className="num mw-wrap">
                  Same week 52 weeks earlier
                </th>
              </tr>
            </thead>
            <tbody>
              {w.rows.map((r) => (
                <tr key={r.area} className={r.area === 'system' ? 'mw-row-system' : undefined}>
                  <th scope="row">{WEEKLY_AREA_LABEL_EN[r.area]}</th>
                  <td className="num mw-strong">{fmt2(r.spot)}</td>
                  <td className="num">{fmtSigned2(r.spotDiff)}</td>
                  <td className="num">{fmt2(r.spotPrev)}</td>
                  <td className="num">{fmt2(r.spotYearAgo)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mw-section">
        <H className="mw-h">Intraday spread (from a battery&apos;s point of view)</H>
        <p className="mw-lead">
          The 4-hour spread is the average of the 8 most expensive half-hours of a day minus the average of the 8 cheapest. The 2-hour spread uses the 4 most expensive and the 4 cheapest. Weekly values are means of the daily values. Unit: JPY/kWh.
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
                <th scope="col" className="num mw-wrap">
                  Change from previous week
                </th>
                <th scope="col" className="num">
                  2-hour spread
                </th>
                <th scope="col" className="num mw-wrap">
                  Day with the largest 4-hour spread
                </th>
                <th scope="col" className="num mw-wrap">
                  Days with the cheapest-8 average at or below {WEEKLY_LOW_THRESHOLD} JPY
                </th>
              </tr>
            </thead>
            <tbody>
              {w.rows.map((r) => (
                <tr key={r.area} className={r.area === 'system' ? 'mw-row-system' : undefined}>
                  <th scope="row">{WEEKLY_AREA_LABEL_EN[r.area]}</th>
                  <td className="num mw-strong">
                    {fmt2(r.top8)}
                    {r.top8 !== null && r.top8Days < 7 ? <span className="mw-days"> ({r.top8Days} days)</span> : null}
                  </td>
                  <td className="mw-bar-cell">
                    <Bar value={r.top8} max={maxTop8} />
                  </td>
                  <td className="num">{fmtSigned2(r.top8Diff)}</td>
                  <td className="num">{fmt2(r.top4)}</td>
                  <td className="num">{r.top8Max !== null && r.top8MaxDate ? `${dayMonthEn(r.top8MaxDate)} (${fmt2(r.top8Max)})` : '—'}</td>
                  <td className="num">{r.lowDays}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mw-small">
          Spreads are calculated only for days on which all 48 half-hours are available. If some days are missing in a week, the number of days used is shown next to the value.
        </p>
      </section>

      <section className="mw-section">
        <H className="mw-h">Last {w.trend.length} weeks</H>
        <div className="mw-table-wrap">
          <table className="mw-table">
            <thead>
              <tr>
                <th scope="col">Week (delivery)</th>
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
              {w.trend.map((t) => (
                <tr key={t.monday} className={t.monday === w.monday ? 'mw-row-system' : undefined}>
                  <th scope="row" className="mw-nowrap">
                    {t.monday !== w.monday && issueWeeks.includes(t.monday) ? (
                      <Link href={`/en/market/weekly/${t.monday}`}>{shortRangeEn(t.monday, t.sunday)}</Link>
                    ) : (
                      shortRangeEn(t.monday, t.sunday)
                    )}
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

      <section className="mw-section">
        <H className="mw-h">For reference: temperature and sunshine this week</H>
        {weather ? (
          <>
            <p className="mw-lead">
              Values at one representative station of the Japan Meteorological Agency in each area: the weekly mean of the daily mean temperature and the weekly total of sunshine hours. They are shown as figures related to electricity demand and solar output.{' '}
              <strong>They do not explain why prices moved.</strong>
            </p>
            <div className="mw-table-wrap">
              <table className="mw-table">
                <thead>
                  <tr>
                    <th scope="col">Area (station)</th>
                    <th scope="col" className="num mw-wrap">
                      Mean temperature (°C)
                    </th>
                    <th scope="col" className="num mw-wrap">
                      Change from previous week
                    </th>
                    <th scope="col" className="num mw-wrap">
                      Same week 52 weeks earlier
                    </th>
                    <th scope="col" className="num mw-wrap">
                      Sunshine total (hours)
                    </th>
                    <th scope="col" className="num mw-wrap">
                      Change from previous week
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {weather.rows.map((r) => (
                    <tr key={r.area}>
                      <th scope="row">
                        {WEEKLY_AREA_LABEL_EN[r.area]}
                        {WEEKLY_WEATHER_STATION_EN[r.area] !== WEEKLY_AREA_LABEL_EN[r.area] ? (
                          <>
                            <wbr /> ({WEEKLY_WEATHER_STATION_EN[r.area]})
                          </>
                        ) : null}
                      </th>
                      <td className="num mw-strong">{fmt1(r.temp)}</td>
                      <td className="num">{fmtSigned1(r.tempDiff)}</td>
                      <td className="num">{fmt1(r.tempYearAgo)}</td>
                      <td className="num mw-strong">{fmt1(r.sun)}</td>
                      <td className="num">{fmtSigned1(r.sunDiff)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="mw-lead">Temperature and sunshine are added once the Japan Meteorological Agency&apos;s values for all 9 stations are available for the 7 days (about 2 days after the issue).</p>
        )}
      </section>
    </div>
  );
}

/** 数字の読み方（英語・入口のページと号のページで同じ文） */
export function MarketWeeklyReadingEn() {
  return (
    <section className="mw-section">
      <h2 className="mw-h">How to read the figures</h2>
      <ul className="mw-reading">
        <li>
          A <strong>week</strong> is the 7 delivery days from Monday to Sunday. Spot prices are set on the day before delivery, so each issue appears automatically once all 7 days of prices are available.
        </li>
        <li>
          The <strong>spread</strong> is a rough guide to the price difference per kWh when a battery charges in cheap half-hours and discharges in expensive ones. The expensive and cheap half-hours are not necessarily consecutive, and the order of charging and discharging is not taken into account.
        </li>
        <li>
          A spread is a difference between observed market prices, <strong>not the actual earnings of a battery storage plant</strong> (charging and discharging losses, use of other markets and output limits are not included).
        </li>
        <li>
          The <strong>same week 52 weeks earlier</strong> is the Monday-to-Sunday week 364 days before, so that the days of the week line up.
        </li>
        <li>
          Weekly averages are simple means of the half-hourly prices (48 half-hours × 7 days). They can differ by 0.01 JPY from the mean of the 7 daily averages shown on the JEPX website (2 decimal places) because of the order of rounding. The change from the previous week is the difference between the 2-decimal values shown in the table.
        </li>
        <li>
          This memo does not explain why prices moved and does not forecast them. Reasons are written only in the editor&apos;s notes of the Japanese edition, limited to what primary sources state, with the sources cited.
        </li>
      </ul>
    </section>
  );
}

/**
 * 出所とデータ（英語）。JEPX の利用条件（出所の明示と、加工した旨）を満たすため、license_notice は日本語の逐語のまま出し、英語の説明を添える。
 * JEPX へのリンクはトップだけ（日本語版と同じ）。
 */
export function MarketWeeklySourceEn({ noticeLines, weatherNoticeLines, runDate }: { noticeLines: readonly string[]; weatherNoticeLines: readonly string[]; runDate: string }) {
  return (
    <section className="mw-section mw-source">
      <h2 className="mw-h">Sources and data</h2>
      <p className="mw-source-line">
        Source: Japan Electric Power Exchange (JEPX), spot market. The data have been processed by this site: weekly averages, changes and rankings are calculated from the daily values. The original values are published on the{' '}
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
      {weatherNoticeLines.length > 0 ? (
        <>
          <p className="mw-source-line mw-source-sub">Temperature and sunshine</p>
          <p className="mw-source-line">
            Source: Japan Meteorological Agency. Stations: one per area (Sapporo, Sendai, Tokyo, Nagoya, Kanazawa, Osaka, Hiroshima, Takamatsu and Fukuoka). The weekly mean temperature and the weekly sunshine total are calculated by this site from the daily values and were not prepared by the Japan Meteorological Agency. The source notice below is shown in the original Japanese.
          </p>
          {weatherNoticeLines.map((line) => (
            <p key={line} className="mw-source-line" lang="ja">
              {line}
            </p>
          ))}
        </>
      ) : null}
      <p className="mw-source-line">
        Compiled on {ymdEn(runDate)}. The figures are recalculated each time the site is rebuilt. If the original published values are revised, the figures in the issues change as well.
      </p>
    </section>
  );
}

/** 関連するページ（英語版の入口と号から。JEPX のハブは英語版〔2026-12-12〕へ、ほかは日本語のページ） */
export function MarketWeeklyRelatedEn({ jaHref }: { jaHref: string }) {
  return (
    <section className="mw-section">
      <h2 className="mw-h">Related pages</h2>
      <ul className="mw-related">
        <li>
          <Link href="/en/market/jepx">JEPX Spot Price Hub</Link> (daily and monthly prices, in English)
        </li>
        <li>
          <Link href={jaHref} hrefLang="ja" lang="ja">
            JEPX 週次マーケットメモ
          </Link>{' '}
          (the Japanese edition of this page)
        </li>
        <li>
          <Link href="/market/monthly" hrefLang="ja" lang="ja">
            蓄電所マーケット月報
          </Link>{' '}
          (monthly report, in Japanese)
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

/**
 * /en/market/jepx — JEPX スポット価格ハブの英語版（英語版の 2 本目・2026-12-12）
 *
 * - EDAさん 2026-12-09「英語版を作る」（週次メモ → JEPX のハブ → 月報の順・訳さない）。
 * - 日本語版（/market/jepx）の下半分と同じ生成物（src/lib/generated/jepx-dashboard.json）を読む。数字は同じで、新しい計算はしない
 *   （平均・最大などを英語版だけに足さない）。SSR で外部を読まない（鉄則 #2）。
 * - 日本語版の動く部品（グラフ・エリア × 日の色の表・値差の試算）は出さず、同じ数字を表で出す。試算は日本語版へ案内する。
 * - 日本語版と英語版は hreflang で結ぶ（alternates.languages）。JEPX へのリンクはトップだけ。JEPX の出所の行は日本語の逐語のまま（lang="ja"）。
 * - 見た目の class は週次メモと同じ（mw-*・src/app/globals.css）。
 */
import Link from 'next/link';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import dashGenerated from '@/lib/generated/jepx-dashboard.json';
import { DASH_AREAS, dashFmt2, type DashAreaKey, type JepxDashData } from '@/lib/jepx-dashboard';
import { WEEKLY_AREA_LABEL_EN, ymEn, ymdEn } from '@/lib/market-weekly-en';
import { siteConfig } from '@/lib/site-config';

const dash = dashGenerated as unknown as JepxDashData;
const lastDay: string | null = dash.days.length > 0 ? dash.days[dash.days.length - 1] : null;
const areaEn = (a: DashAreaKey): string => WEEKLY_AREA_LABEL_EN[a];
/** 表の行の見出しの日付を折り返さない（スマホで「Nov / 2026」と割れないように） */
const nb = (t: string): string => t.replace(/ /g, '\u00a0');

const TITLE = 'JEPX Spot Price Hub | Daily and monthly prices by area';
const DESCRIPTION =
  'Japan Electric Power Exchange (JEPX) spot prices for the system price and the 9 areas: the latest delivery day, monthly averages for the last 12 complete months, and the system price for the last 30 delivery days, with intraday spreads from a battery storage point of view. Figures are calculated by this site from JEPX published values.' +
  (lastDay ? ` Latest delivery day: ${ymdEn(lastDay)}.` : '');

// 題名の後ろは英語のサイト名（全体の template「| 蓄電所ネット」の代わり）。X のカードも英語の題名と説明にする
export const metadata: Metadata = {
  title: { absolute: `${TITLE} | ${siteConfig.nameEn}` },
  description: DESCRIPTION,
  alternates: { canonical: '/en/market/jepx', languages: { ja: '/market/jepx', en: '/en/market/jepx' } },
  openGraph: { title: TITLE, description: DESCRIPTION, type: 'website', locale: 'en_US', siteName: siteConfig.nameEn, url: `${siteConfig.url}/en/market/jepx`, images: ['/og-image.png'] },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: ['/og-image.png'] },
};

export default function JepxHubPageEn() {
  // 表は新しい順（日本語版の生成物は古い順）
  const monthsDesc = [...dash.months].reverse();
  const daysDesc = [...(dash.daily.system ?? [])].reverse();
  const monthAt = (a: DashAreaKey, ym: string) => dash.monthly[a]?.find((m) => m.ym === ym) ?? null;
  const latestRow = (a: DashAreaKey) => (lastDay ? dash.daily[a]?.find((d) => d.date === lastDay) ?? null : null);

  const datasetJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: 'JEPX spot prices (daily, system price and 9 areas)',
    description: DESCRIPTION,
    url: `${siteConfig.url}/en/market/jepx`,
    inLanguage: 'en',
    publisher: { '@type': 'Organization', name: siteConfig.organization.name, url: siteConfig.organization.url },
    creator: { '@type': 'Organization', name: 'Japan Electric Power Exchange (JEPX)', url: 'https://www.jepx.jp/' },
    isAccessibleForFree: true,
  };
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${siteConfig.url}/` },
      { '@type': 'ListItem', position: 2, name: 'JEPX Spot Price Hub', item: `${siteConfig.url}/en/market/jepx` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datasetJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <SiteHeader />
      <main className="section" lang="en">
        <div className="section-inner" style={{ maxWidth: 1100 }}>
          <p className="article-breadcrumb">
            <Link href="/">Home</Link> / JEPX Spot Price Hub
            <span style={{ float: 'right' }}>
              <Link href="/market/jepx" hrefLang="ja" lang="ja">
                日本語
              </Link>
            </span>
          </p>
          <div className="section-label">Spot market · Daily</div>
          <h1 className="section-title" style={{ marginBottom: 12 }}>
            JEPX Spot Price Hub
          </h1>
          <p className="mw-page-lead">
            Daily spot prices of the Japan Electric Power Exchange (JEPX) for the system price and the 9 areas, calculated by this site from JEPX published values. This page shows the latest delivery day, the monthly averages, and the system price for the last 30 delivery days. For a summary of each week, see the{' '}
            <Link href="/en/market/weekly">JEPX Weekly Market Memo</Link>. The rest of this site is in Japanese.
          </p>

          {lastDay ? (
            <>
              <section className="mw-section">
                <h2 className="mw-h">Latest delivery day: {ymdEn(lastDay)}</h2>
                <p className="mw-lead">
                  Daily average: simple mean of the 48 half-hourly prices. Top-8 and bottom-8: average of the 8 most expensive and of the 8 cheapest half-hours of the day. 4-hour spread: top-8 average minus bottom-8 average. Unit: JPY/kWh.
                </p>
                <div className="mw-table-wrap">
                  <table className="mw-table">
                    <thead>
                      <tr>
                        <th scope="col">Area</th>
                        <th scope="col" className="num">
                          Daily average
                        </th>
                        <th scope="col" className="num">
                          Top-8 average
                        </th>
                        <th scope="col" className="num">
                          Bottom-8 average
                        </th>
                        <th scope="col" className="num">
                          4-hour spread
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {DASH_AREAS.map((a) => {
                        const r = latestRow(a);
                        return (
                          <tr key={a} className={a === 'system' ? 'mw-row-system' : undefined}>
                            <th scope="row">{areaEn(a)}</th>
                            <td className="num">{dashFmt2(r?.spot ?? null)}</td>
                            <td className="num">{dashFmt2(r?.high8 ?? null)}</td>
                            <td className="num">{dashFmt2(r?.low8 ?? null)}</td>
                            <td className="num">{dashFmt2(r?.spread8 ?? null)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {monthsDesc.length > 0 ? (
                <>
                  <section className="mw-section">
                    <h2 className="mw-h">Monthly average price by area</h2>
                    <p className="mw-lead">
                      Mean of the daily averages in each month. Only months with prices for every day are shown ({ymEn(dash.months[0])} to {ymEn(dash.months[dash.months.length - 1])}). Unit: JPY/kWh.
                    </p>
                    <div className="mw-table-wrap">
                      <table className="mw-table">
                        <thead>
                          <tr>
                            <th scope="col">Month</th>
                            {DASH_AREAS.map((a) => (
                              <th key={a} scope="col" className="num">
                                {areaEn(a)}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {monthsDesc.map((ym) => (
                            <tr key={ym}>
                              <th scope="row">{nb(ymEn(ym))}</th>
                              {DASH_AREAS.map((a) => (
                                <td key={a} className="num">
                                  {dashFmt2(monthAt(a, ym)?.spot ?? null)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  <section className="mw-section">
                    <h2 className="mw-h">Monthly average 4-hour spread by area</h2>
                    <p className="mw-lead">Mean of the daily 4-hour spreads in each month (days with a value). Unit: JPY/kWh.</p>
                    <div className="mw-table-wrap">
                      <table className="mw-table">
                        <thead>
                          <tr>
                            <th scope="col">Month</th>
                            {DASH_AREAS.map((a) => (
                              <th key={a} scope="col" className="num">
                                {areaEn(a)}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {monthsDesc.map((ym) => (
                            <tr key={ym}>
                              <th scope="row">{nb(ymEn(ym))}</th>
                              {DASH_AREAS.map((a) => (
                                <td key={a} className="num">
                                  {dashFmt2(monthAt(a, ym)?.spread8 ?? null)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </>
              ) : null}

              <section className="mw-section">
                <h2 className="mw-h">System price: last {daysDesc.length} delivery days</h2>
                <p className="mw-lead">
                  Delivery days {ymdEn(dash.days[0])} to {ymdEn(lastDay)}. The values for each area are shown as charts and an area-by-day table in the{' '}
                  <Link href="/market/jepx" hrefLang="ja">
                    Japanese edition
                  </Link>
                  . Unit: JPY/kWh.
                </p>
                <div className="mw-table-wrap">
                  <table className="mw-table">
                    <thead>
                      <tr>
                        <th scope="col">Delivery day</th>
                        <th scope="col" className="num">
                          Daily average
                        </th>
                        <th scope="col" className="num">
                          Top-8 average
                        </th>
                        <th scope="col" className="num">
                          Bottom-8 average
                        </th>
                        <th scope="col" className="num">
                          4-hour spread
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {daysDesc.map((d) => (
                        <tr key={d.date}>
                          <th scope="row">{nb(ymdEn(d.date))}</th>
                          <td className="num">{dashFmt2(d.spot)}</td>
                          <td className="num">{dashFmt2(d.high8)}</td>
                          <td className="num">{dashFmt2(d.low8)}</td>
                          <td className="num">{dashFmt2(d.spread8)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          ) : (
            <p className="mw-empty">The latest values could not be loaded when the site was last rebuilt. They will return at the next rebuild.</p>
          )}

          <section className="mw-section">
            <h2 className="mw-h">How to read the figures</h2>
            <ul className="mw-reading">
              <li>A delivery day is the day the electricity is delivered. Spot prices are set on the day before delivery.</li>
              <li>The daily average is the simple mean of the 48 half-hourly prices of the day.</li>
              <li>
                The 4-hour spread is the average of the 8 most expensive half-hours minus the average of the 8 cheapest half-hours of the same day. The expensive and cheap half-hours are not necessarily consecutive, and the order of charging and discharging is not considered.
              </li>
              <li>
                A spread is a difference between observed market prices, not the actual earnings of a battery storage plant. This page does not explain why prices moved and does not forecast them.
              </li>
              <li>
                The{' '}
                <Link href="/market/jepx" hrefLang="ja">
                  Japanese edition
                </Link>{' '}
                also has a calculator that estimates the difference between selling in the expensive hours and buying in the cheap hours for a given capacity and round-trip efficiency (an upper-bound guide, not actual earnings).
              </li>
            </ul>
          </section>

          <section className="mw-section mw-source">
            <h2 className="mw-h">Sources and data</h2>
            <p className="mw-source-line">
              Source: Japan Electric Power Exchange (JEPX), spot market. The data have been processed by this site: the daily values for the last {dash.days.length} delivery days are taken, and the monthly averages are calculated, from the values published by JEPX. Half-hourly values are not shown. The original values are published on the{' '}
              <a href="https://www.jepx.jp/" target="_blank" rel="noopener noreferrer">
                JEPX website
              </a>
              . The source notice below is shown in the original Japanese.
            </p>
            {dash.notice_lines.map((line) => (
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
              Compiled on {ymdEn(dash.run_date)}. The figures are recalculated each time the site is rebuilt. If the original published values are revised, the figures on this page change as well.
            </p>
          </section>

          <section className="mw-section">
            <h2 className="mw-h">How to cite</h2>
            <p className="mw-lead">
              {siteConfig.nameEn}, &quot;JEPX Spot Price Hub&quot;, {siteConfig.url}/en/market/jepx (compiled on {ymdEn(dash.run_date)}).
            </p>
          </section>

          <section className="mw-section">
            <h2 className="mw-h">Related pages</h2>
            <ul className="mw-related">
              <li>
                <Link href="/en/market/weekly">JEPX Weekly Market Memo</Link> (weekly summary, in English)
              </li>
              <li>
                <Link href="/market/jepx" hrefLang="ja" lang="ja">
                  JEPX スポット価格ハブ
                </Link>{' '}
                (the Japanese edition of this page, with charts and the calculator)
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
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

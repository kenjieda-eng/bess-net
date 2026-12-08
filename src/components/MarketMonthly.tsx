/**
 * src/components/MarketMonthly.tsx — 蓄電所マーケット月報の表示（サーバの部品・2026-12-06 のチーム議論 §0 結論 3・月報の便）
 *
 * 数字は全部 src/lib/generated/market-monthly.json（prebuild の build:market-monthly が src/lib/market-monthly.ts の関数で作る）から来る。
 * ここでは計算をしない（並べるだけ。棒の長さの割合だけ、その表の中の最大値で割る）。見た目は週次メモ（.mw-*）と同じ。
 * ★'use client' を付けない。ブラウザの部品から読まない（scripts/verify-market-monthly.ts が確かめる）。
 */
import Link from 'next/link';
import { WEEKLY_LOW_THRESHOLD, fmt2, fmtSigned2, ymdLabel } from '@/lib/market-weekly';
import { mdList, monthLabel, type MarketMonthlyIssueData } from '@/lib/market-monthly';
import { isClosedSubsidyStatus, type MonthSite, type MonthSiteSubsidy } from '@/lib/market-monthly-site';
import { fmtMW, fmtMWh, fmtTotal } from '@/lib/projects-list';
import { isDayPreciseDeadline } from '@/lib/subsidies-meta';

/** 棒の長さ（%）。値が無い・最大が 0 以下のときは 0 */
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

const daysCell = (n: number | null) => (n === null ? '—' : `${n} 日`);

/**
 * 1 号ぶんの本体（要点・表 4 つ・月の読みもの）。
 * level は見出しの段（号のページは h2、入口のページは「最新号」の h2 の下なので h3）。
 * issueMonths は、号がある月（推移の表から号へつなぐ）。
 */
export function MarketMonthlyIssue({ issue, level, issueMonths }: { issue: MarketMonthlyIssueData; level: 2 | 3; issueMonths: readonly string[] }) {
  const H = level === 2 ? 'h2' : 'h3';
  const r = issue.report;
  const maxTop8 = Math.max(0, ...r.rows.map((x) => x.top8 ?? 0));
  const maxTrend = Math.max(0, ...r.trend.map((t) => t.spotSystem));
  // 狭い画面では「システム／プライス」で折れてよい（<wbr>）
  const areaName = (x: { area: string; label: string }) =>
    x.area === 'system' ? (
      <>
        システム
        <wbr />
        プライス
      </>
    ) : (
      x.label
    );

  return (
    <div className="mw-issue">
      <section className="mw-summary">
        <H className="mw-summary-title">この月の要点</H>
        <ul className="mw-summary-list">
          {issue.sentences.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <p className="mw-summary-note">
          値動きの理由と、先の見通しは書いていません。値差は市場で観測した価格の差で、蓄電所の実際の収益ではありません。
        </p>
      </section>

      <section className="mw-section">
        <H className="mw-h">エリア別の月平均</H>
        <p className="mw-lead">
          受渡日 {r.days} 日ぶんの、日ごとの平均（48 コマの単純平均）を平均した値です。単位は円/kWh。
        </p>
        <div className="mw-table-wrap">
          <table className="mw-table">
            <thead>
              <tr>
                <th scope="col">エリア</th>
                <th scope="col" className="num">
                  この月
                </th>
                <th scope="col" className="num">
                  前の月との差
                </th>
                <th scope="col" className="num">
                  前の月
                </th>
                <th scope="col" className="num">
                  前の年の同じ月
                </th>
              </tr>
            </thead>
            <tbody>
              {r.rows.map((x) => (
                <tr key={x.area} className={x.area === 'system' ? 'mw-row-system' : undefined}>
                  <th scope="row">{areaName(x)}</th>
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
          前の月は {monthLabel(r.prevMonth)}、前の年の同じ月は {monthLabel(r.yearAgoMonth)}。
        </p>
      </section>

      <section className="mw-section">
        <H className="mw-h">1 日の中の値差（蓄電池の目線）</H>
        <p className="mw-lead">
          「4 時間ぶん」は、1 日 48 コマのうち価格の高い 8 コマの平均から、安い 8 コマの平均を引いた値です。「2 時間ぶん」は高い 4 コマと安い 4 コマ。月の値は、日ごとの値を平均しました。単位は円/kWh。
        </p>
        <div className="mw-table-wrap">
          <table className="mw-table">
            <thead>
              <tr>
                <th scope="col">エリア</th>
                <th scope="col" className="num">
                  4 時間ぶん
                </th>
                <th scope="col" aria-hidden="true" />
                <th scope="col" className="num">
                  前の月との差
                </th>
                <th scope="col" className="num mw-wrap">
                  前の年の同じ月
                </th>
                <th scope="col" className="num">
                  2 時間ぶん
                </th>
                <th scope="col" className="num mw-wrap">
                  安い 8 コマの平均が {WEEKLY_LOW_THRESHOLD} 円以下の日
                </th>
              </tr>
            </thead>
            <tbody>
              {r.rows.map((x) => (
                <tr key={x.area} className={x.area === 'system' ? 'mw-row-system' : undefined}>
                  <th scope="row">{areaName(x)}</th>
                  <td className="num mw-strong">
                    {fmt2(x.top8)}
                    {x.top8 !== null && x.top8Days < r.days ? <span className="mw-days">（{x.top8Days} 日ぶん）</span> : null}
                  </td>
                  <td className="mw-bar-cell">
                    <Bar value={x.top8} max={maxTop8} />
                  </td>
                  <td className="num">{fmtSigned2(x.top8Diff)}</td>
                  <td className="num">{fmt2(x.top8YearAgo)}</td>
                  <td className="num">{fmt2(x.top4)}</td>
                  <td className="num">{x.lowDays} 日</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mw-small">
          値差は、48 コマがそろった日だけ計算しています。そろわない日がある月は、値の横に、平均に入れた日数を出します。
        </p>
      </section>

      <section className="mw-section">
        <H className="mw-h">システムプライスの日ごとの値</H>
        <p className="mw-lead">
          日平均が最も高かった日は {mdList(r.systemMax.dates)}（{fmt2(r.systemMax.value)} 円）、最も低かった日は {mdList(r.systemMin.dates)}（{fmt2(r.systemMin.value)} 円）。下の表は、日平均の高さで日を分けて、日数を数えたものです。
        </p>
        <div className="mw-table-wrap">
          <table className="mw-table">
            <thead>
              <tr>
                <th scope="col">日平均（円/kWh）</th>
                <th scope="col" className="num">
                  この月
                </th>
                <th scope="col" className="num">
                  前の月
                </th>
                <th scope="col" className="num">
                  前の年の同じ月
                </th>
              </tr>
            </thead>
            <tbody>
              {r.bands.map((b) => (
                <tr key={b.label}>
                  <th scope="row">{b.label}</th>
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
        <H className="mw-h">直近 {r.trend.length} か月の推移</H>
        <div className="mw-table-wrap">
          <table className="mw-table">
            <thead>
              <tr>
                <th scope="col">月（受渡日）</th>
                <th scope="col" className="num mw-wrap">
                  システムプライスの平均
                </th>
                <th scope="col" aria-hidden="true" />
                <th scope="col" className="num mw-wrap">
                  4 時間ぶんの値差（システム）
                </th>
                <th scope="col" className="mw-wrap">
                  値差が最も大きいエリア
                </th>
              </tr>
            </thead>
            <tbody>
              {r.trend.map((t) => (
                <tr key={t.month} className={t.month === r.month ? 'mw-row-system' : undefined}>
                  <th scope="row" className="mw-nowrap">
                    {t.month !== r.month && issueMonths.includes(t.month) ? <Link href={`/market/monthly/${t.month}`}>{monthLabel(t.month)}</Link> : monthLabel(t.month)}
                  </th>
                  <td className="num mw-strong">{fmt2(t.spotSystem)}</td>
                  <td className="mw-bar-cell">
                    <Bar value={t.spotSystem} max={maxTrend} />
                  </td>
                  <td className="num">{fmt2(t.top8System)}</td>
                  <td>{t.top8TopArea && t.top8TopValue !== null ? `${t.top8TopArea}（${fmt2(t.top8TopValue)}）` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 月の読みもの（人が書く節）。一次の資料に書いてあることだけ・節ごとに出典（src/data/market-monthly-notes.json） */}
      {issue.note
        ? issue.note.sections.map((sec) => (
            <section className="mw-section" key={sec.heading}>
              <H className="mw-h">{sec.heading}</H>
              {sec.paragraphs.map((p) => (
                <p className="mw-note-p" key={p}>
                  {p}
                </p>
              ))}
              <p className="mw-small">
                出典:{' '}
                {sec.sources.map((s, i) => (
                  <span key={s.url}>
                    {i > 0 ? '／' : ''}
                    <a href={s.url} target="_blank" rel="noopener noreferrer">
                      {s.title}
                    </a>
                    （{s.publisher}
                    {s.date ? `・${ymdLabel(s.date)}` : ''}）
                  </span>
                ))}
              </p>
            </section>
          ))
        : null}
      {issue.note ? <p className="mw-small">上の読みものを書いた日: {ymdLabel(issue.note.written)}</p> : null}
    </div>
  );
}

/**
 * 補助金の 1 行（左に締切の日・名前・状態の札・出した所・締切の原文）。
 * 市場のページの直しの便（2026-12-08）: 締切の原文は長い注記を含むことがある（滋賀は 200 字を超える）ので、左の狭い欄には
 * 日だけを出し（原文が日まで書いていないときは月だけ・日を足さない＝補助金カレンダーと同じ isDayPreciseDeadline）、原文は名前の下に全部出す。
 */
function SubsidyRow({ x }: { x: MonthSiteSubsidy }) {
  const [, m, d] = x.deadlineIso.split('-').map(Number);
  const day = isDayPreciseDeadline(x.deadline) ? `${m}/${d}` : `${m}月`;
  return (
    <li>
      <span className="mw-events-date">{day}</span>
      <span className="mw-events-body">
        <Link href={`/subsidies/${x.slug}`}>{x.name}</Link>
        {x.status ? <span className={`mw-status${isClosedSubsidyStatus(x.status) ? ' mw-status-closed' : ''}`}>{x.status}</span> : null}
        {x.organization ? <span className="mw-events-issuer">{x.organization}</span> : null}
        {x.deadline ? <span className="mw-events-issuer">締切: {x.deadline}</span> : null}
      </span>
    </li>
  );
}

/**
 * 号の「当サイトの一覧から」の節（月報便その2・2026-12-07）: 制度・蓄電所・補助金の 1 か月。
 * 中身は prebuild の生成物（src/lib/generated/market-monthly-site.json）。ここでは並べるだけ（文を作らない）。
 * 市場のページの直しの便（2026-12-08）: 補助金は、集計した日（runDate）の状態で「受付中など」と「受付を終えたもの」に分けて出す。
 */
export function MarketMonthlySite({ site, level, runDate }: { site: MonthSite; level: 2 | 3; runDate: string }) {
  const H = level === 2 ? 'h2' : 'h3';
  const month = monthLabel(site.month);
  const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
  const openSubsidies = site.subsidies.filter((x) => !isClosedSubsidyStatus(x.status));
  const closedSubsidies = site.subsidies.filter((x) => isClosedSubsidyStatus(x.status));
  return (
    <>
      <section className="mw-section">
        <H className="mw-h">制度の 1 か月（政策・法制度カレンダーから）</H>
        <p className="mw-lead">
          当サイトの<Link href="/policy-calendar">政策・法制度カレンダー</Link>に、{month}の日付で載っている出来事は {site.events.length} 件です。題名から、それぞれの一次の資料を開けます。
        </p>
        {site.events.length > 0 ? (
          <ul className="mw-events">
            {site.events.map((e) => (
              <li key={e.slug}>
                <span className="mw-events-date">{md(e.date)}</span>
                <span className="mw-events-body">
                  {e.sourceUrl ? (
                    <a href={e.sourceUrl} target="_blank" rel="noopener noreferrer">
                      {e.title}
                    </a>
                  ) : (
                    e.title
                  )}
                  {e.issuer ? <span className="mw-events-issuer">{e.issuer}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="mw-section">
        <H className="mw-h">蓄電所の 1 か月（全国の蓄電所一覧から）</H>
        <p className="mw-lead">
          当サイトの<Link href="/projects">全国の蓄電所一覧</Link>で、運転開始が{month}の蓄電所（状態が稼働中のもの）は {site.started.length} 件です
          {site.startedMwCount > 0 ? `（出力が分かる ${site.startedMwCount} 件の合計 ${fmtTotal(site.startedMw)} MW）` : ''}。
        </p>
        {site.started.length > 0 ? (
          <div className="mw-table-wrap">
            <table className="mw-table">
              <thead>
                <tr>
                  <th scope="col">運転開始</th>
                  <th scope="col">蓄電所</th>
                  <th scope="col">場所</th>
                  <th scope="col" className="num">
                    出力
                  </th>
                  <th scope="col" className="num">
                    容量
                  </th>
                </tr>
              </thead>
              <tbody>
                {site.started.map((p) => (
                  <tr key={p.slug}>
                    <td className="mw-nowrap">{p.cod}</td>
                    <td className="mw-cell-text">
                      <Link href={`/projects/${p.slug}`}>{p.name}</Link>
                      {p.operator ? <span className="mw-events-issuer">{p.operator}</span> : null}
                    </td>
                    <td className="mw-cell-text">
                      {p.prefecture}
                      {p.city}
                    </td>
                    <td className="num">{fmtMW(p.outputMw)}</td>
                    <td className="num">{fmtMWh(p.capacityMwh)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        <p className="mw-small">
          この月に一覧に加えた蓄電所は {site.added.total} 件
          {site.added.byStatus.length > 0 ? `（${site.added.byStatus.map((b) => `${b.status} ${b.count} 件`).join('・')}）` : ''}。加えた日と直した日は<Link href="/tracker/pf">追加・更新の履歴</Link>にあります。
          一覧は、当サイトが一次の発表で確かめて載せたものだけで、国内の全部ではありません。運転開始が「年度」や「年」までしか分からない蓄電所は、この表に入りません。
        </p>
      </section>

      <section className="mw-section">
        <H className="mw-h">補助金: {monthLabel(site.subsidyMonth)}に締切があるもの（補助金カレンダーから）</H>
        {site.subsidies.length > 0 ? (
          <>
            {openSubsidies.length > 0 ? (
              <ul className="mw-events">
                {openSubsidies.map((x) => (
                  <SubsidyRow key={x.slug} x={x} />
                ))}
              </ul>
            ) : (
              <p className="mw-lead">{ymdLabel(runDate)}の時点で、受付を終えていないものはありません。</p>
            )}
            {closedSubsidies.length > 0 ? (
              <>
                <p className="mw-small mw-sub-h">締切は{monthLabel(site.subsidyMonth)}でも、{ymdLabel(runDate)}の時点で受付を終えたもの（締切が過ぎたもの・予算の上限などで期限より前に受付を終えたもの）</p>
                <ul className="mw-events">
                  {closedSubsidies.map((x) => (
                    <SubsidyRow key={x.slug} x={x} />
                  ))}
                </ul>
              </>
            ) : null}
          </>
        ) : (
          <p className="mw-lead">当サイトの補助金カレンダーに、この月に締切があるものは載っていません。</p>
        )}
        <p className="mw-small">
          締切は、補助金カレンダーに載せている書き方のままです（随時受付のものは入れていません）。状態は、補助金カレンダーと同じ決め方で、当サイトが集計した日（{ymdLabel(runDate)}）のものです。申請の前に、それぞれのページから一次の公募要領を確かめてください。一覧は<Link href="/subsidies">補助金カレンダー</Link>に。
        </p>
      </section>
    </>
  );
}

/** 数字の読み方（入口のページと号のページで同じ文） */
export function MarketMonthlyReading() {
  return (
    <section className="mw-section">
      <h2 className="mw-h">数字の読み方</h2>
      <ul className="mw-reading">
        <li>
          <strong>月</strong>は、受渡日の 1 日から月末までです。スポット市場の価格は受渡の前の日に決まります。号は、月が終わった次の日から自動で出ます。
        </li>
        <li>
          <strong>値差</strong>は、蓄電池が安い時間に充電し、高い時間に放電するときの、1kWh あたりの価格の差の目安です。高いコマと安いコマは、続いた時間とは限りません。充電と放電の順番も考えていません。
        </li>
        <li>
          値差は市場で観測した価格の差で、<strong>蓄電所の実際の収益ではありません</strong>（充放電のロス・ほかの市場との使い分け・出力の制約などは入っていません）。条件を入れて試算するときは、
          <Link href="/tools/irr-simulator">蓄電池 IRR シミュレーター</Link>を使ってください。
        </li>
        <li>
          月の平均は、30 分ごとの値（48 コマ × 月の日数）の単純な平均です。JEPX のサイトの「日平均」（小数 2 桁）を月の日数ぶん平均した値とは、丸めの順番の違いで 0.01 円ずれることがあります。「前の月との差」は、表に出ている小数 2 桁の値どうしの差です。
        </li>
        <li>
          <strong>日ごとの値の表</strong>は、システムプライスの日平均（小数 2 桁）を、10 円・20 円・30 円の境で分けて日数を数えたものです。
        </li>
        <li>
          値動きの理由と、先の見通しは書いていません。数字の表のほかに節があるときは、一次の資料に書いてあることだけを、出典を付けて書いています。
        </li>
        <li>
          週ごとの数字は <Link href="/market/weekly">JEPX 週次マーケットメモ</Link>、日ごとの数字は <Link href="/market/jepx">JEPX スポット価格ハブ</Link>にあります。
        </li>
      </ul>
    </section>
  );
}

/** 出所とデータ（JEPX の利用条件: 出所の明示と、加工した旨。license_notice は逐語・リンクは JEPX のトップだけ） */
export function MarketMonthlySource({ noticeLines, runDate }: { noticeLines: readonly string[]; runDate: string }) {
  return (
    <section className="mw-section mw-source">
      <h2 className="mw-h">出所とデータ</h2>
      {noticeLines.map((line) => (
        <p key={line} className="mw-source-line">
          {line}
        </p>
      ))}
      <p className="mw-source-line">
        データは、運営元のエネルギー情報センターが公開する「
        <a href="https://data.eic-jp.org/" target="_blank" rel="noopener noreferrer">
          EIC Data
        </a>
        」（data.eic-jp.org）から読み込んでいます。月の平均・差・順位・日数は、当サイトが日ごとの値から計算しました。もとの値は{' '}
        <a href="https://www.jepx.jp/" target="_blank" rel="noopener noreferrer">
          JEPX のサイト
        </a>
        で公表されています。
      </p>
      <p className="mw-source-line">
        制度・蓄電所・補助金の節は、当サイトの政策・法制度カレンダー・全国の蓄電所一覧・補助金カレンダーから、サイトを作り直すたびに抜き出します。一覧を直すと、号の中身も変わります。
      </p>
      <p className="mw-source-line">
        集計した日: {ymdLabel(runDate)}。数字はサイトを作り直すたびに計算し直します。もとの公表値が後から直された場合は、号の数字も変わります。
      </p>
    </section>
  );
}

/** 関連するページ（入口のページと号のページで同じ） */
export function MarketMonthlyRelated() {
  return (
    <section className="mw-section">
      <h2 className="mw-h">関連するページ</h2>
      <ul className="mw-related">
        <li>
          <Link href="/market/weekly">JEPX 週次マーケットメモ</Link>（週ごとのエリア別の平均と値差）
        </li>
        <li>
          <Link href="/market/jepx">JEPX スポット価格ハブ</Link>（日ごとの値）
        </li>
        <li>
          <Link href="/explainer/jepx-arbitrage">解説: JEPXと蓄電池：アービトラージで稼ぐ仕組み</Link>
        </li>
        <li>
          用語: <Link href="/glossary/system-price">システムプライス</Link>・<Link href="/glossary/area-price">エリアプライス</Link>・
          <Link href="/glossary/spot-market">スポット市場</Link>
        </li>
        <li>
          <Link href="/tracker/balancing-rules">需給調整市場 制度変更トラッカー</Link>
        </li>
        <li>
          <Link href="/policy-calendar">政策・法制度カレンダー</Link>（市場に関係する会議・公表の予定）
        </li>
      </ul>
    </section>
  );
}

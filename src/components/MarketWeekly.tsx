/**
 * src/components/MarketWeekly.tsx — JEPX 週次マーケットメモの表示（サーバの部品・2026-12-06 のチーム議論・週次メモの便）
 *
 * 数字は全部 src/lib/generated/market-weekly.json（prebuild の build:market-weekly が src/lib/market-weekly.ts の関数で作る）から来る。
 * ここでは計算をしない（並べるだけ。棒の長さの割合だけ、その表の中の最大値で割る）。
 * ★'use client' を付けない。ブラウザの部品から読まない（scripts/verify-market-weekly.ts が確かめる）。
 */
import Link from 'next/link';
import {
  WEEKLY_LOW_THRESHOLD,
  fmt1,
  fmt2,
  fmtSigned1,
  fmtSigned2,
  mdLabel,
  ymdLabel,
  type MarketWeeklyIssueData,
} from '@/lib/market-weekly';

/** 棒の長さ（%）。値が無い・最大が 0 以下のときは 0 */
function barPct(value: number | null, max: number): number {
  if (value === null || !(max > 0) || value <= 0) return 0;
  return Math.round((value / max) * 1000) / 10;
}

/** 推移の表の週の言い方（'11/30〜12/6'。年は付けない＝直近の数週間だけを並べる表なので） */
function shortRange(monday: string, sunday: string): string {
  return `${mdLabel(monday)}〜${mdLabel(sunday)}`;
}

function Bar({ value, max }: { value: number | null; max: number }) {
  return (
    <span className="mw-bar-track" aria-hidden="true">
      <span className="mw-bar" style={{ width: `${barPct(value, max)}%` }} />
    </span>
  );
}

/**
 * 1 号ぶんの本体（要点・見どころ・表 3 つ）。
 * level は見出しの段（号のページは h2、入口のページは「最新号」の h2 の下なので h3）。
 * issueWeeks は、号がある週の月曜（推移の表から号へつなぐ）。
 */
export function MarketWeeklyIssue({ issue, level, issueWeeks }: { issue: MarketWeeklyIssueData; level: 2 | 3; issueWeeks: readonly string[] }) {
  const H = level === 2 ? 'h2' : 'h3';
  const w = issue.report;
  const weather = issue.weather ?? null;
  const maxTop8 = Math.max(0, ...w.rows.map((r) => r.top8 ?? 0));
  const maxTrend = Math.max(0, ...w.trend.map((t) => t.spotSystem));
  // 狭い画面では「システム／プライス」で折れてよい（<wbr>）
  const areaName = (r: { area: string; label: string }) =>
    r.area === 'system' ? (
      <>
        システム
        <wbr />
        プライス
      </>
    ) : (
      r.label
    );

  return (
    <div className="mw-issue">
      <section className="mw-summary">
        <H className="mw-summary-title">この週の要点</H>
        <ul className="mw-summary-list">
          {issue.sentences.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <p className="mw-summary-note">
          値動きの理由と、先の見通しは書いていません。値差は市場で観測した価格の差で、蓄電所の実際の収益ではありません。
        </p>
      </section>

      {issue.note ? (
        <section className="mw-section">
          <H className="mw-h">編集部の見どころ</H>
          <ul className="mw-note-list">
            {issue.note.notes.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          {issue.note.sources && issue.note.sources.length > 0 ? (
            <p className="mw-small">
              出典:{' '}
              {issue.note.sources.map((s, i) => (
                <span key={s.url}>
                  {i > 0 ? '／' : ''}
                  <a href={s.url} target="_blank" rel="noopener noreferrer">
                    {s.title}
                  </a>
                  （{s.publisher}）
                </span>
              ))}
            </p>
          ) : null}
          <p className="mw-small">書いた日: {ymdLabel(issue.note.written)}</p>
        </section>
      ) : null}

      <section className="mw-section">
        <H className="mw-h">エリア別の平均</H>
        <p className="mw-lead">受渡日 7 日ぶんの、日ごとの平均（48 コマの単純平均）を平均した値です。単位は円/kWh。</p>
        <div className="mw-table-wrap">
          <table className="mw-table">
            <thead>
              <tr>
                <th scope="col">エリア</th>
                <th scope="col" className="num">
                  この週
                </th>
                <th scope="col" className="num">
                  前の週との差
                </th>
                <th scope="col" className="num">
                  前の週
                </th>
                <th scope="col" className="num">
                  52 週前の同じ週
                </th>
              </tr>
            </thead>
            <tbody>
              {w.rows.map((r) => (
                <tr key={r.area} className={r.area === 'system' ? 'mw-row-system' : undefined}>
                  <th scope="row">{areaName(r)}</th>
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
        <H className="mw-h">1 日の中の値差（蓄電池の目線）</H>
        <p className="mw-lead">
          「4 時間ぶん」は、1 日 48 コマのうち価格の高い 8 コマの平均から、安い 8 コマの平均を引いた値です。「2 時間ぶん」は高い 4 コマと安い 4 コマ。週の値は、日ごとの値を平均しました。単位は円/kWh。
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
                  前の週との差
                </th>
                <th scope="col" className="num">
                  2 時間ぶん
                </th>
                <th scope="col" className="num mw-wrap">
                  4 時間ぶんが最も大きかった日
                </th>
                <th scope="col" className="num mw-wrap">
                  安い 8 コマの平均が {WEEKLY_LOW_THRESHOLD} 円以下の日
                </th>
              </tr>
            </thead>
            <tbody>
              {w.rows.map((r) => (
                <tr key={r.area} className={r.area === 'system' ? 'mw-row-system' : undefined}>
                  <th scope="row">{areaName(r)}</th>
                  <td className="num mw-strong">
                    {fmt2(r.top8)}
                    {r.top8 !== null && r.top8Days < 7 ? <span className="mw-days">（{r.top8Days} 日ぶん）</span> : null}
                  </td>
                  <td className="mw-bar-cell">
                    <Bar value={r.top8} max={maxTop8} />
                  </td>
                  <td className="num">{fmtSigned2(r.top8Diff)}</td>
                  <td className="num">{fmt2(r.top4)}</td>
                  <td className="num">{r.top8Max !== null && r.top8MaxDate ? `${mdLabel(r.top8MaxDate)}（${fmt2(r.top8Max)}）` : '—'}</td>
                  <td className="num">{r.lowDays} 日</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mw-small">
          値差は、48 コマがそろった日だけ計算しています。そろわない日がある週は、値の横に、平均に入れた日数を出します。
        </p>
      </section>

      <section className="mw-section">
        <H className="mw-h">直近 {w.trend.length} 週間の推移</H>
        <div className="mw-table-wrap">
          <table className="mw-table">
            <thead>
              <tr>
                <th scope="col">週（受渡日）</th>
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
              {w.trend.map((t) => (
                <tr key={t.monday} className={t.monday === w.monday ? 'mw-row-system' : undefined}>
                  <th scope="row" className="mw-nowrap">
                    {t.monday !== w.monday && issueWeeks.includes(t.monday) ? (
                      <Link href={`/market/weekly/${t.monday}`}>{shortRange(t.monday, t.sunday)}</Link>
                    ) : (
                      shortRange(t.monday, t.sunday)
                    )}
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

      {/* 週次メモに気温と日照時間を足す便（2026-12-07）: 数字を横に並べるだけ。価格の理由としては書かない（チーム議論 12/6 論点 2） */}
      <section className="mw-section">
        <H className="mw-h">参考: この週の気温と日照時間</H>
        {weather ? (
          <>
            <p className="mw-lead">
              エリアごとの代表の観測点（気象庁の気象官署）の値です。気温は日平均気温の週の平均、日照時間は週の合計。電気の需要や太陽光の発電量と関わりのある数字として並べています。
              <strong>価格が動いた理由を示すものではありません。</strong>
            </p>
            <div className="mw-table-wrap">
              <table className="mw-table">
                <thead>
                  <tr>
                    <th scope="col">エリア（観測点）</th>
                    <th scope="col" className="num">
                      平均気温（℃）
                    </th>
                    <th scope="col" className="num">
                      前の週との差
                    </th>
                    <th scope="col" className="num mw-wrap">
                      52 週前の同じ週
                    </th>
                    <th scope="col" className="num mw-wrap">
                      日照時間の合計（時間）
                    </th>
                    <th scope="col" className="num">
                      前の週との差
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {weather.rows.map((r) => (
                    <tr key={r.area}>
                      <th scope="row">
                        {r.label}
                        {/* 東京は、エリアの名前と観測点の名前が同じなので、かっこを付けない */}
                        {r.station !== r.label ? (
                          <>
                            <wbr />
                            （{r.station}）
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
          <p className="mw-lead">気温と日照時間は、気象庁の値が 9 か所とも 7 日ぶんそろってから載せます（号が出た 2 日ほど後）。</p>
        )}
      </section>
    </div>
  );
}

/** 数字の読み方（入口のページと号のページで同じ文） */
export function MarketWeeklyReading() {
  return (
    <section className="mw-section">
      <h2 className="mw-h">数字の読み方</h2>
      <ul className="mw-reading">
        <li>
          <strong>週</strong>は、受渡日の月曜から日曜までの 7 日です。スポット市場の価格は受渡の前の日に決まるので、号は 7 日ぶんの値がそろった後に自動で出ます。
        </li>
        <li>
          <strong>値差</strong>は、蓄電池が安い時間に充電し、高い時間に放電するときの、1kWh あたりの価格の差の目安です。高いコマと安いコマは、続いた時間とは限りません。充電と放電の順番も考えていません。
        </li>
        <li>
          値差は市場で観測した価格の差で、<strong>蓄電所の実際の収益ではありません</strong>（充放電のロス・ほかの市場との使い分け・出力の制約などは入っていません）。条件を入れて試算するときは、
          <Link href="/tools/irr-simulator">蓄電池 IRR シミュレーター</Link>を使ってください。
        </li>
        <li>
          <strong>52 週前の同じ週</strong>は、364 日前の月曜から日曜（曜日の並びが同じ 7 日）です。
        </li>
        <li>
          週の平均は、30 分ごとの値（48 コマ × 7 日）の単純な平均です。JEPX のサイトの「日平均」（小数 2 桁）を 7 日ぶん平均した値とは、丸めの順番の違いで 0.01 円ずれることがあります。「前の週との差」は、表に出ている小数 2 桁の値どうしの差です。
        </li>
        <li>
          値動きの理由と、先の見通しは書いていません。理由は、一次の資料に書いてあることだけを、出典を付けて「編集部の見どころ」に書きます。
        </li>
      </ul>
    </section>
  );
}

/**
 * 出所とデータ（JEPX の利用条件: 出所の明示と、加工した旨。license_notice は逐語・リンクは JEPX のトップだけ）。
 * weatherNoticeLines は、気温と日照時間を載せた号があるときだけ入る（気象庁の license_notice の逐語の行）。
 */
export function MarketWeeklySource({ noticeLines, weatherNoticeLines, runDate }: { noticeLines: readonly string[]; weatherNoticeLines: readonly string[]; runDate: string }) {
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
        」（data.eic-jp.org）から読み込んでいます。週の平均・差・順位は、当サイトが日ごとの値から計算しました。もとの値は{' '}
        <a href="https://www.jepx.jp/" target="_blank" rel="noopener noreferrer">
          JEPX のサイト
        </a>
        で公表されています。
      </p>
      {weatherNoticeLines.length > 0 ? (
        <>
          <p className="mw-source-line mw-source-sub">気温と日照時間</p>
          {weatherNoticeLines.map((line) => (
            <p key={line} className="mw-source-line">
              {line}
            </p>
          ))}
          <p className="mw-source-line">
            観測点は、エリアごとに 1 か所（札幌・仙台・東京・名古屋・金沢・大阪・広島・高松・福岡）。気温の週の平均と日照時間の週の合計は、当サイトが日ごとの値から計算したもので、気象庁が作成したものではありません。データは EIC Data から読み込んでいます。
          </p>
        </>
      ) : null}
      <p className="mw-source-line">
        集計した日: {ymdLabel(runDate)}。数字はサイトを作り直すたびに計算し直します。もとの公表値が後から直された場合は、号の数字も変わります。
      </p>
    </section>
  );
}

/** 関連するページ（入口のページと号のページで同じ） */
export function MarketWeeklyRelated() {
  return (
    <section className="mw-section">
      <h2 className="mw-h">関連するページ</h2>
      <ul className="mw-related">
        {/* 月報の便（2026-12-07）: 月ごとのまとめへの入口 */}
        <li>
          <Link href="/market/monthly">蓄電所マーケット月報</Link>（月ごとのまとめ）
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
          <Link href="/tools/irr-simulator">蓄電池 IRR シミュレーター</Link>
        </li>
        <li>
          <Link href="/policy-calendar">政策・法制度カレンダー</Link>（市場に関係する会議・公表の予定）
        </li>
      </ul>
    </section>
  );
}

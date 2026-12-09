/**
 * /methodology — データと計算方法（データと計算方法の便・2026-12-08・やることの一覧 §1 の 3・4）
 *
 * 当サイトの数字が、どこから来て、どう計算し、いつ変わりうるかを 1 か所にまとめる。
 * 各ページの「出所とデータ」の欄・コードの決まり（market-weekly.ts・market-monthly.ts・jepx-dashboard.ts・projects-list.ts・
 * subsidies-meta.ts）と同じことだけを書く。しきい値・日数・観測点・往復効率は、それぞれの 1 か所から読む（#119・焼き込まない）。
 *
 * - 静的なページ（外部を読まない）。版の記録と引用の 1 行は src/lib/methodology.ts。
 * - 書かないこと: 値動きの理由・見通し・提供元の仕組みについての推測（提供元が値をいつ直すか等は、提供元の説明が無い限り書かない）。
 */
import Link from 'next/link';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { siteConfig } from '@/lib/site-config';
import { METHODOLOGY_HISTORY, citationLine, jaDate } from '@/lib/methodology';
import { WEEKLY_FIRST_MONDAY, WEEKLY_LOW_THRESHOLD, WEEKLY_WEATHER_AREAS, WEEKLY_WEATHER_STATION, ymdLabel } from '@/lib/market-weekly';
import { MONTHLY_FIRST, issueLabel } from '@/lib/market-monthly';
import { DASH_DAYS, DASH_MONTHS } from '@/lib/jepx-dashboard';
import { ROUND_TRIP_EFFICIENCY } from '@/lib/storage-assumptions';
import { STATUS_ORDER } from '@/lib/projects-list';

const TITLE = 'データと計算方法';
const DESCRIPTION =
  '蓄電所ネットの数字の出どころ・計算の式・後から変わることがあるか・空欄の意味・引用の書き方。JEPX スポット価格（週次メモ・月報）、気温と日照時間、全国の蓄電所一覧、補助金カレンダー、試算のツール。';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/methodology' },
  openGraph: { title: TITLE, description: DESCRIPTION, type: 'website', images: ['/og-image.png'] },
};

export default function MethodologyPage() {
  const latest = METHODOLOGY_HISTORY[0];
  const stations = WEEKLY_WEATHER_AREAS.map((a) => WEEKLY_WEATHER_STATION[a]).join('・');
  const efficiencyPct = Math.round(ROUND_TRIP_EFFICIENCY.value * 100);
  const effSource = ROUND_TRIP_EFFICIENCY.source as { label?: string; url?: string };
  const example = citationLine({
    siteName: siteConfig.name,
    title: 'JEPX 週次マーケットメモ 2026年11月30日〜12月6日',
    orgName: siteConfig.organization.name,
    url: `${siteConfig.url}/market/weekly/2026-11-30`,
    runDate: '2026-12-07',
    accessDate: '2026-12-09',
  });

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'トップ', item: `${siteConfig.url}/` },
      { '@type': 'ListItem', position: 2, name: TITLE, item: `${siteConfig.url}/methodology` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <SiteHeader />
      <main className="page">
        <div className="page-inner">
          <p className="article-breadcrumb">
            <Link href="/">トップ</Link> / {TITLE}
          </p>
          <h1 className="page-title">{TITLE}</h1>

          <p className="page-lead">
            当サイトの数字が、どこから来て、どう計算し、後から変わることがあるかを、このページにまとめています。それぞれのページの「出所」の欄と同じことを、1 か所に集めたものです。
          </p>
          <p style={{ fontSize: 14, color: 'var(--color-muted)', margin: '0 0 8px' }}>
            {latest.version}（{jaDate(latest.date)}）。変えたときは、ページの末尾の「変更の履歴」に残します。
          </p>

          <section className="page-section">
            <h2>共通の決まり</h2>
            <ul>
              <li>
                <strong>出典</strong>：公的機関・取引所などが公表した値を、それぞれの提供元の利用条件に従って使います。出典と、当サイトが集計・加工したことを、それぞれのページに書いています。
              </li>
              <li>
                <strong>日付</strong>：日本時間（JST）です。JEPX の価格の日付は、受渡日（電気を受け渡す日）です。
              </li>
              <li>
                <strong>計算し直すとき</strong>：市場の数字のページ（JEPX スポット価格ハブ・週次メモ・月報）は、サイトを作り直すたびに計算し直します（毎日 1 回と、一覧を更新したとき）。
              </li>
              <li>
                <strong>後から変わることがあるか</strong>：元の公表値が後から直された場合は、当サイトが読み込む値が直った後、次に作り直したときに当サイトの数字も置き換わります。すでに出た週次メモ・月報の号の数字も変わります。当サイトの誤りを直したときは、
                <Link href="/corrections">訂正履歴</Link>に残します（<Link href="/editorial-policy">編集方針</Link>の「訂正・削除ポリシー」）。
              </li>
              <li>
                <strong>丸め</strong>：週次メモと月報の価格は小数 2 桁で出し、前との差やエリアの差は、画面に出す 2 桁の値どうしで引きます（表の中で引き算が合うように）。
              </li>
              <li>
                <strong>空欄の言葉</strong>：「—」はその期間・その項目の値が無いことです。「調査中」は、蓄電所一覧で出力か容量を一次の資料でまだ確かめられていないもので、0 MW という意味ではありません（その値は合計に入れません）。
              </li>
            </ul>
          </section>

          <section className="page-section">
            <h2>JEPX スポット価格（JEPX スポット価格ハブ・週次メモ・月報）</h2>
            <ul>
              <li>
                <strong>出典</strong>：一般社団法人 日本卸電力取引所（JEPX）「スポット市場」の約定価格（1 日 48 コマ＝30 分ごと）。当サイトは、運営元のエネルギー情報センターのデータの基盤「
                <a href="https://data.eic-jp.org/" target="_blank" rel="noopener noreferrer">
                  EIC Data
                </a>
                」から、日ごとに集計した値を読み込みます。30 分ごとの値は載せていません。元の値は{' '}
                <a href="https://www.jepx.jp/" target="_blank" rel="noopener noreferrer">
                  JEPX のサイト
                </a>
                で公表されています。
              </li>
              <li>
                <strong>日ごとの値</strong>：日平均は、その日の 48 コマの単純平均です。高い 8 コマの平均・安い 8 コマの平均は、その日の値の高い順・安い順に 8 コマ（4 時間ぶん）の平均です。「4 時間ぶんの値差」は高い 8 コマの平均 − 安い 8 コマの平均、「2 時間ぶんの値差」は高い 4 コマの平均 − 安い 4 コマの平均です。値差は、48 コマがそろった日だけ値があります。
              </li>
              <li>
                <strong>週次メモ</strong>：受渡日の月曜から日曜までの 1 週間で、日平均の 7 日の単純平均を出します。9 エリアとシステムプライスの 10 か所とも 7 日そろった週だけを号にします（最初の号は{ymdLabel(WEEKLY_FIRST_MONDAY)}からの週）。前の週と、52 週前の同じ並びの週と比べます。安い 8 コマの平均が {WEEKLY_LOW_THRESHOLD} 円/kWh 以下だった日の数も出します。
              </li>
              <li>
                <strong>月報</strong>：受渡日の暦の 1 か月で、日平均の、その月の全部の日の単純平均を出します。全部の日がそろった月だけを号にし、月が終わった次の日から出します（最初の号は{issueLabel(MONTHLY_FIRST)}）。前の月と、前の年の同じ月と比べます。月報の「制度・蓄電所・補助金の 1 か月」の節は、当サイトの一覧からサイトを作り直すたびに抜き出すので、一覧を直すと号の中身も変わります。
              </li>
              <li>
                <strong>JEPX スポット価格ハブの下半分</strong>：直近 {DASH_DAYS} 日の日ごとの値と、全部の日がそろった直近 {DASH_MONTHS} か月の月ごとの平均です。「値差の試算」は、容量 × 1,000 ×（高い 8 コマの平均 − 安い 8 コマの平均 ÷ 往復効率）で、1 日 1 回、その日の高い 8 コマで放電し安い 8 コマで充電できたとした場合の差額です（負になる日は 0）。往復効率の初めの値は {efficiencyPct}%（
                {effSource.url ? (
                  <a href={effSource.url} target="_blank" rel="noopener noreferrer">
                    {effSource.label ?? 'NREL ATB'}
                  </a>
                ) : (
                  effSource.label ?? 'NREL ATB'
                )}
                ）。上限の目安で、実際の収益ではありません（手数料・費用・劣化・ほかの市場との使い分け・充電と放電の順番は入っていません）。
              </li>
              <li>
                <strong>書かないこと</strong>：値動きの理由・先の見通し・売り買いのすすめは書きません。文は、表の数字をそのまま読む決まった形だけです。
              </li>
            </ul>
          </section>

          <section className="page-section">
            <h2>気温と日照時間（週次メモ）</h2>
            <ul>
              <li>
                <strong>出典</strong>：気象庁の観測値（EIC Data 経由）。観測点はエリアごとに 1 か所（{stations}）です。
              </li>
              <li>
                <strong>計算</strong>：日平均気温の 7 日の平均と、日照時間の 7 日の合計です。9 か所とも 7 日そろった週だけ載せます。この平均と合計は当サイトが計算したもので、気象庁が作成したものではありません。
              </li>
            </ul>
          </section>

          <section className="page-section">
            <h2>全国の蓄電所一覧（月報の「蓄電所の 1 か月」・事業者 Top50 を含む）</h2>
            <ul>
              <li>
                <strong>出典</strong>：事業者・自治体などの発表です。それぞれの蓄電所のページに出典を書いています。一覧は当サイトが確かめて載せたものだけで、国内の全部ではありません。
              </li>
              <li>
                <strong>状態</strong>：{STATUS_ORDER.join('・')}。出典の言い方をもとに当サイトが整理したものです。状態の欄が空のものは、一覧では「その他」にまとめています。運転開始の時期は、出典で分かる細かさで書いています（「2027年度」のように月まで分からないものもあります）。
              </li>
              <li>
                <strong>「調査中」</strong>：出力か容量を一次の資料でまだ確かめられていないものです。表では「調査中」と書き、その値は合計に入れません（もう片方の値が分かっていれば、そちらは合計に入ります）。
              </li>
              <li>
                <strong>加えた日・直した日</strong>：<Link href="/tracker/pf">追加・更新の履歴</Link>にあります。
              </li>
              <li>
                <strong>事業者 Top50</strong>：一覧の蓄電所を事業者ごとに合わせた、蓄電容量（MWh）の合計の順です（計画中・建設中も含みます。サイトを作り直すときに集計）。評価の順位ではありません。
              </li>
            </ul>
          </section>

          <section className="page-section">
            <h2>補助金カレンダー（月報の「次の月に締切があるもの」を含む）</h2>
            <ul>
              <li>
                <strong>出典</strong>：国・自治体などの公募のページです。それぞれの補助金のページに出典を書いています。
              </li>
              <li>
                <strong>状態</strong>：締切と受付開始の日付から決めます。締切が過ぎたものは「受付終了」、受付開始の日が先のものは「公募予定」です。元のページで受付を終えたと書かれたもの（予算の上限など）も「受付終了」、採択の結果が出たものは「採択結果公表」にしています。期日の無いものには状態を付けません。
              </li>
              <li>
                <strong>締切の書き方</strong>：元のページの書き方のままです。日まで書いていない締切に、日を足しません。申請の前に、それぞれのページから一次の公募要領を確かめてください。
              </li>
            </ul>
          </section>

          <section className="page-section">
            <h2>試算のツール</h2>
            <p>
              IRR シミュレーターなどの試算のツールは、使う方が入れた前提で計算するもので、当サイトの予測ではありません。初めに入っている値は、計算を始めるための仮の値です。
            </p>
          </section>

          <section className="page-section">
            <h2>引用の書き方</h2>
            <p>次の形をおすすめします。週次メモ・月報・JEPX スポット価格ハブには、この形の 1 行をコピーできるボタンがあります。</p>
            <p className="method-example">{example}</p>
            <p>
              集計日は、当サイトが数字を計算した日です。グラフや表に数字を使うときは、元の提供元（JEPX・気象庁など）の出典も書いてください（JEPX は、出所を明示することを利用の条件にしています）。
            </p>
          </section>

          <section className="page-section">
            <h2>変更の履歴</h2>
            <ul>
              {METHODOLOGY_HISTORY.map((r) => (
                <li key={`${r.version}-${r.date}`}>
                  {r.version}（{jaDate(r.date)}）：{r.change}
                </li>
              ))}
            </ul>
            <p>
              このページは順に増やします（系統空き容量・事業者ナビ・売買・出資トラッカーなど）。数字の誤りや分かりにくい所は、
              <Link href="/editorial-policy">編集方針</Link>の「読者からのご指摘」の窓口へお寄せください。
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

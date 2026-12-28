import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { TimeSwitch } from '@/components/TimeSwitch';
import { siteConfig } from '@/lib/site-config';
import { ENDS_AT, POSTED_ON, PPS_PAGE, PPS_URL, SEMINAR_SLUG as SLUG, STARTS_AT } from './seminar';

// 前例 /info/seminar-bess-investment-2026-10-14（An-1）と同じ静的 1 枚ページ（An-2・2026-12-28）。
// 一次: https://pps-net.org/seminar/183704（2026-12-28 取得）。本文は一次の記載の範囲だけで起こした
//   （固有名詞・日時・料金・主催・協力・講師・進行は一次と突合済み）。
// ★中立方針: 主催（NRTエナジーブリッジ・RAUL）と、当サイト運営団体（EIC）が「協力」であることを冒頭で明示する。
//   有料の動画教材の発売記念で、冒頭と最後に教材の案内があることも、一次のとおりに書く。
// ★申込は新電力ネット側で完結（蓄電所ネットは個人情報を持たない）。
export const dynamic = 'force-static';
// ★開催後の表示: TimeSwitch で閲覧時点に合わせて切り替えるが、それは JS 実行後の表示。
//   初期 DOM（#107・JS を実行しないクローラ）も開催後の状態に揃えるため ISR にする（前例 An-1 と同じ）。
//   このページは microCMS を読まない（外部 API 0）。
export const revalidate = 3600;

/** 掲載日の表示（YYYY-MM-DD → YYYY年M月D日） */
const [PY, PM, PD] = POSTED_ON.split('-').map(Number);
const POSTED_LABEL = `${PY}年${PM}月${PD}日`;

const NAME = 'AIデータセンター時代の電力 ― 4つの変化と、それぞれの立場で次に確かめること';
const TITLE = 'AIデータセンターの電力・調達セミナー（2027/1/20・無料オンライン）';
const DESCRIPTION =
  '2027年1月20日（水）12:00〜12:50、Zoom で開催される無料セミナーのご案内。主催はNRTエナジーブリッジ株式会社とRAUL株式会社、協力は当サイト運営団体の一般社団法人エネルギー情報センター（新電力ネット運営事務局）。データセンターの電力をめぐる4つの変化を、成田哲治 氏が解説。申込は新電力ネットで受付。';

export const metadata: Metadata = {
  // layout の titleTemplate が「 | 蓄電所ネット」を付与するため手書きサフィックスは持たない（#88）
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `/info/${SLUG}` },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: 'website',
    url: `https://bess-net.jp/info/${SLUG}`,
    images: ['https://bess-net.jp/og-image.png'],
  },
};

/** 講演で取り上げる 4 つの変化（一次の「講演で取り上げる4つの変化」を短くしたもの） */
const CHANGES: [string, string][] = [
  ['需要', '電力需要の見通しは、減少から増加へ変わった。増加分は、データセンターが集まる地域に偏ると見込まれる'],
  ['系統と地域', '東京圏では系統接続が需要に追いつかず、連系を待つ案件が生じている。地方では、自治体によるデータセンターの誘致が進められている'],
  ['制度と環境価値・分散型エネルギーリソース', '2026年に相次いだ制度変更と、2027年4月に始まる予定の大口需要に関する規律。蓄電池や需要調整を活用し、電力市場へ参加する方法も取り上げる'],
  ['関わる立場の多さ', 'データセンター事業者、送配電事業者、自治体、発電事業者、小売電気事業者、アグリゲーター、利用企業、国など、多くの関係者が携わる'],
];

const AGENDA: [string, string][] = [
  ['開会・動画教材のご紹介（約5分）', '当日の進行と、講演のもとになった動画教材の構成の紹介'],
  ['講演（約40分）', '4つの変化を順に取り上げ、最後に、それぞれの立場で次に確認したい事項を整理する'],
  ['動画教材のご案内・閉会（約5分）', '動画教材の内容、価格、購入方法などの案内'],
];

export default function AiDatacenterPowerSeminarPage() {
  // サーバの描画時点（ISR の再生成時点）。TimeSwitch の初回描画と JSON-LD の受付状態をこの時点で決める
  const renderedAt = Date.now();
  const endedAtRender = renderedAt >= Date.parse(ENDS_AT);
  /** 開催前 / 開催後で出し分ける（閲覧時点で選び直す） */
  const sw = (before: ReactNode, after: ReactNode) => (
    <TimeSwitch renderedAt={renderedAt} switchAt={ENDS_AT} before={before} after={after} />
  );

  const overviewRows: [string, ReactNode][] = [
    ['セミナー名', `AIデータセンターの電力・調達セミナー「${NAME}」`],
    ['日時', '2027年1月20日（水）12:00〜12:50'],
    [
      '形式',
      sw('オンライン（Zoom）。参加用のURLは、お申し込み後の受付完了メールで案内されます。', 'オンライン（Zoom）'),
    ],
    ['料金', '無料（事前のお申し込みが必要）'],
    ['対象', 'データセンターの電力調達・供給に携わっている方、または今後携わる予定の企業・団体の方'],
    ['主催', 'NRTエナジーブリッジ株式会社、RAUL株式会社'],
    ['協力', '一般社団法人エネルギー情報センター 新電力ネット運営事務局'],
    ['講師', '成田 哲治 氏（NRTエナジーブリッジ株式会社 代表取締役）'],
    ['録画・資料', 'お申し込みの方は、後日、期間を限って録画を視聴できます（講演の資料の配布はありません）'],
    [
      '申込',
      sw(
        '新電力ネットのセミナーページで受付（お勤め先のメールアドレスでのお申し込み。申込締切・定員の記載なし。2026年12月28日確認）',
        '受付は終了しました（2027年1月20日開催）',
      ),
    ],
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: `AIデータセンターの電力・調達セミナー「${NAME}」`,
    startDate: STARTS_AT,
    endDate: ENDS_AT,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode',
    location: { '@type': 'VirtualLocation', url: PPS_PAGE },
    organizer: [
      { '@type': 'Organization', name: 'NRTエナジーブリッジ株式会社' },
      { '@type': 'Organization', name: 'RAUL株式会社' },
    ],
    performer: { '@type': 'Person', name: '成田哲治' },
    isAccessibleForFree: true,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'JPY',
      // 前例と同じく utm 付き申込 URL は置かない。受付状態は描画時点で導出
      url: PPS_PAGE,
      availability: endedAtRender ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
    },
    description:
      'データセンターの電力調達・供給に携わる方に向けた無料のオンラインセミナー。需要、系統と地域、制度と環境価値・分散型エネルギーリソース、関わる立場の多さという4つの変化を取り上げる。主催はNRTエナジーブリッジ株式会社とRAUL株式会社、協力は一般社団法人エネルギー情報センター 新電力ネット運営事務局。',
    inLanguage: 'ja-JP',
    publisher: {
      '@type': 'Organization',
      name: siteConfig.organization.name,
      url: siteConfig.organization.url,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SiteHeader />
      <main className="section">
        <article className="section-inner article-detail" style={{ maxWidth: 860 }}>
          <p className="article-breadcrumb">
            <Link href="/">トップ</Link> / <Link href="/info">お知らせ</Link> / セミナー案内
          </p>
          <span className="article-category">セミナー</span>
          <h1
            className="article-title"
            style={{ fontSize: '1.45rem', lineHeight: 1.5, marginTop: 12 }}
          >
            【1/20(水) 無料オンライン】
            <br />
            AIデータセンター時代の電力 ― 4つの変化と、それぞれの立場で次に確かめること
          </h1>
          <p className="article-meta">{POSTED_LABEL}掲載</p>

          {/* 中立方針: 運営者の告知であることと、主催・協力の関係を冒頭で明示する */}
          <div
            style={{
              margin: '16px 0 20px',
              padding: '12px 16px',
              background: '#f8fafc',
              border: '1px solid var(--color-border)',
              borderLeft: '4px solid #0F2D4F',
              borderRadius: 6,
              fontSize: 15,
              lineHeight: 1.8,
            }}
          >
            本セミナーの主催は、NRTエナジーブリッジ株式会社とRAUL株式会社です。
            <strong>当サイト（蓄電所ネット）の運営団体である一般社団法人エネルギー情報センター（新電力ネット運営事務局）が協力</strong>
            しています。本ページは運営者による告知です。
            {/* RAUL の開示は前例 An-1 と同じ文（兼務だけを書く。本セミナーでの同氏の役割は一次に記載が無いので書かない） */}
            なお、主催者の一方であるRAUL株式会社の代表取締役は、当サイトの運営団体である一般社団法人エネルギー情報センターの理事（江田健二 氏）でもあります。
          </div>

          {sw(
            null,
            <div
              style={{
                margin: '0 0 24px',
                padding: '14px 18px',
                background: '#fef2f2',
                border: '2px solid #b91c1c',
                borderRadius: 8,
                fontSize: 15,
                fontWeight: 700,
                color: '#b91c1c',
                lineHeight: 1.7,
              }}
            >
              本セミナーの開催は終了しました（2027年1月20日開催）。
            </div>,
          )}

          <div className="article-body">
            <p>
              データセンターを取り巻く電力の前提は、需要、系統と地域、制度と環境価値、関係者の多様化という4つの面で変わりつつあります。この4つの変化と、立場ごとに次に確認したい事項を、
              <strong>成田 哲治 氏</strong>
              （NRTエナジーブリッジ株式会社 代表取締役）が解説するオンラインセミナーです（Zoom・50分・無料）。主催者は、データセンターの新設・増設や用地選定、電力調達や系統接続を担当する方、データセンターへの電力供給や提案を検討している電力会社・新電力・アグリゲーターの方などに向けた内容と案内しています。
            </p>

            <h2>開催概要</h2>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: 15,
                lineHeight: 1.8,
              }}
            >
              <tbody>
                {overviewRows.map(([label, value]) => (
                  <tr key={label} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <th
                      style={{
                        padding: '8px 12px 8px 0',
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                        verticalAlign: 'top',
                        width: 88,
                        color: 'var(--color-muted)',
                        textAlign: 'left',
                      }}
                    >
                      {label}
                    </th>
                    <td style={{ padding: '8px 0' }}>{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h2>講演で取り上げる4つの変化（主催者の案内より）</h2>
            <ul style={{ paddingLeft: 20, lineHeight: 1.9 }}>
              {CHANGES.map(([k, v]) => (
                <li key={k}>
                  <strong>{k}</strong>：{v}
                </li>
              ))}
            </ul>
            <p style={{ fontSize: 15, color: 'var(--color-muted)', lineHeight: 1.8 }}>
              ※ 主催者の案内では、内容は変更になる場合があるとされています。また、本セミナーは情報提供を目的としており、個別案件の結果を保証するものではないとされています。
            </p>

            <h2>当日の進行</h2>
            <ul style={{ paddingLeft: 20, lineHeight: 1.9 }}>
              {AGENDA.map(([k, v]) => (
                <li key={k}>
                  <strong>{k}</strong>：{v}
                </li>
              ))}
            </ul>
            <p style={{ fontSize: 15, color: 'var(--color-muted)', lineHeight: 1.8 }}>
              ※ 当日は、質疑応答の時間はありません。質問は、セミナーの終了後に、主催者がメールで受け付けると案内されています。
            </p>

            <h2>動画教材の案内があります</h2>
            <p>
              本セミナーは、動画教材「AIデータセンターの電力・調達」（全7章）の発売を記念して開催されます。主催者の案内によると、セミナーの冒頭と最後に動画教材の案内があり、動画教材の価格は198,000円（税込）です。動画教材を購入していなくても、セミナーには無料で参加できます。
            </p>

            <h2>講師</h2>
            <p>
              <strong>成田 哲治 氏</strong>（NRTエナジーブリッジ株式会社 代表取締役）
              <br />
              金融・商社・ITの法人営業を経て、エネルギー業界へ。大手新電力で法人営業と営業企画に携わり、国内大手電力会社のグループ会社で新規事業開発と事業企画を担当。2023年に独立し、2025年9月にNRTエナジーブリッジ株式会社として法人化。現在は複数の企業の顧問として、系統用蓄電池の事業開発、フィジカルPPAの組成、小売電気事業への参入の検討などを支援している（主催者の案内より）。
            </p>
          </div>

          {sw(
            <div
              style={{
                margin: '32px 0',
                padding: 24,
                background: '#f8fafc',
                border: '2px solid #0F2D4F',
                borderRadius: 8,
                textAlign: 'center',
              }}
            >
              <p
                style={{
                  fontSize: 15,
                  fontWeight: 700,
                  marginBottom: 16,
                  marginTop: 0,
                  color: '#0F2D4F',
                }}
              >
                お申し込みは新電力ネットのセミナーページで受け付けています
              </p>
              <a
                href={PPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-block',
                  background: '#0F2D4F',
                  color: '#fff',
                  padding: '12px 28px',
                  borderRadius: 4,
                  fontSize: 15,
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                申し込みページへ（新電力ネット）→
              </a>
            </div>,
            <div
              style={{
                margin: '32px 0',
                padding: 24,
                background: '#f8fafc',
                border: '2px solid #6b7280',
                borderRadius: 8,
                textAlign: 'center',
              }}
            >
              <p style={{ fontSize: 15, fontWeight: 700, margin: 0, color: '#374151' }}>
                開催は終了しました
              </p>
            </div>,
          )}

          <p
            style={{
              fontSize: 15,
              color: 'var(--color-muted)',
              lineHeight: 1.7,
              marginBottom: 24,
            }}
          >
            {sw(
              '※ 本ページは案内です。お申し込みの受付は、主催者が新電力ネットのセミナーページで行います。蓄電所ネット（本サイト）ではお申し込みの受付・個人情報の取得を行いません。蓄電所ネットは、セミナーと動画教材の内容を保証するものではありません。',
              '※ 本ページは開催案内の記録です。お申し込みの受付は、主催者が新電力ネットのセミナーページで行いました。蓄電所ネット（本サイト）ではお申し込みの受付・個人情報の取得を行っていません。',
            )}
          </p>

          <section
            style={{
              margin: '8px 0 32px',
              padding: 20,
              background: 'var(--color-bg)',
              border: '1px solid var(--color-border)',
              borderRadius: 8,
            }}
          >
            <h2 style={{ fontSize: 16, fontWeight: 700, marginTop: 0, marginBottom: 12 }}>
              関連する蓄電所ネットのページ
            </h2>
            <ul style={{ fontSize: 15, lineHeight: 1.9, paddingLeft: 20, margin: 0 }}>
              <li>
                <Link href="/grid">変電所別 系統空き容量データベース（全国の変電所の空き容量）</Link>
              </li>
              <li>
                <Link href="/tools/grid-connection-check">系統連系診断（候補地の近くの変電所と空き容量を調べる）</Link>
              </li>
              <li>
                <Link href="/policy-calendar">政策・法制度カレンダー（制度の審議と施行の予定）</Link>
              </li>
            </ul>
          </section>

          <p className="back-link">
            <Link href="/info">← お知らせ一覧へ戻る</Link>
          </p>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}

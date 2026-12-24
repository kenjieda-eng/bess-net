/**
 * /start/sell — 入口LP「蓄電所を売りたい・案件をお持ちの方へ」（入口再設計2026-07-15）
 * 設計: 1ページ=1意図=1CTA（operating-bess-introduction 型）・SSG・外部API 0・リンク厳選
 */
import Link from 'next/link';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { siteConfig } from '@/lib/site-config';
import StartTrustBlock from '@/components/StartTrustBlock';
import ConsultDemandNote from '@/components/ConsultDemandNote';
import { contactUrl } from '@/lib/contact-link';

export const dynamic = 'force-static';

const CONTACT_URL = contactUrl({ campaign: 'funnel_sell', position: 'cta' });

const LEAD =
  '保有する蓄電所の売却・譲渡、開発中案件や土地の活用など、売り手側のご相談を EIC の専門家チームが無料で承ります。';

export const metadata: Metadata = {
  // layout の titleTemplate が「 | 蓄電所ネット」を自動付与（#88）
  title: '蓄電所を売りたい・案件をお持ちの方へ',
  description: LEAD,
  alternates: { canonical: '/start/sell' },
  openGraph: {
    title: '蓄電所を売りたい・案件をお持ちの方へ',
    description: LEAD,
    type: 'website',
    url: 'https://bess-net.jp/start/sell',
    images: ['https://bess-net.jp/og-image.png'],
  },
};

export default function StartSellPage() {
  return (
    <>
      <SiteHeader />
      <main className="section">
        <article className="section-inner article-detail" style={{ maxWidth: 860 }}>
          <p className="article-breadcrumb">
            <Link href="/">トップ</Link> / 売りたい・案件がある
          </p>
          <span className="article-category">はじめての方へ</span>
          <h1
            className="article-title"
            style={{ fontSize: '1.45rem', lineHeight: 1.5, marginTop: 12 }}
          >
            蓄電所を売りたい・案件をお持ちの方へ
          </h1>

          <div className="article-body">
            <p>{LEAD}</p>
            {/* 問い合わせを増やす便その1（2026-12-14）: ご相談が多いことの 1 行（文は ConsultDemandNote の 1 か所） */}
            <ConsultDemandNote />

            <h2>こんな方へ</h2>
            <ul style={{ paddingLeft: 20, lineHeight: 1.9 }}>
              <li>稼働中の蓄電所の売却・譲渡先を探している</li>
              <li>開発中の案件・系統枠・土地の活用先を探している</li>
              <li>保有資産の売却時期・進め方を相談したい</li>
            </ul>

            <h2>できること</h2>
            <ol style={{ paddingLeft: 20, lineHeight: 1.9 }}>
              <li><strong>買い手候補のご紹介</strong></li>
              <li><strong>相場感・市場環境の情報提供</strong></li>
              <li><strong>条件整理から交渉プロセスまでの伴走</strong></li>
            </ol>
            <p>
              <strong>ご相談・お問い合わせは無料です。</strong>
            </p>

            {/* ── 3LP増補 A案（2026-07-19）: 固有節→流れ→安心材料→相談前FAQ。CTA/リンク4本/titleは不変（2026-10-17 に「さらに詳しく」へ /start/operate を 1 本追加。2026-12-16 に /start/sell/documents を本文と「さらに詳しく」に 1 本ずつ追加） ── */}
            <h2>ご相談時に「あると話が早い」情報（5点）</h2>
            <ol style={{ paddingLeft: 20, lineHeight: 1.9 }}>
              <li>所在地（都道府県・市区町村）</li>
              <li>規模（kW／kWh）</li>
              <li>系統連系の状況（承諾前・承諾済・連系済）</li>
              <li>段階（開発中・建設中・稼働中）</li>
              <li>ご希望の時期・条件感</li>
            </ol>
            <p>
              <strong>そろっていなくても大丈夫です。</strong>
              分かる範囲でお知らせいただければ、確認しながら進めます。
            </p>
            {/* 売る前にそろえる書類の便（2026-12-16）: 書類の一覧への 1 行 */}
            <p>
              {'売却の相談で確かめられる書類と記録は、'}
              <Link href="/start/sell/documents">蓄電所を売る前にそろえる書類</Link>
              {'に一覧にしています（そろえ方つき）。'}
            </p>

            <h2>ご相談の流れ（3ステップ）</h2>
            <ol style={{ paddingLeft: 20, lineHeight: 1.9 }}>
              <li><strong>フォームから送信</strong> ── 上の5点は分かる範囲で。</li>
              <li><strong>EICチームから返信</strong> ── 内容を確認し、折り返しご連絡します。</li>
              <li><strong>オンライン等でご相談</strong> ── 市場環境の共有と、進め方のご提案をします。</li>
            </ol>
            <p>ここまですべて無料です。ご相談によって売却の義務が生じることはありません。</p>

            <StartTrustBlock />

            <h2>ご相談前のよくある質問</h2>
            <p>
              <strong>Q. 売却を決めていない段階（相場感を知りたいだけ）でも良いですか？</strong>
              <br />
              A. 構いません。市場環境や進め方の情報提供だけのご相談も承ります。
            </p>
            <p>
              <strong>Q. 案件情報の扱いが心配です。</strong>
              <br />
              A. ご相談内容・案件情報は、相談対応の目的以外には使いません。買い手候補への提示は、ご了承をいただいてから行います。
            </p>
            <p>
              <strong>Q. 開発途中の案件・土地だけでも相談できますか？</strong>
              <br />
              A. できます。系統枠・用地の段階からのご相談も対象です。
            </p>
          </div>

          {/* CTA（1ページ=1CTA） */}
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
            <p style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, marginTop: 0, color: '#0F2D4F' }}>
              ご相談・ご質問は EIC お問い合わせフォームから（無料）
            </p>
            <a
              href={CONTACT_URL}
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
              EIC お問い合わせフォームへ →
            </a>
          </div>

          <p style={{ fontSize: 15, color: 'var(--color-muted)', lineHeight: 1.7, marginBottom: 24 }}>
            本サービスは、蓄電所ネットの運営元である{siteConfig.organization.name}（EIC）が承ります。
          </p>

          {/* さらに詳しく（厳選4本＋運営している方の入口・2026-10-17／売る前にそろえる書類・2026-12-16／売るときの流れの解説・1月1週の解説の便） */}
          <section
            style={{
              padding: 16,
              background: 'var(--color-bg)',
              border: '1px solid var(--color-border)',
              borderRadius: 8,
              fontSize: 15,
            }}
          >
            <h2 style={{ fontSize: 15, fontWeight: 700, marginTop: 0, marginBottom: 8 }}>さらに詳しく</h2>
            <ul style={{ lineHeight: 1.9, paddingLeft: 20, margin: 0 }}>
              <li><Link href="/explainer/selling-bess-process">蓄電所を売るときの流れ（解説）</Link></li>
              <li><Link href="/start/sell/documents">蓄電所を売る前にそろえる書類</Link></li>
              <li><Link href="/info/operating-bess-introduction">稼働中蓄電所のご紹介</Link></li>
              <li><Link href="/anken">蓄電所の流通案件（全国）</Link></li>
              <li><Link href="/seller/developer">プロジェクトデベロッパー向けページ</Link></li>
              <li><Link href="/subsidies">蓄電池 補助金カレンダー</Link></li>
              <li><Link href="/start/operate">蓄電所を運営している方へ</Link></li>
            </ul>
          </section>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}

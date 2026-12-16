/**
 * /start/sell/documents — 蓄電所を売る前にそろえる書類（売る前にそろえる書類の便・2026-12-16）
 *
 * 設計:
 *   - 評価軸セルフチェック（/tools/asset-check）の 8 軸の問いを、「そろえる書類・記録」の一覧として並べ直したページ。
 *     問いの文・そろえ方（nextAction）・当てはまる場合（appliesWhen）は src/data/asset-check-questions.ts をそのまま使う（手で写さない）。
 *     見出し（書類・記録の名前）だけ src/data/sell-documents.ts に置く。問いの id と見出しの key が 1 対 1 でなければビルドを止める。
 *   - 件数（軸の数・問いの数）は定義から数える（手で書かない）。
 *   - 相談の窓口は 1 つ（EIC のお問い合わせフォーム・contactUrl の campaign 'sell_documents'）。クリックは root layout の
 *     ContactClickTracker が GA4 の contact_click で数える。ご相談が多いことの 1 行は ConsultDemandNote の 1 か所の文。
 *   - force-static。外部 API 0（鉄則 #2）。保存・送信の機能は無い。
 *   - 日本語の文の途中に JSX の改行由来の半角空白を入れないよう、段落は文字列で書く。
 */
import { Fragment } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import ConsultDemandNote from '@/components/ConsultDemandNote';
import { siteConfig } from '@/lib/site-config';
import { contactUrl } from '@/lib/contact-link';
import { ASSET_CHECK_AXES, ASSET_CHECK_QUESTIONS } from '@/data/asset-check-questions';
import { SELL_DOCUMENT_LABELS } from '@/data/sell-documents';
import { LEDGER_CHECKLIST_ITEMS, LEDGER_SHEET_NAMES } from '@/lib/asset-ledger-spec';

export const dynamic = 'force-static';

const PAGE_PATH = '/start/sell/documents';
const CONTACT_URL = contactUrl({ campaign: 'sell_documents', position: 'cta' });

const N_Q = ASSET_CHECK_QUESTIONS.length;
const N_AX = ASSET_CHECK_AXES.length;
// 軸名の中に「・」がある（施工・EPC など）ので、区切りは「／」
const AXIS_LABELS = ASSET_CHECK_AXES.map((a) => a.label).join('／');

const H1 = '蓄電所を売る前にそろえる書類';
const TITLE = `${H1}（${N_AX} 分野 ${N_Q} 項目の一覧）`;
const DESCRIPTION =
  `系統用蓄電所の売却（譲渡）の前にそろえる書類と記録を、${AXIS_LABELS}の ${N_AX} 分野 ${N_Q} 項目で一覧に。` +
  '各項目に、そろえ方（受け取り先・調べ方）を付けています。借入や保険の相談の準備にも。書類がそろっていなくても、売却のご相談を承ります。';

/** 軸ごとの行。問いの id と見出しが 1 対 1 でなければビルドを止める（見出しの付け忘れ・余りを本番に出さない） */
function sellDocumentRows() {
  const ids = ASSET_CHECK_QUESTIONS.map((q) => q.id);
  const missing = ids.filter((id) => !SELL_DOCUMENT_LABELS[id]);
  const extra = Object.keys(SELL_DOCUMENT_LABELS).filter((k) => !ids.includes(k));
  if (missing.length || extra.length) {
    throw new Error(`[sell-documents] 見出しと問いが 1 対 1 でない（見出しが無い: ${missing.join('・') || 'なし'}／余り: ${extra.join('・') || 'なし'}）`);
  }
  return ASSET_CHECK_AXES.map((axis) => ({
    axis,
    items: ASSET_CHECK_QUESTIONS.filter((q) => q.axis === axis.key).map((q) => ({ q, label: SELL_DOCUMENT_LABELS[q.id] })),
  }));
}
const ROWS = sellDocumentRows();

export const metadata: Metadata = {
  // layout の titleTemplate が「 | 蓄電所ネット」を自動付与（#88）
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PAGE_PATH },
  openGraph: {
    title: TITLE,
    description: `売却の前にそろえる書類と記録の一覧（${N_AX} 分野 ${N_Q} 項目・そろえ方つき）。書類がそろっていなくても、売却のご相談を承ります。`,
    type: 'website',
    url: `${siteConfig.url}${PAGE_PATH}`,
    images: [`${siteConfig.url}/og-image.png`],
  },
};

const linkStyle = { color: 'var(--color-accent)' } as const;
const SN = LEDGER_SHEET_NAMES;

/** 文の中の URL と当サイトのページ（/tools/…・/grid）をリンクにする（AssetChecker の LinkText と同じ規則・長い URL は折り返す） */
const LINK_RE = /(https?:\/\/[^\s）」、。]+|\/(?:tools|grid)(?:\/[a-z0-9-]+)*)/g;
function LinkText({ text }: { text: string }) {
  const parts = text.split(LINK_RE);
  return (
    <>
      {parts.map((p, i) => {
        if (i % 2 === 0) return <Fragment key={i}>{p}</Fragment>;
        return p.startsWith('http') ? (
          <a key={i} href={p} target="_blank" rel="noopener noreferrer" style={{ ...linkStyle, overflowWrap: 'anywhere' }}>{p}</a>
        ) : (
          <Link key={i} href={p} style={linkStyle}>{p}</Link>
        );
      })}
    </>
  );
}

export default function SellDocumentsPage() {
  const url = `${siteConfig.url}${PAGE_PATH}`;
  const pageJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: TITLE,
    url,
    inLanguage: 'ja-JP',
    isAccessibleForFree: true,
    publisher: { '@type': 'Organization', name: siteConfig.organization.name, url: siteConfig.organization.url },
  };
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'トップ', item: `${siteConfig.url}/` },
      { '@type': 'ListItem', position: 2, name: '売りたい・案件がある', item: `${siteConfig.url}/start/sell` },
      { '@type': 'ListItem', position: 3, name: '売る前にそろえる書類', item: url },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(pageJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <SiteHeader />
      <main className="section">
        <article className="section-inner article-detail" style={{ maxWidth: 860 }}>
          <p className="article-breadcrumb">
            <Link href="/">トップ</Link> / <Link href="/start/sell">売りたい・案件がある</Link> / 売る前にそろえる書類
          </p>
          <span className="article-category">売りたい方へ</span>
          <h1 className="article-title" style={{ fontSize: '1.45rem', lineHeight: 1.5, marginTop: 12 }}>
            {H1}
          </h1>

          <div className="article-body">
            <p>
              {'系統用蓄電所の売却（譲渡）の相談では、買い手から、書類や記録がそろっているかを確かめられます（いわゆるデューデリジェンス）。借入や保険の相談でも、同じように確かめられます。' +
                `このページは、当サイトの評価軸セルフチェックの ${N_AX} 分野 ${N_Q} 項目を、そろえる書類と記録の一覧にまとめ直したものです。それぞれに、そろえ方（受け取り先・調べ方）を付けています。`}
            </p>
            {/* 問い合わせを増やす便その1（2026-12-14）と同じ 1 行（文は ConsultDemandNote の 1 か所） */}
            <ConsultDemandNote />
            <p style={{ fontSize: 15 }}>
              {'書類がそろっていなくても、ご相談いただけます（'}
              <a href="#consult">ページの下のご相談の窓口へ</a>
              {'）。'}
            </p>

            <h2>使い方</h2>
            <ol style={{ listStyle: 'decimal' }}>
              <li>{'分野ごとの一覧で、手元にある書類と、まだ無い書類を分けます。'}</li>
              <li>{'まだ無い書類は「そろえ方」に沿って、受け取り先に求めるか、自分で調べて記録を残します。「当てはまる場合」が書いてある項目は、当てはまらなければ、この一覧では対象外です。'}</li>
              <li>
                {'そろえた書類の名前・発行者・保管場所・期限は、'}
                <Link href="/tools/asset-ledger">資産台帳テンプレート（xlsx）</Link>
                {`の「${SN.documents}」シートに一覧にできます。分野ごとに、どれだけ整っているかを見たいときは、`}
                <Link href="/tools/asset-check">評価軸セルフチェック</Link>
                {'で「はい／いいえ／不明」に答えます。'}
              </li>
            </ol>

            <nav aria-label="分野" style={{ fontSize: 15, lineHeight: 1.9, marginBottom: 8 }}>
              <strong>{'分野: '}</strong>
              {ROWS.map(({ axis, items }, i) => (
                <span key={axis.key}>
                  {i > 0 ? '／' : ''}
                  <a href={`#axis-${axis.key}`}>{`${axis.label}（${items.length}）`}</a>
                </span>
              ))}
            </nav>

            {ROWS.map(({ axis, items }) => (
              <section key={axis.key} aria-labelledby={`axis-${axis.key}`}>
                <h2 id={`axis-${axis.key}`} className="anchor-below-header">{`${axis.label}（${items.length} 項目）`}</h2>
                <ul style={{ listStyle: 'none', paddingLeft: 0 }}>
                  {items.map(({ q, label }) => (
                    <li
                      key={q.id}
                      id={`doc-${q.id}`}
                      className="anchor-below-header"
                      style={{ marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid var(--color-border)', overflowWrap: 'anywhere' }}
                    >
                      <p style={{ margin: '0 0 4px', fontWeight: 700, color: 'var(--color-navy)', lineHeight: 1.6 }}>{`${q.id}　${label}`}</p>
                      <p style={{ margin: '0 0 4px', fontSize: 15, lineHeight: 1.75 }}>
                        {'そろえ方: '}
                        <LinkText text={q.nextAction} />
                      </p>
                      {q.allowsNotApplicable ? (
                        <p style={{ margin: '0 0 4px', fontSize: 14, lineHeight: 1.7, color: 'var(--color-muted)' }}>{`当てはまる場合: ${q.appliesWhen}`}</p>
                      ) : null}
                      <details style={{ fontSize: 14, lineHeight: 1.7 }}>
                        <summary style={{ cursor: 'pointer', color: 'var(--color-muted)' }}>確かめる内容（セルフチェックの問い）</summary>
                        <p style={{ margin: '6px 0 4px' }}>{q.question}</p>
                        <p style={{ margin: 0 }}>
                          <Link href={`/tools/asset-check#q-${q.id}`} style={linkStyle}>{`評価軸セルフチェックの ${q.id} で答える`}</Link>
                        </p>
                      </details>
                    </li>
                  ))}
                </ul>
              </section>
            ))}

            <h2 id="consult" className="anchor-below-header">書類がそろっていなくても、ご相談いただけます</h2>
            <p>
              {`売却の進め方のご相談を、蓄電所ネットの運営元である${siteConfig.organization.name}（EIC）が承ります。分かる範囲でお知らせいただければ、確認しながら進めます。`}
            </p>
            <p>{'ご相談・お問い合わせは無料です。ご相談によって売却の義務が生じることはありません。'}</p>
          </div>

          {/* 相談の窓口（このページの CTA は 1 つ） */}
          <div
            style={{
              margin: '8px 0 24px',
              padding: 24,
              background: '#f8fafc',
              border: '2px solid #0F2D4F',
              borderRadius: 8,
              textAlign: 'center',
            }}
          >
            <p style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, marginTop: 0, color: '#0F2D4F' }}>
              売却のご相談は EIC お問い合わせフォームから（無料）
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
          <p style={{ fontSize: 15, lineHeight: 1.8, marginBottom: 28 }}>
            {'ご相談の流れと、よくある質問は、'}
            <Link href="/start/sell" style={linkStyle}>蓄電所を売りたい・案件をお持ちの方へ</Link>
            {'にあります。'}
          </p>

          <section
            style={{
              padding: 16,
              background: 'var(--color-bg)',
              border: '1px solid var(--color-border)',
              borderRadius: 8,
              fontSize: 15,
              marginBottom: 28,
            }}
          >
            <h2 style={{ fontSize: 15, fontWeight: 700, marginTop: 0, marginBottom: 8 }}>あわせて使うもの</h2>
            <ul style={{ lineHeight: 1.9, paddingLeft: 20, margin: 0 }}>
              <li>
                <Link href="/tools/asset-check" style={linkStyle}>蓄電所 評価軸セルフチェック</Link>
                {`（同じ ${N_Q} 項目に「はい／いいえ／不明」で答えると、分野ごとの整っている割合と、未整備・不明の項目の一覧が出ます。入力は保存も送信もしません）`}
              </li>
              <li>
                <Link href="/tools/asset-ledger" style={linkStyle}>系統用蓄電所 資産台帳テンプレート（xlsx）</Link>
                {`（「${SN.checklist}」シートに、売却や借入の相談で確かめられそうな ${LEDGER_CHECKLIST_ITEMS.length} 項目の一覧があります）`}
              </li>
              <li>
                <Link href="/tools/residual-value" style={linkStyle}>蓄電所 残存価値の試算</Link>
                {'（入力した前提の割引現在価値の幅）'}
              </li>
              <li>
                <Link href="/tracker/deals" style={linkStyle}>蓄電所の売買・出資 公表事例トラッカー</Link>
              </li>
              <li>
                <Link href="/grid" style={linkStyle}>変電所 系統空き容量データベース</Link>
                {'（系統の D7・接続変電所の公表値）'}
              </li>
            </ul>
          </section>

          <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 8px' }}>このページについて</h2>
          <p style={{ fontSize: 14, lineHeight: 1.8, color: 'var(--color-muted)', marginBottom: 24 }}>
            {`項目は評価軸セルフチェックの ${N_Q} 問と同じで、公開の一次で確かめられる項目に限った例です（一部は当サイトの資産台帳テンプレートの定義によります）。` +
              '書類・記録の名前の見出しは、セルフチェックの問いを当サイトが短く言い直したものです。' +
              '買い手・貸し手・保険者が確かめる項目をすべて含むものではなく、売却の可否や価格を示すものでもありません。' +
              '各項目の根拠（法令・公的資料などの名前と該当箇所）は、評価軸セルフチェックの各問に載せています。'}
          </p>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}

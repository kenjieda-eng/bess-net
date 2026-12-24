// /faq 業界用語FAQ 一覧ページ（依頼AD Phase C）
// - microCMS の faq エンドポイントから全件取得
// - アコーディオン UI + カテゴリタブはクライアントコンポーネントで実装
// - JSON-LD FAQPage 出力（SEO リッチリザルト狙い）
// - schema 未作成時 / API エラー時は空配列で graceful fallback
import Link from 'next/link';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import CorrectionHistory from '@/components/CorrectionHistory';
import {
  getAllFaq,
  getGlossaryLiteList,
  getExplainerCountSafe,
  getGlossaryDisplayCount,
  type Faq,
} from '@/lib/microcms';
import FaqClient from './FaqClient';
// 市場のページの直しの便（2026-12-08）: 社数はビルドの時の 1 か所から（operator-count.ts）
import { OPERATOR_COUNT_OR_NULL } from '@/lib/operator-count';
import { siteConfig } from '@/lib/site-config';
import { GLOSSARY_301_SOURCE_SLUGS, canonicalGlossarySlug } from '@/lib/glossary-301';
import { linkifyTerms } from '@/lib/linkify';
import { resolveFaqExplainer, resolveFaqGlossary, type FaqRelatedLink } from '@/lib/faq-related';
import { getAllExplainerLite } from '@/lib/related-cards';
import { isLvInvestExplainer } from '@/lib/lv-invest';

// 依頼BG: HTML エスケープ (FAQ answer は plain text なので HTML 化前に必要)
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const revalidate = 600; // 10分

// 件数はハードコードせず memoize 済 getAllFaq から動的化（faq分析2026-07-08 P1。
// layout.tsx の titleTemplate `%s | 蓄電所ネット` が自動でサフィックス付与＝page 側では含めない #86/#88）
export async function generateMetadata(): Promise<Metadata> {
  let n = 0;
  try {
    n = (await getAllFaq()).length;
  } catch {
    // 縮退時は件数なし文言
  }
  const countPhrase = n > 0 ? `${n}件の Q&A` : 'Q&A';
  const countPhraseShort = n > 0 ? `よくある質問 ${n}件` : 'よくある質問';
  return {
    title: '系統用蓄電池・蓄電所事業のよくある質問（FAQ）',
    description: `系統用蓄電池・再エネ業界に関する${countPhrase}。系統用蓄電池とは？容量市場の仕組みは？事業参入手順は？補助金は？等の頻出質問を制度・技術・事業・補助金・その他の5カテゴリで体系化。`,
    alternates: { canonical: '/faq' },
    openGraph: {
      title: '系統用蓄電池・蓄電所事業のよくある質問（FAQ）',
      description: `系統用蓄電池業界の${countPhraseShort}を制度・技術・事業・補助金・その他カテゴリで整理。`,
      type: 'website',
    },
  };
}

function stripHtml(text: string): string {
  return text.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

export default async function FaqPage() {
  let items: Faq[] = [];
  try {
    items = await getAllFaq();
  } catch {
    // graceful fallback
  }

  // 依頼BG: FAQ answer に glossary 用語の auto-link を適用 (既存 W シリーズ NG_TERMS 継承)
  // server-side で linkify 済 HTML を生成して FaqClient に props 経由で渡す
  // (glossaryLite 1,516件を client bundle に同梱しないため)
  let glossaryLite: { term: string; slug: string; english?: string }[] = [];
  // 関連用語・関連解説の行き先と名前（在るページだけ。faq-related.ts が、書いてある slug を引き当てる）
  const glossaryTargets = new Map<string, FaqRelatedLink>();
  try {
    const terms = await getGlossaryLiteList();
    for (const g of terms) {
      if (!GLOSSARY_301_SOURCE_SLUGS.has(g.slug)) glossaryTargets.set(g.slug, { href: `/glossary/${g.slug}`, name: g.term });
    }
    // P4 B-3: 301元エントリの term は canonical slug へ解決して auto-link（L-EIC-022・B-1 除外の昇格）
    glossaryLite = terms.map((g) =>
      GLOSSARY_301_SOURCE_SLUGS.has(g.slug)
        ? { ...g, slug: canonicalGlossarySlug(g.slug) }
        : g
    );
  } catch {
    // graceful fallback (linkify なしで描画)
  }
  // P2: NEWバッジ（コード導出・自動失効＝L-EIC-027 思想）。サーバー側で再生成時点を基準に
  // publishedAt が窓内の項目へ isNew を付与（クライアントで日時計算しない＝hydration差分回避）。
  // 窓=30日: 指定の90日では初期50問（publishedAt=2026-05-12 一括投入）も全て対象となり
  // 検証基準「NEW=6（6/30追加分）」と両立しないため、実データに合わせて調整（要ユウ確認・1定数で変更可）
  const NEW_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
  const nowMs = Date.now();
  const explainerTargets = new Map<string, FaqRelatedLink>(
    (await getAllExplainerLite()).map((e) => [
      e.slug,
      { href: `${isLvInvestExplainer({ category: e.category ?? [] }) ? '/lv/invest' : '/explainer'}/${e.slug}`, name: e.title },
    ]),
  );
  const dead: string[] = [];
  const itemsWithLinkify = items.map(({ relatedGlossary, relatedExplainer, ...it }) => {
    // 関連用語・関連解説（人が選んだ slug）: 301 の元は宛先へ、ページの無い slug は別名へ付け替え、日本語の名前で出す。
    // 関連解説の欄が空なら、決めておいた解説を出す（faq-related.ts・2026-12-24）
    const g = resolveFaqGlossary(relatedGlossary, glossaryTargets);
    const x = resolveFaqExplainer(it.slug, relatedExplainer, explainerTargets);
    dead.push(...g.dead.map((s) => `用語 ${s}（${it.slug}）`), ...x.dead.map((s) => `解説 ${s}（${it.slug}）`));
    return {
      ...it,
      glossaryLinks: g.links,
      explainerLinks: x.links,
      // escapeHtml で安全な HTML 化 → linkifyTerms で <a> 付与
      answerHtml: glossaryLite.length > 0 ? linkifyTerms(escapeHtml(it.answer), glossaryLite) : undefined,
      isNew: !!it.publishedAt && nowMs - new Date(it.publishedAt).getTime() < NEW_WINDOW_MS,
    };
  });
  if (dead.length > 0) console.warn(`[faq] WARN 関連のリンクに出せない slug ${dead.length} 件（src/data/faq-related-aliases.ts に足す）: ${dead.join('・')}`);

  // P2: 関連コンテンツ件数の動的化（/events 4087833 と同一パターン・失敗時フォールバック）
  // Ck-1a ■2-6: 取れないときは null を返して件数を出さない（固定のフォールバック値は実数と食い違うので使わない）
  const [glossaryCount, explainerCount, operatorCount] = await Promise.all([
    getGlossaryDisplayCount(), // Ck2g §5: 用語集も一覧（/glossary）と同じ数（旧: totalCount＝一覧より多い）
    getExplainerCountSafe(), // Ck-1b ■6: 解説記事も一覧と同じ数（非表示を差し引く）
    Promise.resolve(OPERATOR_COUNT_OR_NULL), // 事業者は一覧と同じ数（除外を差し引く）。2026-12-08 からビルドの時の数
  ]);

  // JSON-LD FAQPage (SEO リッチリザルト対応)
  const faqPageJsonLd =
    items.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: items.map((it) => ({
            '@type': 'Question',
            name: it.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: stripHtml(it.answer),
            },
          })),
        }
      : null;

  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: '系統用蓄電池・蓄電所事業のよくある質問（FAQ）',
    description:
      items.length > 0
        ? `系統用蓄電池業界のよくある質問 ${items.length}件を制度・技術・事業・補助金・その他カテゴリで整理。`
        : '系統用蓄電池業界のよくある質問を制度・技術・事業・補助金・その他カテゴリで整理。',
    url: 'https://bess-net.jp/faq',
    publisher: {
      '@type': 'Organization',
      name: siteConfig.organization.name,
      url: siteConfig.organization.url,
    },
    numberOfItems: items.length,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />
      {faqPageJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqPageJsonLd) }}
        />
      )}
      <SiteHeader />
      <main className="section">
        <div className="section-inner">
          <p className="article-breadcrumb">
            <Link href="/">トップ</Link> / よくある質問（FAQ）
          </p>
          <div className="section-label">FAQ — Frequently Asked Questions</div>
          <h1 className="section-title">系統用蓄電池・蓄電所事業のよくある質問（FAQ）</h1>
          <p className="section-desc" style={{ marginBottom: 24 }}>
            系統用蓄電池・再エネ業界に関する <strong>{items.length > 0 ? `${items.length}件の` : ''}よくある質問</strong> を、制度・技術・事業・補助金・その他の
            5カテゴリで整理しています。新規参入者・既存事業者の双方に役立つエントリーポイントとして、関連用語集・関連解説へのリンクも含めています。
          </p>
          <p
            className="page-meta"
            style={{
              marginTop: 0,
              marginBottom: 32,
              paddingTop: 0,
              borderTop: 'none',
            }}
          >
            ※ 出典のある FAQ には公式情報源を明記しています（編集部の整理による回答はその旨を記載）。
            ※ より詳細な解説は{' '}
            <Link href="/explainer">解説記事</Link> / 用語集（{' '}
            <Link href="/glossary">/glossary</Link> ）も併せてご参照ください。
          </p>

          {items.length === 0 ? (
            <div
              className="empty-state"
              style={{
                background: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
                borderRadius: 8,
                padding: 24,
                textAlign: 'center',
              }}
            >
              <p style={{ margin: 0, fontSize: 15 }}>
                FAQを読み込めませんでした。時間をおいて再度お試しください。
              </p>
            </div>
          ) : (
            <FaqClient items={itemsWithLinkify} />
          )}

          {/* 内部リンク網状ハブ — FAQ から各コーナーへの導線（各 FAQ の関連用語・関連解説は、上で行き先と名前にして FaqClient に渡す）*/}
          <section
            style={{
              marginTop: 48,
              padding: 20,
              background: 'var(--color-bg)',
              border: '1px solid var(--color-border)',
              borderRadius: 8,
            }}
          >
            <h2 style={{ fontSize: 16, fontWeight: 700, marginTop: 0, marginBottom: 12 }}>
              関連コンテンツ
            </h2>
            <p style={{ fontSize: 15, color: 'var(--color-muted)', marginTop: 0, marginBottom: 12 }}>
              より深く理解するための関連リソース。各 FAQ 内の「関連用語」「関連解説」リンクも併せてご活用ください:
            </p>
            <ul style={{ fontSize: 15, lineHeight: 1.9, paddingLeft: 20, margin: 0 }}>
              <li>
                <Link href="/glossary">業界用語集{glossaryCount != null ? `（${glossaryCount.toLocaleString()}語）` : ''}</Link> — 用語の詳細定義・読み・関連語
              </li>
              <li>
                <Link href="/explainer">解説記事{explainerCount != null ? `（${explainerCount}本）` : ''}</Link> — 市場制度・参入手順・補助金の体系解説
              </li>
              <li>
                <Link href="/policy-calendar">政策・法制度カレンダー</Link> — 制度改正・パブコメの時系列
              </li>
              <li>
                <Link href="/events">業界イベント・展示会カレンダー</Link> — 学習機会の一覧
              </li>
              <li>
                <Link href="/subsidies">補助金カレンダー</Link> — 公募・採択のトラッキング
              </li>
              <li>
                <Link href="/operators">事業者ナビ{operatorCount != null ? `（${operatorCount}社）` : ''}</Link> — 業界プレイヤー検索
              </li>
              <li>
                <Link href="/grid/chubu/map">中部地方 変電所マップ</Link> — 当サイト独自の地図ベース系統情報DB
              </li>
            </ul>
          </section>

          {/* 訂正履歴便（2026-10-16）: 記事末の「訂正履歴」。記録が無いときは何も出さない */}
          <CorrectionHistory path="/faq" />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

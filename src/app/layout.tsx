import type { Metadata, Viewport } from 'next';
import { siteConfig } from '@/lib/site-config';
import { AnnouncementBanner } from '@/components/AnnouncementBanner';
import ContactClickTracker from '@/components/ContactClickTracker';
import GaPageView from '@/components/GaPageView';
import { toJstDate } from '@/lib/announcement-schedule';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0F2D4F',
};

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} | 系統用蓄電池・低圧リソース事業の情報ポータル`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [
    '蓄電所', '系統用蓄電池', 'BESS', '蓄電池', 'JEPX',
    '容量市場', '需給調整市場', 'FIP', 'VPP', 'DR',
    '低圧リソース', '補助金', '系統連系', 'O&M', 'EPC',
  ],
  authors: [{ name: siteConfig.name }],
  creator: siteConfig.name,
  publisher: siteConfig.name,
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large' },
  },
  openGraph: {
    type: 'website',
    locale: siteConfig.locale,
    url: siteConfig.url,
    siteName: siteConfig.name,
    title: `${siteConfig.name} | 系統用蓄電池・低圧リソース事業の情報ポータル`,
    description: siteConfig.description,
    images: [{ url: siteConfig.ogImage, width: 1200, height: 630, alt: siteConfig.name }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${siteConfig.name} | 系統用蓄電池・低圧リソース事業の情報ポータル`,
    description: siteConfig.description,
    images: [siteConfig.ogImage],
  },
  icons: {
    icon: '/favicon.svg',
    apple: '/favicon.svg',
  },
  alternates: {
    canonical: siteConfig.url,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // 構造化データ：Website + Organization + SearchAction
  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteConfig.name,
    alternateName: siteConfig.nameEn,
    url: siteConfig.url,
    description: siteConfig.description,
    inLanguage: 'ja-JP',
    publisher: {
      '@type': 'Organization',
      name: siteConfig.organization.name,
      url: siteConfig.organization.url,
    },
  };

  const organizationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: siteConfig.organization.name,
    alternateName: siteConfig.organization.nameShort,
    url: siteConfig.organization.url,
    address: {
      '@type': 'PostalAddress',
      streetAddress: '新宿2丁目9-22 多摩川新宿ビル3F',
      addressLocality: '新宿区',
      addressRegion: '東京都',
      postalCode: '160-0022',
      addressCountry: 'JP',
    },
  };

  // Google Analytics 4 ID（Vercel環境変数 NEXT_PUBLIC_GA_MEASUREMENT_ID で設定）
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

  return (
    <html lang="ja">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        {gaId && (
          <>
            <script
              async
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
            />
            <script
              dangerouslySetInnerHTML={{
                __html: `
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  gtag('js', new Date());
                  gtag('config', '${gaId}', { anonymize_ip: true });
                `,
              }}
            />
          </>
        )}
      </head>
      <body>
        {/* 描画日を渡す: 静的ページの HTML と初回のクライアント描画を一致させる（AnnouncementBanner 冒頭参照） */}
        <AnnouncementBanner renderedJstDate={toJstDate(new Date())} />
        {children}
        {/* 相談のリンク（eic-jp.org/contact）のクリックを GA4 の contact_click で数える（入口の掃除と計測便・2026-10-17） */}
        <ContactClickTracker />
        {/* サイトの中でパスが変わったときだけ page_view を送る（「?」から後ろだけの変化は数えない。計測の数え方 B・2026-12-13） */}
        {gaId && <GaPageView />}
      </body>
    </html>
  );
}

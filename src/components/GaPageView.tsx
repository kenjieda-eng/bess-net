'use client';

/**
 * src/components/GaPageView.tsx — サイトの中でページ（パス）が変わったときだけ、GA4 に page_view を 1 回送る（全ページ共通・root layout に 1 つ）
 *
 * 計測の数え方 B（2026-12-13）:
 *   - 絞り込み・並べ替え・タブなどで URL の「?」や「#」から後ろだけが変わったときは送らない（表示 1 回と数えない）。
 *     サイトに URL を書き換える部品が 18 ある（history.replaceState。どれもパスは変えない）。
 *   - 最初の表示は layout の gtag('config') が送る。ここでは送らない（二重に数えない）。
 *   - 戻る・進むでパスが変わったときも送る（usePathname が変わる）。
 *   - page_location は移った後の URL（「?」から後ろも含む）。page_referrer は前にパスが変わったとき（または最初の表示）の URL。
 *     page_title は、移った後の題名が入ってから読む（setTimeout 0）。
 *   - GA4 の「測定機能の強化」の「閲覧履歴イベントに基づくページの変更」は切る（GA4 の管理画面で。切るまでは、パスが変わったときに 2 回数える）。
 *     gtag('config') の send_page_view では、この履歴による page_view は止まらない（Google のページビューの説明）。
 *   - gtag が無いとき（GA の ID が未設定）は何もしない。何も描画しない。
 */

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

type Gtag = (...args: unknown[]) => void;

export default function GaPageView() {
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);
  const lastHref = useRef<string>('');

  useEffect(() => {
    if (lastPath.current === null) {
      // 最初の表示（config が送る）
      lastPath.current = pathname;
      lastHref.current = window.location.href;
      return;
    }
    if (pathname === lastPath.current) return;
    lastPath.current = pathname;
    const href = window.location.href;
    const referrer = lastHref.current;
    lastHref.current = href;
    window.setTimeout(() => {
      const w = window as { gtag?: Gtag };
      if (w.gtag) w.gtag('event', 'page_view', { page_location: href, page_referrer: referrer, page_title: document.title });
    }, 0);
  }, [pathname]);

  return null;
}

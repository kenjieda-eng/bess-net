/**
 * src/components/CiteThisPage.tsx — 「引用の書き方」の 1 行と、コピーのボタン（データと計算方法の便・2026-12-08）
 *
 * 置く所: JEPX 週次マーケットメモの号・蓄電所マーケット月報の号・JEPX スポット価格ハブ。
 * 1 行の形は src/lib/methodology.ts の citationLine（「データと計算方法」のページの例と同じ 1 か所・#119）。
 * - 題名・URL・集計日はページ（サーバ）から受ける。閲覧日は、ブラウザで開いた日（日本時間）を入れる。
 *   初めの HTML（サーバ）では「閲覧日 開いた日」と出し、ブラウザで日付に差し替える（サーバとブラウザで最初の文字を同じにする）。
 * - クリップボードが使えないときは textarea 経由。それもだめなら、文字を選んでコピーするよう出す。
 */
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { citationLine } from '@/lib/methodology';

/** 日本時間の今日（YYYY-MM-DD） */
function jstToday(): string {
  return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function fallbackCopy(text: string): boolean {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export default function CiteThisPage({
  siteName,
  title,
  orgName,
  url,
  runDate,
}: {
  siteName: string;
  title: string;
  orgName: string;
  url: string;
  runDate?: string | null;
}) {
  const [accessDate, setAccessDate] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    setAccessDate(jstToday());
  }, []);
  const line = citationLine({ siteName, title, orgName, url, runDate, accessDate });

  const copy = async () => {
    let ok = false;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(line);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) ok = fallbackCopy(line);
    setMsg(ok ? 'コピーしました' : 'コピーできませんでした。上の文字を選んでコピーしてください');
    setTimeout(() => setMsg(''), 3000);
  };

  return (
    <section className="cite-box" aria-label="このページの引用の書き方">
      <h2 className="cite-h">引用の書き方</h2>
      <p className="cite-line">{line}</p>
      <div className="cite-actions">
        <button type="button" className="cite-btn" onClick={copy}>
          この 1 行をコピー
        </button>
        <span className="cite-msg" aria-live="polite">
          {msg}
        </span>
      </div>
      <p className="cite-note">
        閲覧日は、このページを開いた日（日本時間）です。数字の出どころ・計算の式・後から変わることがあるかは、<Link href="/methodology">データと計算方法</Link>にまとめています。グラフや表に数字を使うときは、元の提供元（JEPX など）の出典も書いてください。
      </p>
    </section>
  );
}

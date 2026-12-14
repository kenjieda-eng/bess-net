/**
 * src/components/ConsultDemandNote.tsx — 「売り・買いのご相談が多く寄せられています」の 1 行（問い合わせを増やす便その1・2026-12-14）
 *
 * - EDAさん 12/14 14:40「売り買い案件の相談が多数来ていることはしっかりとつたえていきたい　あくまでもゴールは、問い合わせを増やすこと」。
 * - 文は CONSULT_DEMAND_TEXT の 1 か所だけ（言い換えない・足さない）。件数は書かない（公表できる数を数えていないため）。
 * - 置く所: 「運営元からのご案内」（NextStepBox の中）・トップの「あなたに合った入口へ」・/start/buy・/start/sell・/anken・
 *   /info/operating-bess-introduction。
 * - server component（state なし）。リンクは持たない（相談の入口は、置いたページの既存のリンク・ボタンのまま）。
 */
import type { CSSProperties } from 'react';

export const CONSULT_DEMAND_TEXT = '蓄電所ネットには、蓄電所の売り・買いのご相談が多く寄せられています。';

export default function ConsultDemandNote({ style }: { style?: CSSProperties }) {
  return (
    <p
      data-consult-demand=""
      style={{
        fontSize: 15,
        fontWeight: 700,
        lineHeight: 1.7,
        margin: '0 0 12px',
        padding: '8px 12px',
        borderLeft: '4px solid var(--color-accent, #0066cc)',
        background: '#eff6ff',
        color: '#1e3a8a',
        maxWidth: '100%',
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {CONSULT_DEMAND_TEXT}
    </p>
  );
}

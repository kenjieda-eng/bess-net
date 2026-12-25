/**
 * src/lib/match-boundary.ts — 文字の並びが「別の語の一部」に当たっていないかを見る（ニュースのページの直し便・2026-12-25）
 *
 * なぜ: 本文の「ハニカム11合同会社」に、別の会社「ハニカム1合同会社」の短い名前「ハニカム1」が当たり、
 * 「ハニカム1」だけがリンクになって後ろに「1合同会社」が残っていた（/news/hexa-bibai-kumamoto-pf-aurora-2026-12・2026-12-25 に本番で確認）。
 * 同じ記事の「本文で言及された事業者」と JSON-LD の mentions にも、本文に出てこない「ハニカム1合同会社」が出ていた。
 *
 * 決まり:
 *  - 'digit'（自動リンク・関連事業者の照合に使う。前からの動きをなるべく変えない）:
 *      語が数字で終わるとき、すぐ後ろが数字なら当てない。語が数字で始まるとき、すぐ前が数字なら当てない。
 *  - 'alnum'（関連解説の用語の照合に使う）:
 *      語が英数字で終わる（始まる）とき、すぐ後ろ（前）が英数字なら当てない（「EMS」を「BEMS」に、「Mega」を「Megapack」に当てない）。
 * 数字・英字は半角と全角の両方を見る。
 */
const DIGIT = /[0-9０-９]/;
const ALNUM = /[0-9０-９A-Za-zＡ-Ｚａ-ｚ]/;

export type BoundaryMode = 'digit' | 'alnum';

/** text の idx の位置にある needle が、別の語の一部でないか */
export function isBoundaryMatchAt(text: string, idx: number, needle: string, mode: BoundaryMode = 'digit'): boolean {
  if (!needle) return false;
  const cls = mode === 'alnum' ? ALNUM : DIGIT;
  const first = needle[0];
  const last = needle[needle.length - 1];
  if (cls.test(last)) {
    const next = text[idx + needle.length];
    if (next !== undefined && cls.test(next)) return false;
  }
  if (cls.test(first)) {
    const prev = idx > 0 ? text[idx - 1] : undefined;
    if (prev !== undefined && cls.test(prev)) return false;
  }
  return true;
}

/** from 以降で、別の語の一部でない最初の位置（無ければ -1） */
export function indexOfBounded(text: string, needle: string, from = 0, mode: BoundaryMode = 'digit'): number {
  if (!text || !needle) return -1;
  let at = from;
  while (true) {
    const idx = text.indexOf(needle, at);
    if (idx < 0) return -1;
    if (isBoundaryMatchAt(text, idx, needle, mode)) return idx;
    at = idx + 1;
  }
}

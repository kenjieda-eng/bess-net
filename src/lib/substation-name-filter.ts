/**
 * src/lib/substation-name-filter.ts — 県のページの「変電所名で探す」の当て方（2026-12 アクセス議論 §11 案 A）
 *
 * NFKC・小文字・空白を除き、「変電所」の語も除いてから部分一致する。
 *   - 「黒瀬」でも「黒瀬変電所」でも、データの「黒瀬変電所」に当たる（中国エリアは名前に「変電所」が付く）
 *   - 「仙台変電所」でも、データの「仙台」に当たる（東北エリアは名前に「変電所」が付かない）
 *   - 全角の英数字・空白も当たる（NFKC）
 * 検索語が空（または「変電所」だけ）のときは、全部に当たる。読み（かな）では当てない（データに読みが無い）。
 */
export function normalizeSubstationQuery(v: string): string {
  return v.normalize('NFKC').toLowerCase().replace(/\s+/g, '').replace(/変電所/g, '');
}

export function substationNameMatches(name: string, query: string): boolean {
  const key = normalizeSubstationQuery(query);
  if (!key) return true;
  return normalizeSubstationQuery(name).includes(key);
}

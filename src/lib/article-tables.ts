/**
 * src/lib/article-tables.ts — 記事の本文（microCMS のリッチエディタの HTML）の表を、見た目の決まりのある箱で包む（2026-12-24）
 *
 * それまで本文の表には CSS の決まりが無く、罫線も余白も無かった（スマートフォンでは列どうしの文字がくっつき、1 列目が 4 文字ほどの幅になっていた）。
 * 罫線・余白・見出しの色は globals.css の .article-table。ここでは <table> を箱で包み、列の数（data-cols）を付けるだけ。
 * 4 列以上の表は、せまい画面では横に動かして読む（キーボードでも動かせるように tabindex を付ける）。
 * 使う所: 解説・低圧投資ガイド・ニュース・お知らせ・案件・補助金・用語集の本文。
 */
export function wrapArticleTables(html: string): string {
  if (!html || !/<table\b/i.test(html)) return html;
  return html.replace(/<table\b[\s\S]*?<\/table>/gi, (table) => {
    const firstRow = /<tr\b[\s\S]*?<\/tr>/i.exec(table)?.[0] ?? '';
    const cols = (firstRow.match(/<t[hd]\b/gi) ?? []).length;
    const scroll = cols >= 4 ? ' tabindex="0" role="region" aria-label="表（横に動かせます）"' : '';
    return `<div class="article-table" data-cols="${Math.min(cols, 6)}"${scroll}>${table}</div>`;
  });
}

/**
 * src/lib/methodology.ts — 「データと計算方法」（/methodology）の版の記録と、引用の書き方の 1 か所（データと計算方法の便・2026-12-08）
 *
 * - 版の記録はページの末尾に出す。ページの中身（決まり・式・出典）を変えたら、新しい行を先頭に足す（消さない）。
 * - 引用の 1 行（citationLine）は、ページの「引用の書き方」の例と、各ページのコピーのボタン（CiteThisPage）の両方が使う（#119）。
 * ★データを import しない（ブラウザの部品からも読むため）。
 */

export type MethodologyRevision = {
  /** 「第 1 版」など */
  version: string;
  /** 公開した日（JST・YYYY-MM-DD） */
  date: string;
  /** 何を変えたか（1〜2 文） */
  change: string;
};

/** 変更の履歴（新しい順） */
export const METHODOLOGY_HISTORY: readonly MethodologyRevision[] = [
  {
    version: '第 2 版',
    date: '2026-12-09',
    change: '全国の蓄電所一覧の「状態」に、状態の欄が空のものを一覧では「その他」にまとめていることを書き足しました。',
  },
  {
    version: '第 1 版',
    date: '2026-12-09',
    change:
      '初版。共通の決まり・JEPX スポット価格・気温と日照時間・全国の蓄電所一覧・補助金カレンダー・試算のツール・引用の書き方を載せました。',
  },
];

/** 'YYYY-MM-DD' → 'YYYY年M月D日'（読めなければそのまま） */
export function jaDate(day: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  return m ? `${Number(m[1])}年${Number(m[2])}月${Number(m[3])}日` : day;
}

/**
 * 引用の 1 行。
 *   蓄電所ネット「題名」（一般社団法人エネルギー情報センター、集計日 2026年12月8日）https://bess-net.jp/...（閲覧日 2026年12月9日）
 * - 集計日（runDate）が無いページは、集計日を書かない。
 * - 閲覧日（accessDate）が分からないとき（ブラウザで開く前の HTML）は「閲覧日 開いた日」。
 */
export function citationLine(p: {
  siteName: string;
  title: string;
  orgName: string;
  url: string;
  runDate?: string | null;
  accessDate?: string | null;
}): string {
  const run = p.runDate ? `、集計日 ${jaDate(p.runDate)}` : '';
  const access = p.accessDate ? jaDate(p.accessDate) : '開いた日';
  return `${p.siteName}「${p.title}」（${p.orgName}${run}）${p.url}（閲覧日 ${access}）`;
}

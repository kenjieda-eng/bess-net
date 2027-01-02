/**
 * src/lib/projects-pref.ts — 都道府県別の蓄電所一覧（/projects/prefecture・/projects/prefecture/<県>）の集計・題名・説明
 * （県別の蓄電所一覧便・2027-01）
 *
 * React も microcms.ts も import しない（scripts/verify-projects-pref.ts が合成の値で試験する）。
 * 県の決め方（prefOf）・状態の並び（groupByStatus）・調査中・合計は src/lib/projects-list.ts の関数をそのまま使う（#119）。
 * ＝ /projects の絞り込み・/grid の「この県の蓄電所案件 N件」・このページの件数が同じ決め方になる。
 * 件数・合計・市町村は、渡された一覧から毎回数える（文に焼き込まない）。
 */
import { PREFECTURES, REGIONS, fmtTotal, groupByStatus, isInvestigating, prefOf, reliableCount, sumReliable } from './projects-list';

/** このファイルが読む 1 件の形（microcms.ts の Project の一部。型も import しない） */
export type PrefProjectLike = {
  slug: string;
  name: string;
  status?: string[] | null;
  prefecture?: string | null;
  city?: string | null;
  outputMw?: number | null;
  capacityMwh?: number | null;
  revisedAt?: string | null;
  updatedAt?: string | null;
};

/** その県の蓄電所（県の欄が 47 都道府県の名前とぴったり同じものだけ） */
export function projectsOfPref<T extends { prefecture?: string | null }>(items: T[], pref: string): T[] {
  return items.filter((p) => prefOf(p.prefecture) === pref);
}

/** 47 都道府県ごとの件数（0 件の県も入る）と、県が 1 つに決まらない件数 */
export function prefCounts(items: Array<{ prefecture?: string | null }>): { counts: Record<string, number>; unplaced: number } {
  const counts: Record<string, number> = {};
  for (const p of PREFECTURES) counts[p] = 0;
  let unplaced = 0;
  for (const it of items) {
    const pref = prefOf(it.prefecture);
    if (pref) counts[pref] += 1;
    else unplaced += 1;
  }
  return { counts, unplaced };
}

/** 地方ごとの県と件数（一般の 8 地方区分・県は projects-list.ts の REGIONS の並び） */
export function regionRows(counts: Record<string, number>): Array<{ key: string; label: string; prefs: Array<{ pref: string; count: number }> }> {
  return REGIONS.map((r) => ({ key: r.key, label: r.label, prefs: r.prefs.map((pref) => ({ pref, count: counts[pref] ?? 0 })) }));
}

/** 同じ地方で蓄電所のある、ほかの県 */
export function sameRegionPrefs(pref: string, counts: Record<string, number>): Array<{ pref: string; count: number }> {
  const region = REGIONS.find((r) => r.prefs.includes(pref));
  if (!region) return [];
  return region.prefs.filter((p) => p !== pref && (counts[p] ?? 0) > 0).map((p) => ({ pref: p, count: counts[p] }));
}

export type PrefFacts = {
  count: number;
  /** 状態ごとの件数（表の並び） */
  statuses: Array<{ status: string; count: number }>;
  /** 合計（0 と空は数えない）と、数えた件数 */
  totalMw: number;
  mwCount: number;
  totalMwh: number;
  mwhCount: number;
  /** 調査中（出力が 0 か容量が 0） */
  investigating: number;
  /** 市町村ごとの件数（件数の多い順・同数は名前順。市町村の欄が空のものは入らない） */
  cities: Array<{ city: string; count: number }>;
  /** いちばん新しい revisedAt（無ければ空） */
  latestRevised: string;
};

/** 1 つの県の一覧から、ページの要約・題名・説明に使う事実を数える */
export function prefFacts(items: PrefProjectLike[]): PrefFacts {
  const cityCount = new Map<string, number>();
  for (const p of items) {
    const c = (p.city ?? '').trim();
    if (c) cityCount.set(c, (cityCount.get(c) ?? 0) + 1);
  }
  const cities = Array.from(cityCount, ([city, count]) => ({ city, count })).sort(
    (a, b) => b.count - a.count || a.city.localeCompare(b.city, 'ja')
  );
  return {
    count: items.length,
    statuses: groupByStatus(items).map((g) => ({ status: g.status, count: g.items.length })),
    totalMw: sumReliable(items.map((i) => i.outputMw)),
    mwCount: reliableCount(items.map((i) => i.outputMw)),
    totalMwh: sumReliable(items.map((i) => i.capacityMwh)),
    mwhCount: reliableCount(items.map((i) => i.capacityMwh)),
    investigating: items.filter((i) => isInvestigating(i.outputMw, i.capacityMwh)).length,
    cities,
    latestRevised: items.reduce((m, i) => (i.revisedAt && i.revisedAt > m ? i.revisedAt : m), ''),
  };
}

/** 「稼働中3件・建設中5件」の形（状態の並びのまま） */
export function statusLine(f: PrefFacts): string {
  return f.statuses.map((s) => `${s.status}${s.count}件`).join('・');
}

/** 「朝来市 2件・姫路市 1件」の形（上から max 件。残りがあれば「ほか」）。ページの要約に使う */
export function cityLine(f: PrefFacts, max: number): string {
  if (f.cities.length === 0) return '';
  const head = f.cities.slice(0, max).map((c) => `${c.city} ${c.count}件`).join('・');
  return f.cities.length > max ? `${head}ほか` : head;
}

/** 「朝来市・姫路市」の形（上から max 件。残りがあれば「など」）。description に使う（件数は付けない） */
export function cityNames(f: PrefFacts, max: number): string {
  if (f.cities.length === 0) return '';
  const head = f.cities.slice(0, max).map((c) => c.city).join('・');
  return f.cities.length > max ? `${head}など` : head;
}

/** 題名（サイト名は layout.tsx の titleTemplate が付ける） */
export function buildProjectsPrefTitle(pref: string, f: PrefFacts): string {
  return `${pref}の蓄電所一覧（系統用蓄電池 ${f.count}件）`;
}

/** description（件数・状態・市町村は一覧から数えた値） */
export function buildProjectsPrefDescription(pref: string, f: PrefFacts): string {
  const parts = [`${pref}の蓄電所（系統用蓄電池）${f.count}件の一覧。`];
  const st = statusLine(f);
  if (st) parts.push(`${st}。`);
  const city = cityNames(f, 3);
  if (city) parts.push(`所在地は${city}。`);
  if (f.mwCount > 0) parts.push(`出力の合計は${fmtTotal(f.totalMw)}MW（${f.mwCount}件分）。`);
  parts.push('出力・容量・事業者・運転開始の時期を、公表された情報をもとに掲載しています。');
  return parts.join('');
}

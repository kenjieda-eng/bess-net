/**
 * 解説の監修（監修の便・2026-12-20）。
 *
 * EDAさんの決め（2026-12-20）: 毎週の便に「監修シート」（1 本 1 枚: 題名・最初の 2 文・主な数字と出典・変えた点）を付け、
 * 目を通していただいた週の記事すべてに「監修: 江田健二」を付ける。
 * お名前を出すのは実際に確認した記事だけ: src/data/explainer-supervision.json の items に無い記事には出さない。
 */
import data from '@/data/explainer-supervision.json';
import { siteConfig } from '@/lib/site-config';

export type Supervisor = { name: string; roles: string[]; books: string; profilePath: string };
export type SupervisionItem = { slug: string; checkedOn: string; sheet?: string };

const raw = data as { supervisor: Supervisor; items: SupervisionItem[] };

export const SUPERVISOR: Supervisor = raw.supervisor;
export const SUPERVISION_ITEMS: SupervisionItem[] = raw.items;

const BY_SLUG = new Map(SUPERVISION_ITEMS.map((i) => [i.slug, i]));

/** その解説を監修者が確認していれば、確認日（YYYY-MM-DD）。確認していなければ null。 */
export function supervisionOf(slug: string): SupervisionItem | null {
  return BY_SLUG.get(slug) ?? null;
}

/** 「2027年1月8日」の形。 */
export function jaDate(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  return `${y}年${m}月${d}日`;
}

/** JSON-LD（WebPage の reviewedBy）に入れる監修者。 */
export function supervisorJsonLd() {
  return {
    '@type': 'Person',
    name: SUPERVISOR.name,
    jobTitle: SUPERVISOR.roles.join('／'),
    url: `${siteConfig.url}${SUPERVISOR.profilePath}`,
  };
}

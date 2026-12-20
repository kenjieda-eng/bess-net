/**
 * 解説（/explainer/[slug]）の画面と検索に出す更新日（更新日の便・2026-12-20）。
 *
 * 2026-12-19 に category の欄だけを PATCH した 46 本は、本文を変えていないのに microCMS の revisedAt・updatedAt が
 * 12/19 になった。その 46 本だけ、書き換えの前の日付を出す（src/data/explainer-category-only-revisions.json）。
 *
 * 効く条件: microCMS の値が、カテゴリを書き換えたときの値（cmsRevisedAt・cmsUpdatedAt）と同じであること。
 * 本文を直すと microCMS の日時が新しくなるので、その記事では自動で効かなくなる（本当の更新日が出る）。
 * Google は、大きな変更が無いのに日付を新しくしないよう案内している（Search Central ブログ 2019-03）。
 */
import data from '@/data/explainer-category-only-revisions.json';

export type CategoryOnlyRevision = {
  slug: string;
  cmsRevisedAt: string;
  cmsUpdatedAt: string;
  showRevisedAt: string;
  showUpdatedAt: string;
};

export const CATEGORY_ONLY_REVISIONS: CategoryOnlyRevision[] = (data as { items: CategoryOnlyRevision[] }).items;

const BY_SLUG = new Map(CATEGORY_ONLY_REVISIONS.map((r) => [r.slug, r]));

/** 画面の「更新日」と JSON-LD の dateModified に使う revisedAt。 */
export function explainerShownRevisedAt(slug: string, revisedAt: string | null | undefined): string | null | undefined {
  const r = BY_SLUG.get(slug);
  return r && revisedAt === r.cmsRevisedAt ? r.showRevisedAt : revisedAt;
}

/** sitemap の lastmod に使う updatedAt。 */
export function explainerShownUpdatedAt(slug: string, updatedAt: string | null | undefined): string | null | undefined {
  const r = BY_SLUG.get(slug);
  return r && updatedAt === r.cmsUpdatedAt ? r.showUpdatedAt : updatedAt;
}

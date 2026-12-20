/**
 * 解説の「監修」の 1 行（監修の便・2026-12-20）。題名の下、日付の行の次に出す。
 * 監修者が確認した記事（src/data/explainer-supervision.json の items）にだけ出る。それ以外は何も出さない。
 */
import Link from 'next/link';
import { SUPERVISOR, jaDate, supervisionOf } from '@/lib/explainer-supervision';

export default function ExplainerSupervision({ slug }: { slug: string }) {
  const s = supervisionOf(slug);
  if (!s) return null;
  return (
    <p className="page-supervision" style={{ fontSize: 13, color: 'var(--color-muted)', margin: '-6px 0 12px', lineHeight: 1.7 }}>
      {'監修: '}
      <Link href={SUPERVISOR.profilePath}>{SUPERVISOR.name}</Link>
      {`（${SUPERVISOR.roles.join('／')}）・${jaDate(s.checkedOn)} 確認`}
    </p>
  );
}

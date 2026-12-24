/**
 * src/lib/faq-related.ts — /faq の「関連用語」「関連解説」を、行き先と名前の組にする（2026-12-24）
 *
 * 以前は、microCMS に書いてある slug をそのままリンクと文字に使っていた（英字の slug が出る・ページの無い slug は 404）。
 * いまは、用語集と解説の一覧に在るものだけを、日本語の名前で出す。
 * 「関連解説」の欄が空の FAQ には、FAQ_DEFAULT_EXPLAINERS の解説を出す。
 * 順番: 書いてある slug（用語は 301 の宛先に直してから）→ 一覧に無ければ別名（src/data/faq-related-aliases.ts）→ それも無ければ出さずに dead に入れる。
 * 同じ行き先は先勝ちで 1 つ。一覧が取れなかったときは、何も出さない（dead も空＝警告しない）。
 */
import { FAQ_DEFAULT_EXPLAINERS, FAQ_EXPLAINER_ALIASES, FAQ_GLOSSARY_ALIASES } from '@/data/faq-related-aliases';
import { isExcludedExplainer } from '@/lib/explainer-excluded';
import { canonicalGlossarySlug } from '@/lib/glossary-301';

export type FaqRelatedLink = { href: string; name: string };
export type FaqRelated = { links: FaqRelatedLink[]; dead: string[] };
type Targets = ReadonlyMap<string, FaqRelatedLink>;

const slugLines = (text: string | undefined): string[] =>
  (text ?? '')
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

function resolve(text: string | undefined, targets: Targets, aliases: Readonly<Record<string, readonly string[]>>, canonical: (s: string) => string): FaqRelated {
  const links: FaqRelatedLink[] = [];
  const dead: string[] = [];
  if (targets.size === 0) return { links, dead };
  const seen = new Set<string>();
  for (const written of slugLines(text)) {
    const own = targets.get(canonical(written));
    const found = own ? [own] : (Object.hasOwn(aliases, written) ? aliases[written] : []).map((s) => targets.get(canonical(s))).filter((t): t is FaqRelatedLink => !!t);
    if (found.length === 0) dead.push(written);
    for (const t of found) {
      if (seen.has(t.href)) continue;
      seen.add(t.href);
      links.push(t);
    }
  }
  return { links, dead };
}

export const resolveFaqGlossary = (text: string | undefined, targets: Targets): FaqRelated =>
  resolve(text, targets, FAQ_GLOSSARY_ALIASES, canonicalGlossarySlug);

/** 欄が空なら FAQ_DEFAULT_EXPLAINERS。非表示の解説（src/lib/explainer-excluded.ts）は、出さないと決めたものなので dead に数えない */
export function resolveFaqExplainer(faqSlug: string, text: string | undefined, targets: Targets): FaqRelated {
  const own = slugLines(text).length > 0 || !Object.hasOwn(FAQ_DEFAULT_EXPLAINERS, faqSlug);
  const r = resolve(own ? text : FAQ_DEFAULT_EXPLAINERS[faqSlug].join('\n'), targets, FAQ_EXPLAINER_ALIASES, (s) => s);
  return { links: r.links, dead: r.dead.filter((s) => !isExcludedExplainer(s)) };
}

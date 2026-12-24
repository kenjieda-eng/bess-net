/**
 * scripts/lib/explainer-content-tools.ts — 解説（microCMS explainer）を週の便で書く道具の中身（道具の便・2026-12-20）
 *
 * 使うのは 2 本: scripts/post-explainer-json.ts（新しい記事の POST）・scripts/patch-explainer-content.ts（直しの PATCH）。
 * 通信（fetch）と待ち（sleep）は差し替えられる。scripts/test-explainer-content-tools.ts が microCMS の真似で流れを試す。
 *
 * 本文の比べ方（#122）: microCMS のリッチエディタは保存のときに形を変える
 *   （見出しの id を振り直す・rel="noopener" を "noopener noreferrer" にする・表を <tbody>／colspan／セルの <p> に直す・& を &amp; にする）。
 *   そこで「文（タグと空白を除く）・リンクの行き先・見出しの並び・表の数・箇条の数」で比べる。
 *   タグの書き方の違いは無視し、リンクを足しただけ・見出しの段を変えただけの直しは「違う」と分かる。
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { explainerShownRevisedAt } from '../../src/lib/explainer-display-dates';
import { CATEGORY_GROUP_MAP } from '../../src/lib/explainer-utils';
import { LV_INVEST_CATEGORY } from '../../src/lib/lv-invest';

export const FIELDS = ['title', 'lead', 'body', 'sources', 'relatedTerms'] as const;
export type Field = (typeof FIELDS)[number];
export type Fields = Partial<Record<Field, string>>;
export type PostDraft = { slug: string; title: string; category: string[]; lead: string; body: string; sources: string; relatedTerms: string };
export type PatchDraft = Fields & { slug: string; baseRevisedAt: string; tier?: string; _note?: string; category?: unknown };

export type Io = {
  fetchImpl: typeof fetch;
  sleep: (ms: number) => Promise<void>;
  log: (s: string) => void;
  err: (s: string) => void;
};
export const realIo = (): Io => ({
  fetchImpl: (...a) => fetch(...a),
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
  log: (s) => console.log(s),
  err: (s) => console.error(s),
});
export type Cms = { base: string; apiKey: string; apply: boolean; explain?: boolean };

// ---- 比べ方 ----
export function decodeEntities(s: string): string {
  return s
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, '&');
}
/** タグと空白を除いた文（全角半角はそろえる） */
export const flat = (s: string) => decodeEntities(s.replace(/<[^>]+>/g, '')).normalize('NFKC').replace(/\s+/g, '');
const safeDecodeUri = (u: string) => {
  try {
    return decodeURI(u);
  } catch {
    return u;
  }
};
/** 本文の「中身」の印。microCMS の保存のときの整形では変わらず、文・リンク・見出し・表・箇条の違いでは変わる */
export function bodySig(html: string): string {
  const hrefs = [...html.matchAll(/<a\s[^>]*href\s*=\s*"([^"]*)"/gi)].map((m) => safeDecodeUri(decodeEntities(m[1])).trim());
  const heads = [...html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => `h${m[1]}:${flat(m[2])}`);
  const tables = (html.match(/<table\b/gi) ?? []).length;
  const items = (html.match(/<li\b/gi) ?? []).length;
  return JSON.stringify({ t: flat(html), hrefs, heads, tables, items });
}
/** 文字の欄（題名・導入・出典・関連用語）: 改行コードと行末の空白だけそろえる */
export const plainText = (s: string | undefined) =>
  (s ?? '').replace(/\r\n?/g, '\n').split('\n').map((l) => l.trimEnd()).join('\n').trim();
export const sameField = (k: Field, a: string | undefined, b: string | undefined) =>
  k === 'body' ? bodySig(a ?? '') === bodySig(b ?? '') : plainText(a) === plainText(b);

const clip = (s: string, n = 24) => ([...s].length > n ? `${[...s].slice(0, n).join('')}…` : s);
/** 何が違うか（--explain）。いま（cur）と目標（want）を、比べ方の部品ごとに短く出す */
export function explainDiff(k: Field, cur: string | undefined, want: string | undefined): string[] {
  if (k !== 'body') {
    const a = plainText(cur);
    const b = plainText(want);
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    return [`${k}: ${i + 1} 字目から違う（前「${a.slice(Math.max(0, i - 8), i)}」・いま「${clip(a.slice(i))}」・目標「${clip(b.slice(i))}」）`];
  }
  const A = JSON.parse(bodySig(cur ?? '')) as { t: string; hrefs: string[]; heads: string[]; tables: number; items: number };
  const B = JSON.parse(bodySig(want ?? '')) as typeof A;
  const out: string[] = [];
  if (A.t !== B.t) {
    let i = 0;
    while (i < A.t.length && i < B.t.length && A.t[i] === B.t[i]) i++;
    out.push(`body の文: ${i + 1} 字目から違う（前「${A.t.slice(Math.max(0, i - 8), i)}」・いま「${clip(A.t.slice(i))}」・目標「${clip(B.t.slice(i))}」）`);
  }
  if (JSON.stringify(A.hrefs) !== JSON.stringify(B.hrefs)) {
    const add = B.hrefs.filter((h) => !A.hrefs.includes(h));
    const del = A.hrefs.filter((h) => !B.hrefs.includes(h));
    out.push(`body のリンク: いま ${A.hrefs.length} 本・目標 ${B.hrefs.length} 本（増える: ${add.slice(0, 5).join(' ') || 'なし'}／減る: ${del.slice(0, 5).join(' ') || 'なし'}${add.length + del.length === 0 ? '／並びだけ違う' : ''}）`);
  }
  if (JSON.stringify(A.heads) !== JSON.stringify(B.heads)) {
    const i = A.heads.findIndex((h, j) => h !== B.heads[j]);
    const at = i >= 0 ? i : A.heads.length;
    out.push(`body の見出し: いま ${A.heads.length}・目標 ${B.heads.length}（${at + 1} つ目から違う: いま「${clip(A.heads[at] ?? 'なし')}」・目標「${clip(B.heads[at] ?? 'なし')}」）`);
  }
  if (A.tables !== B.tables) out.push(`body の表: いま ${A.tables}・目標 ${B.tables}`);
  if (A.items !== B.items) out.push(`body の箇条の数: いま ${A.items}・目標 ${B.items}`);
  return out;
}

// ---- 形の検査 ----
/** 本文の内部リンク: src/app にページがあるか（[slug] などの動的セグメントは何にでも合う） */
export function routeExists(p: string, appDir = path.join(process.cwd(), 'src', 'app')): boolean {
  const segs = p.split('/').filter(Boolean);
  let dir = appDir;
  for (const seg of segs) {
    const exact = path.join(dir, seg);
    if (fs.existsSync(exact) && fs.statSync(exact).isDirectory()) {
      dir = exact;
      continue;
    }
    const dyn = fs.existsSync(dir) ? fs.readdirSync(dir).find((n) => /^\[.+\]$/.test(n)) : undefined;
    if (!dyn) return false;
    dir = path.join(dir, dyn);
  }
  return fs.existsSync(path.join(dir, 'page.tsx'));
}
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** 新しい記事（POST）の形の検査。notes は注意（NG ではない） */
export function checkPostDraft(d: PostDraft): { problems: string[]; notes: string[]; summary: string } {
  const problems: string[] = [];
  const notes: string[] = [];
  if (!SLUG_RE.test(d.slug ?? '')) problems.push(`slug の書き方が違う: ${d.slug}`);
  for (const k of ['title', 'lead', 'body', 'sources', 'relatedTerms'] as const) {
    if (typeof d[k] !== 'string' || !d[k].trim()) problems.push(`${k} が空`);
  }
  if (!Array.isArray(d.category) || d.category.length === 0 || d.category.some((c) => typeof c !== 'string' || !c.trim())) {
    problems.push('category が空（文字列の配列にする）');
  } else {
    for (const c of d.category) {
      if (c === LV_INVEST_CATEGORY) {
        notes.push(`category「${c}」は /lv/invest のガイドの記事。src/lib/lv-invest.ts の LV_INVEST_ARTICLES にも足すこと（このスクリプトは POST だけ）`);
        continue;
      }
      if (!(c in CATEGORY_GROUP_MAP)) {
        problems.push(
          `category「${c}」がサイトのカテゴリの表に無い（使える値: ${[...Object.keys(CATEGORY_GROUP_MAP), LV_INVEST_CATEGORY].join('・')}。microCMS の選択肢に無い値は黙って捨てられる・#106）`,
        );
      }
    }
  }
  const body = typeof d.body === 'string' ? d.body : '';
  if (/<script/i.test(body)) problems.push('本文に script がある');
  if (/\sstyle\s*=/i.test(body)) problems.push('本文に style 属性がある（見た目はサイトの CSS に任せる）');
  const links = [...body.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  for (const href of links) {
    if (/^https?:\/\//.test(href)) continue;
    if (!href.startsWith('/')) {
      problems.push(`内部リンクが / で始まらない: ${href}`);
      continue;
    }
    const p = href.split('#')[0].split('?')[0];
    if (!routeExists(p)) problems.push(`内部リンクの行き先が src/app に無い: ${href}`);
  }
  const textLen = body.replace(/<[^>]+>/g, '').length;
  const summary = `slug: ${d.slug} ／ 題 ${d.title?.length ?? 0} 字 ／ 導入 ${d.lead?.length ?? 0} 字 ／ 本文 ${textLen} 字（タグ除く）／ 内部リンク ${links.length} 本 ／ category: ${(Array.isArray(d.category) ? d.category : []).join('・')}`;
  return { problems, notes, summary };
}

/** 直し（PATCH）の JSON の形の検査（全部まとめて） */
export function checkPatchDrafts(list: { file: string; d: PatchDraft }[], opt: { apply: boolean; webhookOff: boolean }): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const { file, d } of list) {
    if (!SLUG_RE.test(d.slug ?? '')) problems.push(`${file}: slug の書き方が違う`);
    if (seen.has(d.slug)) problems.push(`${file}: slug ${d.slug} が 2 回ある`);
    seen.add(d.slug);
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(d.baseRevisedAt ?? '')) problems.push(`${file}: baseRevisedAt が無いか形が違う`);
    if ('category' in d) problems.push(`${file}: category は送れない（patch-explainer-category.ts を使う）`);
    const keys = Object.keys(d).filter((k) => !['slug', 'baseRevisedAt', 'tier', '_note'].includes(k));
    for (const k of keys) if (!(FIELDS as readonly string[]).includes(k)) problems.push(`${file}: 送れない欄 ${k}`);
    if (!FIELDS.some((k) => typeof d[k] === 'string')) problems.push(`${file}: 変える欄が無い`);
    for (const k of FIELDS) if (d[k] !== undefined && (typeof d[k] !== 'string' || !d[k]!.trim())) problems.push(`${file}: ${k} が空`);
    if (typeof d.body === 'string') {
      if (/<script/i.test(d.body)) problems.push(`${file}: 本文に script がある`);
      if (/\sstyle\s*=/i.test(d.body)) problems.push(`${file}: 本文に style 属性がある`);
      for (const m of d.body.matchAll(/href="([^"]+)"/g)) {
        const href = m[1];
        if (/^https?:\/\//.test(href)) continue;
        if (!href.startsWith('/')) problems.push(`${file}: 内部リンクが / で始まらない: ${href}`);
        else if (!routeExists(href.split('#')[0].split('?')[0])) problems.push(`${file}: 内部リンクの行き先が src/app に無い: ${href}`);
      }
    }
  }
  if (list.length > 20 && opt.apply && !opt.webhookOff) {
    problems.push(`${list.length} 件。20 件を超える PATCH は、microCMS の webhook を OFF にしてから --webhook-off を付けて流す`);
  }
  return problems;
}

// ---- 合格の線（scripts/check-explainer-quality.ts が使う） ----
export type QualityDraft = {
  slug: string; tier?: 'A' | 'B' | 'C'; baseRevisedAt?: string;
  title?: string; category?: string[]; lead?: string; body?: string; sources?: string; relatedTerms?: string;
};
export type QualityTier = 'new' | 'A' | 'B' | 'C';
const normText = (s: string) => s.normalize('NFKC').replace(/\s+/g, '');
const textOf = (html: string) => html.replace(/<[^>]+>/g, '');
/** mine の中で ref と n 字以上重なる所（重なりは伸ばせるだけ伸ばす） */
export function overlaps(mine: string, ref: string, n = 15): string[] {
  const grams = new Set<string>();
  for (let i = 0; i + n <= ref.length; i++) grams.add(ref.slice(i, i + n));
  const hits: string[] = [];
  for (let i = 0; i + n <= mine.length; ) {
    if (grams.has(mine.slice(i, i + n))) {
      let j = i + n;
      while (j < mine.length && ref.includes(mine.slice(i, j + 1))) j++;
      hits.push(mine.slice(i, j));
      i = j;
    } else i++;
  }
  return hits;
}
export const QUALITY_BAR = {
  new: { len: 2500, h2: 4, table: 'table', links: 3, urls: 2 },
  A: { len: 2500, h2: 4, table: 'table', links: 3, urls: 2 },
  B: { len: 1800, h2: 3, table: 'table-or-list', links: 3, urls: 1 },
  C: { len: 1500, h2: 3, table: 'table-or-list', links: 2, urls: 1 },
} as const;
/** 1 本の合格の線。ng が空なら合格（warn は止めない） */
export function checkQuality(d: QualityDraft, opt: { overlapWith?: string | null } = {}): { tier: QualityTier; ng: string[]; warn: string[]; summary: string } {
  const tier: QualityTier = d.baseRevisedAt ? (d.tier ?? 'B') : 'new';
  const bar = QUALITY_BAR[tier] ?? QUALITY_BAR.B;
  const ng: string[] = [];
  const warn: string[] = [];
  if (!SLUG_RE.test(d.slug ?? '')) ng.push(`slug の書き方: ${d.slug}`);
  if (tier !== 'new' && !['A', 'B', 'C'].includes(String(d.tier))) ng.push('直しの JSON に tier（A・B・C）が無い');
  if (tier === 'new') for (const k of ['title', 'lead', 'body', 'sources'] as const) if (!d[k]?.trim()) ng.push(`${k} が空`);
  if (d.title !== undefined) {
    const n = [...d.title].length;
    if (n > 45) ng.push(`題名 ${n} 字（45 字まで）`);
    else if (n > 33) warn.push(`題名 ${n} 字（33 字を超える・検索結果で切れやすい）`);
  }
  if (d.lead !== undefined) {
    const n = [...d.lead].length;
    if (n > 170) ng.push(`導入 ${n} 字（170 字まで）`);
    const first = d.lead.split('。')[0];
    if ([...first].length > 90) warn.push(`導入の最初の 1 文 ${[...first].length} 字（定義か結論を 90 字までで）`);
  }
  let summary = '';
  if (d.body !== undefined) {
    const html = d.body;
    const text = textOf(html);
    const len = [...text].length;
    if (len < bar.len) ng.push(`本文 ${len} 字（${tier} は ${bar.len} 字以上）`);
    if ((tier === 'new' || tier === 'A') && len > 4500) warn.push(`本文 ${len} 字（4,500 字を超える・分けるか削るかを考える）`);
    const h2 = (html.match(/<h2[\s>]/g) ?? []).length;
    if (h2 < bar.h2) ng.push(`見出し（h2）${h2}（${tier} は ${bar.h2} 以上）`);
    const tables = (html.match(/<table[\s>]/g) ?? []).length;
    const lists = (html.match(/<(ul|ol)[\s>]/g) ?? []).length;
    if (bar.table === 'table' && tables < 1) ng.push(`表が無い（${tier} は表 1 つ以上）`);
    if (bar.table === 'table-or-list' && tables + lists < 1) ng.push(`表も箇条も無い（${tier} はどちらか 1 つ以上）`);
    // よくある質問: h2 に「よくある質問」→ 次の h2 までの h3 の数
    const faqStart = html.search(/<h2[^>]*>[^<]*よくある質問/);
    let faq = 0;
    if (faqStart >= 0) {
      const rest = html.slice(faqStart + 4);
      const end = rest.search(/<h2[\s>]/);
      faq = ((end >= 0 ? rest.slice(0, end) : rest).match(/<h3[\s>]/g) ?? []).length;
    }
    if (faq < 3 || faq > 6) ng.push(`よくある質問の問い ${faq}（3〜6）`);
    const links = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    const internal = links.filter((h) => h.startsWith('/'));
    for (const h of links) if (!h.startsWith('/') && !/^https?:\/\//.test(h)) ng.push(`リンクの形: ${h}`);
    for (const h of internal) if (!routeExists(h.split('#')[0].split('?')[0])) ng.push(`内部リンクの行き先が src/app に無い: ${h}`);
    if (internal.length < bar.links) ng.push(`内部リンク ${internal.length} 本（${tier} は ${bar.links} 本以上）`);
    if (/<script/i.test(html)) ng.push('本文に script がある');
    if (/\sstyle\s*=/i.test(html)) ng.push('本文に style 属性がある');
    if (/仲介/.test(text)) warn.push('「仲介」がある（RAUL の役割を仲介と呼ばない決まり。文脈を確かめる）');
    if (/円\s*\/\s*[Δ∆⊿]?\s*kW\s*[・･]\s*30\s*分/.test(text)) warn.push('EPRX の数字（円/ΔkW・30分）がある: next-step-explainers に入れない記事');
    if (opt.overlapWith) {
      const hits = overlaps(normText(text + (d.title ?? '') + (d.lead ?? '')), normText(opt.overlapWith));
      if (hits.length) ng.push(`--overlap-with の文と 15 字以上重なる所 ${hits.length}: ${hits.slice(0, 3).join(' ／ ')}`);
    }
    summary = `本文 ${len} 字・h2 ${h2}・表 ${tables}・箇条 ${lists}・問い ${faq}・内部リンク ${internal.length}`;
  } else if (tier === 'new') {
    ng.push('本文が無い');
  } else {
    warn.push('本文を送らない（今の本文のまま。字数・見出し・表・問い・内部リンクの線は、この検査では確かめていない）');
  }
  if (d.sources !== undefined) {
    const urls = (d.sources.match(/https?:\/\/[^\s／）)」]+/g) ?? []).length;
    if (urls < bar.urls) ng.push(`出典の URL ${urls} 件（${tier} は ${bar.urls} 件以上）`);
    summary += `${summary ? '・' : ''}出典の URL ${urls}`;
  } else if (tier !== 'new') {
    warn.push('出典欄を送らない（今の出典のまま。一次資料の URL があるかは目で確かめる）');
  }
  return { tier, ng, warn, summary };
}

// ---- microCMS ----
type Cur = Fields & { id: string; revisedAt: string; category?: string[] };
async function getBySlug(cms: Cms, io: Io, slug: string, fields: string): Promise<Cur | null> {
  const q = `${cms.base}?filters=${encodeURIComponent(`slug[equals]${slug}`)}&fields=${fields}&limit=1`;
  const r = await io.fetchImpl(q, { headers: { 'X-MICROCMS-API-KEY': cms.apiKey } });
  if (!r.ok) throw new Error(`GET ${slug} → HTTP ${r.status}`);
  return ((await r.json()) as { contents: Cur[] }).contents[0] ?? null;
}

/** 新しい記事の POST。同じ slug があれば skip。POST の後に category を読み戻し、空なら止める（#106） */
export async function runPost(drafts: PostDraft[], cms: Cms, io: Io): Promise<{ wrote: number; skipped: number; pending: number }> {
  let wrote = 0;
  let skipped = 0;
  let pending = 0;
  for (const d of drafts) {
    const multi = drafts.length > 1 ? `${d.slug}: ` : '';
    const found = await getBySlug(cms, io, d.slug, 'id,category');
    if (found) {
      io.log(`  skip ${multi}同じ slug が既にある（id=${found.id}）。何も書かない`);
      skipped++;
      continue;
    }
    if (!cms.apply) {
      io.log(`  dry-run ${multi}同じ slug は無い。POST は未実行（本実行は --apply）`);
      pending++;
      continue;
    }
    if (wrote > 0) await io.sleep(1000);
    const payload: PostDraft = { slug: d.slug, title: d.title, category: d.category, lead: d.lead, body: d.body, sources: d.sources, relatedTerms: d.relatedTerms };
    const res = await io.fetchImpl(cms.base, {
      method: 'POST',
      headers: { 'X-MICROCMS-API-KEY': cms.apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`POST ${d.slug} → HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const out = (await res.json()) as { id: string };
    wrote++;
    await io.sleep(2000);
    let back: Cur | null = null;
    for (let i = 0; i < 6; i++) {
      if (i > 0) await io.sleep(3000);
      back = await getBySlug(cms, io, d.slug, 'id,category');
      if (back && (back.category ?? []).length > 0) break;
    }
    if (!back) throw new Error(`POST ${d.slug}（id=${out.id}）のあと、読み戻しで見つからない`);
    if ((back.category ?? []).length === 0) {
      throw new Error(`POST ${d.slug}（id=${out.id}）のあと、category が空（microCMS の選択肢に無い値だった恐れ・#106）。ここで止める`);
    }
    io.log(`  ok POST ${d.slug}（id=${out.id}・category ${(back.category ?? []).join('・')} を読み戻しで確認）`);
  }
  if (drafts.length > 1) io.log(`  計: 書いた ${wrote}・skip ${skipped}${cms.apply ? '' : `・未実行 ${pending}（dry run。本実行は --apply）`}`);
  return { wrote, skipped, pending };
}

const changed = (d: PatchDraft, cur: Cur) => FIELDS.filter((k) => d[k] !== undefined && !sameField(k, d[k], cur[k]));

/** 直しの PATCH。JSON にある欄のうち違うものだけ送る。下書きの後に直されていれば HOLD。読み戻しで確かめる */
export async function runPatch(drafts: PatchDraft[], cms: Cms, io: Io): Promise<{ wrote: number; skipped: number; held: number }> {
  let wrote = 0;
  let skipped = 0;
  let held = 0;
  const fields = `id,revisedAt,${FIELDS.join(',')}`;
  for (const d of drafts) {
    const cur = await getBySlug(cms, io, d.slug, fields);
    if (!cur) {
      io.err(`  HOLD ${d.slug}: 見つからない`);
      held++;
      continue;
    }
    const diff = changed(d, cur);
    if (diff.length === 0) {
      io.log(`  skip ${d.slug}: もう目標どおり`);
      skipped++;
      continue;
    }
    if (cms.explain) for (const k of diff) for (const l of explainDiff(k, cur[k], d[k])) io.log(`    ${d.slug} ${l}`);
    // 12/19 にカテゴリの欄だけを書き換えた 46 本は、本文が変わっていないので、ページに出している更新日（書き換えの前の日付）が下書きの元でもよい
    if (cur.revisedAt !== d.baseRevisedAt && explainerShownRevisedAt(d.slug, cur.revisedAt) !== d.baseRevisedAt) {
      io.err(`  HOLD ${d.slug}: 下書きの後に直されている（今 ${cur.revisedAt}・下書き ${d.baseRevisedAt}）。書かない`);
      held++;
      continue;
    }
    const plan = diff
      .map((k) =>
        k === 'body' && flat(cur.body ?? '') === flat(d.body!)
          ? 'body 文は同じ（リンク・見出し・表・箇条のどれかが違う）'
          : `${k} ${flat(cur[k] ?? '').length}→${flat(d[k]!).length} 字`,
      )
      .join('・');
    if (!cms.apply) {
      io.log(`  dry-run ${d.slug}: ${plan}`);
      continue;
    }
    if (wrote > 0) await io.sleep(1000);
    const payload: Fields = {};
    for (const k of diff) payload[k] = d[k];
    const res = await io.fetchImpl(`${cms.base}/${cur.id}`, {
      method: 'PATCH',
      headers: { 'X-MICROCMS-API-KEY': cms.apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`PATCH ${d.slug} → HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
    await io.sleep(2000);
    let tries = 0;
    let left: Field[] = diff;
    for (let i = 1; i <= 6; i++) {
      tries = i;
      const now = await getBySlug(cms, io, d.slug, fields);
      left = now ? changed(d, now) : diff;
      if (left.length === 0) break;
      if (i < 6) await io.sleep(3000);
    }
    if (left.length) throw new Error(`読み戻しが目標と違う（約 17 秒読み直しても）: ${d.slug} の ${left.join('・')}`);
    io.log(`  ok PATCH ${d.slug}: ${plan}（読み戻し一致${tries > 1 ? `・${tries} 回目` : ''}）`);
    wrote++;
  }
  io.log(`  計: 書いた ${wrote}・skip ${skipped}・止めた ${held}${cms.apply ? '' : '（dry run。本実行は --apply）'}`);
  return { wrote, skipped, held };
}

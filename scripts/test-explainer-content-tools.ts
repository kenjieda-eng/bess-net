#!/usr/bin/env tsx
/**
 * scripts/test-explainer-content-tools.ts — 解説を週の便で書く道具（scripts/lib/explainer-content-tools.ts）の試験（道具の便・2026-12-20）
 *
 * microCMS には触れない。通信は手元の真似（MockCms）で、リッチエディタの保存のときの整形（#122）も真似る:
 *   見出しに id・rel="noopener" → "noopener noreferrer"・表を <tbody>／colspan／セルの <p>・& を &amp;・題名などの改行を CRLF。
 * 見ること:
 *   1. 本文の比べ方: 整形の違いは「同じ」、文・リンク・見出しの段・表・箇条の違いは「違う」。
 *   2. 形の検査（POST・PATCH）: category・欄・slug・内部リンク・script／style・21 件以上。
 *   3. PATCH の流れ: dry run・HOLD（下書きの後に直された・見つからない）・違う欄だけ送る・読み戻しの遅れ・読み戻しの不一致で止まる・もう一度流すと skip。
 *   4. POST の流れ: dry run・同じ slug は skip・category が黙って捨てられたら止まる（#106）。
 *   5. 合格の線（checkQuality）: 枠ごとの字数・見出し・表／箇条・よくある質問・内部リンク・出典の URL・題名・導入・禁止・重なり。
 * 実行: npx tsx scripts/test-explainer-content-tools.ts（失敗があれば exit 1）
 */
import { CATEGORY_ONLY_REVISIONS } from '../src/lib/explainer-display-dates';
import {
  bodySig,
  checkPatchDrafts,
  checkPostDraft,
  checkQuality,
  decodeEntities,
  explainDiff,
  plainText,
  runPatch,
  runPost,
  type Io,
  type PatchDraft,
  type PostDraft,
} from './lib/explainer-content-tools';
export {};

let pass = 0;
let fail = 0;
const ok = (cond: boolean, name: string) => {
  if (cond) pass++;
  else {
    fail++;
    console.error(`  NG ${name}`);
  }
};

// ---- microCMS の真似 ----
type Rec = { id: string; slug: string; revisedAt: string; category: string[]; title?: string; lead?: string; body?: string; sources?: string; relatedTerms?: string };
const OPTIONS = ['市場制度', '補助金', '技術', '基礎', '低圧', '安全', '法務', '動向', '低圧投資'];
class MockCms {
  recs: Rec[] = [];
  calls: { method: string; body?: Record<string, unknown> }[] = [];
  staleReads = 0; // PATCH の直後、この回数だけ古い値を返す
  dropOnSave: string[] = []; // 保存のときに黙って捨てる欄（読み戻しの不一致を作る）
  dropCategory = false; // POST の category を黙って捨てる（#106）
  private old = new Map<string, Rec>();
  private n = 0;
  private rich = (h: string) =>
    h
      .replace(/\n/g, '')
      .replace(/<(h[2-4])>/g, (_m, t: string) => `<${t} id="h${(++this.n).toString(16).padStart(9, '0')}">`)
      .replace(/rel="noopener"/g, 'rel="noopener noreferrer"')
      .replace(/<table>(?!<tbody>)/g, '<table><tbody>')
      .replace(/<\/table>/g, '</tbody></table>')
      .replace(/<(t[hd])>([\s\S]*?)<\/\1>/g, (_m, t: string, c: string) => `<${t} colspan="1" rowspan="1"><p>${c}</p></${t}>`)
      .replace(/&(?!amp;|lt;|gt;|quot;|#)/g, '&amp;');
  fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const u = new URL(String(input));
    const method = (init?.method ?? 'GET').toUpperCase();
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : undefined;
    this.calls.push({ method, body });
    const res = (o: unknown, status = 200) =>
      ({ ok: status < 300, status, json: async () => o, text: async () => JSON.stringify(o) }) as unknown as Response;
    if (method === 'GET') {
      const slug = (u.searchParams.get('filters') ?? '').replace('slug[equals]', '');
      const r = this.recs.find((x) => x.slug === slug);
      if (!r) return res({ contents: [] });
      if (this.staleReads > 0 && this.old.has(r.id)) {
        this.staleReads--;
        return res({ contents: [this.old.get(r.id)] });
      }
      return res({ contents: [r] });
    }
    if (method === 'PATCH') {
      const id = u.pathname.split('/').pop()!;
      const r = this.recs.find((x) => x.id === id)!;
      this.old.set(id, JSON.parse(JSON.stringify(r)));
      for (const [k, v] of Object.entries(body ?? {})) {
        if (this.dropOnSave.includes(k)) continue;
        (r as Record<string, unknown>)[k] = k === 'body' ? this.rich(String(v)) : String(v).replace(/\n/g, '\r\n');
      }
      r.revisedAt = '2027-01-08T01:00:00.000Z';
      return res({ id });
    }
    if (method === 'POST') {
      const id = `p${this.recs.length + 1}`;
      const b = body as unknown as PostDraft;
      this.recs.push({
        id,
        slug: b.slug,
        revisedAt: '2027-01-08T01:00:00.000Z',
        category: this.dropCategory ? [] : b.category.filter((c) => OPTIONS.includes(c)),
        title: b.title,
        lead: b.lead,
        body: this.rich(b.body),
        sources: b.sources,
        relatedTerms: b.relatedTerms,
      });
      return res({ id }, 201);
    }
    return res({ message: 'no' }, 405);
  }) as typeof fetch;
  count = (m: string) => this.calls.filter((c) => c.method === m).length;
}
const quietIo = (cms: MockCms, lines: string[]): Io => ({
  fetchImpl: cms.fetchImpl,
  sleep: async () => {},
  log: (s) => lines.push(s),
  err: (s) => lines.push(s),
});
const CMS = (apply: boolean) => ({ base: 'https://mock.microcms.io/api/v1/explainer', apiKey: 'dummy', apply });

async function main() {
  // ---- 1. 本文の比べ方 ----
  const sent =
    '<h2>1. 5つの数字</h2>\n<p>募集量と応札量の差 &amp; 約定率。</p>\n<table><tr><th>数字</th><th>意味</th></tr><tr><td>募集量</td><td>A&B</td></tr></table>\n' +
    '<ul><li>一つめ</li><li>二つめ</li></ul><p><a href="https://www.eprx.or.jp/" rel="noopener">EPRX</a>・<a href="/glossary/balancing-market">需給調整市場</a></p>';
  // 本番の保存形（2026-12-20 の /explainer/balancing-market-indicators の表と同じ形）
  const saved =
    '<h2 id="h0955f8ec28">1. 5つの数字</h2><p>募集量と応札量の差 &amp; 約定率。</p><table><tbody><tr><th colspan="1" rowspan="1"><p>数字</p></th><th colspan="1" rowspan="1"><p>意味</p></th></tr><tr><td colspan="1" rowspan="1"><p>募集量</p></td><td colspan="1" rowspan="1"><p>A&amp;B</p></td></tr></tbody></table>' +
    '<ul><li>一つめ</li><li>二つめ</li></ul><p><a href="https://www.eprx.or.jp/" rel="noopener noreferrer" target="_blank">EPRX</a>・<a href="/glossary/balancing-market">需給調整市場</a></p>';
  ok(bodySig(sent) === bodySig(saved), '比べ方: リッチエディタの整形（見出しの id・表・&amp;・rel・target）は同じと見る');
  ok(bodySig(sent) !== bodySig(sent.replace('約定率', '約定の率')), '比べ方: 文が 1 か所違えば違う');
  ok(bodySig(sent) !== bodySig(sent.replace('<p>募集量と応札量の差', '<p><a href="/glossary/procurement-volume">募集量</a>と応札量の差')), '比べ方: リンクを足しただけでも違う');
  ok(bodySig(sent) !== bodySig(sent.replace('href="/glossary/balancing-market"', 'href="/explainer/balancing-market-basics"')), '比べ方: リンクの行き先が違えば違う');
  ok(bodySig(sent) !== bodySig(sent.replace('<h2>1. 5つの数字</h2>', '<h3>1. 5つの数字</h3>')), '比べ方: 見出しの段が違えば違う');
  ok(bodySig(sent) !== bodySig(sent.replace('<ul><li>一つめ</li><li>二つめ</li></ul>', '<ul><li>一つめ二つめ</li></ul>')), '比べ方: 箇条の数が違えば違う');
  ok(bodySig('<p>a</p>') !== bodySig('<table><tr><td>a</td></tr></table>'), '比べ方: 表があるか無いかで違う');
  ok(bodySig('<a href="/explainer/category/%E5%8B%95%E5%90%91">動向</a>') === bodySig('<a href="/explainer/category/動向">動向</a>'), '比べ方: URL の % 書きと生の文字は同じ');
  ok(explainDiff('body', sent, sent.replace('<p>募集量と応札量の差', '<p><a href="/glossary/procurement-volume">募集量</a>と応札量の差')).some((l) => l.includes('増える: /glossary/procurement-volume')), 'explain: 増えたリンクを出す');
  ok(explainDiff('body', sent, sent.replace('約定率', '約定の率')).some((l) => l.startsWith('body の文:') && l.includes('前「') && l.includes('約定」') && l.includes('目標「の率')), 'explain: 文の違う所を前の字と一緒に出す');
  ok(explainDiff('body', sent, sent.replace('<h2>1. 5つの数字</h2>', '<h3>1. 5つの数字</h3>')).some((l) => l.startsWith('body の見出し')), 'explain: 見出しの違いを出す');
  ok(explainDiff('title', '需給調整市場の数字', '需給調整市場の数字の読み方')[0].includes('10 字目から'), 'explain: 文字の欄の違う所');
  ok(explainDiff('body', sent, saved).length === 0, 'explain: 整形だけの違いは何も出さない');
  ok(decodeEntities('A&amp;B &lt;x&gt; &#39;q&#39; &#x2014;') === "A&B <x> 'q' —", 'decodeEntities');
  ok(plainText('一行目\r\n二行目  \r\n') === plainText('一行目\n二行目'), '文字の欄: CRLF と行末の空白は同じと見る');
  ok(plainText('一行目\n二行目') !== plainText('一行目\n二行目です'), '文字の欄: 文が違えば違う');

  // ---- 2. 形の検査 ----
  const goodBody = '<h2>a</h2><p>本文。<a href="/explainer/grid-scale-bess">解説</a>・<a href="/grid">空き容量</a>・<a href="https://www.occto.or.jp/">OCCTO</a></p>';
  const post: PostDraft = { slug: 'weekly-new-a', title: '題', category: ['基礎'], lead: '導入', body: goodBody, sources: '出典 https://www.occto.or.jp/', relatedTerms: '系統用蓄電池' };
  ok(checkPostDraft(post).problems.length === 0, 'POST 形: よい下書きは ok');
  ok(checkPostDraft({ ...post, category: ['市場統計'] }).problems.some((p) => p.includes('カテゴリの表に無い')), 'POST 形: 選択肢に無い category は NG（#106）');
  ok(checkPostDraft({ ...post, category: [] }).problems.some((p) => p.includes('category が空')), 'POST 形: category が空は NG');
  const lv = checkPostDraft({ ...post, category: ['低圧投資'] });
  ok(lv.problems.length === 0 && lv.notes.some((n) => n.includes('LV_INVEST_ARTICLES')), 'POST 形: 低圧投資は通して注意');
  ok(checkPostDraft({ ...post, slug: 'Bad_Slug' }).problems.some((p) => p.includes('slug')), 'POST 形: slug の書き方');
  ok(checkPostDraft({ ...post, body: goodBody + '<a href="/no-such-page">x</a>' }).problems.some((p) => p.includes('src/app に無い')), 'POST 形: 行き先の無い内部リンク');
  ok(checkPostDraft({ ...post, body: '<p style="color:red">x</p>' }).problems.some((p) => p.includes('style')), 'POST 形: style 属性');
  ok(checkPostDraft({ ...post, body: '<script>x</script>' }).problems.some((p) => p.includes('script')), 'POST 形: script');
  ok(checkPostDraft({ ...post, lead: ' ' }).problems.some((p) => p.includes('lead が空')), 'POST 形: 空の欄');

  const pd: PatchDraft = { slug: 'grid-capacity-map-reading', baseRevisedAt: '2026-10-22T03:46:06.191Z', tier: 'B', title: '新しい題' };
  const one = (d: PatchDraft, apply = false, webhookOff = false) => checkPatchDrafts([{ file: 'x.json', d }], { apply, webhookOff });
  ok(one(pd).length === 0, 'PATCH 形: よい下書きは ok');
  ok(one({ ...pd, category: ['基礎'] } as PatchDraft).some((p) => p.includes('category は送れない')), 'PATCH 形: category は送れない');
  ok(one({ ...pd, ogImage: 'x' } as unknown as PatchDraft).some((p) => p.includes('送れない欄 ogImage')), 'PATCH 形: 知らない欄は送れない');
  ok(one({ ...pd, baseRevisedAt: '2026-10-22' }).some((p) => p.includes('baseRevisedAt')), 'PATCH 形: baseRevisedAt の形');
  ok(one({ slug: pd.slug, baseRevisedAt: pd.baseRevisedAt }).some((p) => p.includes('変える欄が無い')), 'PATCH 形: 変える欄が無い');
  ok(one({ ...pd, lead: '' }).some((p) => p.includes('lead が空')), 'PATCH 形: 空の欄');
  ok(one({ ...pd, body: '<p><a href="/no-such-page">x</a></p>' }).some((p) => p.includes('src/app に無い')), 'PATCH 形: 行き先の無い内部リンク');
  ok(checkPatchDrafts([{ file: 'a', d: pd }, { file: 'b', d: pd }], { apply: false, webhookOff: false }).some((p) => p.includes('2 回ある')), 'PATCH 形: slug の重なり');
  const many = Array.from({ length: 21 }, (_, i) => ({ file: `f${i}`, d: { ...pd, slug: `s-${i}` } }));
  ok(checkPatchDrafts(many, { apply: true, webhookOff: false }).some((p) => p.includes('webhook')), 'PATCH 形: 21 件以上の本実行は --webhook-off が要る');
  ok(checkPatchDrafts(many, { apply: true, webhookOff: true }).length === 0, 'PATCH 形: --webhook-off があれば通る');
  ok(checkPatchDrafts(many, { apply: false, webhookOff: false }).length === 0, 'PATCH 形: dry run は 21 件以上でも通る');

  // ---- 3. PATCH の流れ ----
  {
    const cms = new MockCms();
    cms.recs.push(
      { id: 'g1', slug: 'grid-capacity-map-reading', revisedAt: '2026-10-22T03:46:06.191Z', category: ['市場制度'], title: '旧題', lead: '旧導入', body: '<p>旧本文</p>', sources: '旧出典', relatedTerms: 'a' },
      { id: 'k1', slug: 'kwh-vs-mwh', revisedAt: '2026-12-01T00:00:00.000Z', category: ['基礎'], title: 'kWhとMWhの違い', lead: 'x', body: '<p>y</p>', sources: 's', relatedTerms: 't' },
    );
    const target: PatchDraft = { slug: 'grid-capacity-map-reading', baseRevisedAt: '2026-10-22T03:46:06.191Z', tier: 'B', title: '系統空き容量マップの読み方', body: sent, sources: '出典\nOCCTO https://www.occto.or.jp/', relatedTerms: 'a' };
    const held: PatchDraft = { slug: 'kwh-vs-mwh', baseRevisedAt: '2026-10-22T03:46:00.000Z', tier: 'B', title: 'kWh と MWh の違い' };
    const missing: PatchDraft = { slug: 'no-such-explainer', baseRevisedAt: '2026-10-22T03:46:00.000Z', title: 'x' };
    let lines: string[] = [];
    let r = await runPatch([target, held, missing], CMS(false), quietIo(cms, lines));
    ok(r.wrote === 0 && r.held === 2 && cms.count('PATCH') === 0, 'PATCH dry run: 書かない・HOLD 2（下書きの後に直された・見つからない）');
    ok(lines.some((l) => l.includes('dry-run grid-capacity-map-reading: title') && l.includes('body') && l.includes('sources')), 'PATCH dry run: 変える欄の予定を出す');
    ok(lines.some((l) => l.includes('HOLD kwh-vs-mwh: 下書きの後に直されている')), 'PATCH dry run: HOLD の理由');

    // 12/19 にカテゴリの欄だけを書き換えた記事（src/data/explainer-category-only-revisions.json）
    const co = CATEGORY_ONLY_REVISIONS[0];
    cms.recs.push({ id: 'c1', slug: co.slug, revisedAt: co.cmsRevisedAt, category: ['動向'], title: '旧題', lead: 'x', body: '<p>y</p>', sources: 's', relatedTerms: 't' });
    lines = [];
    r = await runPatch([{ slug: co.slug, baseRevisedAt: co.showRevisedAt, tier: 'B', title: '新しい題' }], CMS(false), quietIo(cms, lines));
    ok(r.held === 0 && lines.some((l) => l.includes(`dry-run ${co.slug}`)), 'PATCH: カテゴリだけの書き換えの前の日付（ページに出る更新日）が元でも HOLD にしない');
    r = await runPatch([{ slug: co.slug, baseRevisedAt: '2026-01-01T00:00:00.000Z', tier: 'B', title: '新しい題' }], CMS(false), quietIo(cms, lines));
    ok(r.held === 1, 'PATCH: その記事でも、ほかの日付なら HOLD');
    cms.recs[2].revisedAt = '2026-12-24T09:00:00.000Z';
    r = await runPatch([{ slug: co.slug, baseRevisedAt: co.showRevisedAt, tier: 'B', title: '新しい題' }], CMS(false), quietIo(cms, lines));
    ok(r.held === 1, 'PATCH: カテゴリの後に本文を直していれば HOLD');
    cms.recs.pop();

    lines = [];
    cms.staleReads = 1;
    r = await runPatch([target], CMS(true), quietIo(cms, lines));
    ok(r.wrote === 1 && cms.count('PATCH') === 1, 'PATCH apply: 1 回だけ PATCH');
    const sentKeys = Object.keys(cms.calls.find((c) => c.method === 'PATCH')!.body ?? {}).sort().join(',');
    ok(sentKeys === 'body,sources,title', `PATCH apply: 違う欄だけ送る・同じ欄（relatedTerms）は送らない（送った: ${sentKeys}）`);
    ok(lines.some((l) => l.includes('読み戻し一致・2 回目')), 'PATCH apply: 読み戻しの遅れ（1 回古い値）を待って一致');
    ok(/id="h\d/.test(cms.recs[0].body ?? '') && (cms.recs[0].body ?? '').includes('colspan'), 'PATCH apply: 真似の microCMS は本文を整形して保存した');

    lines = [];
    const before = cms.count('PATCH');
    r = await runPatch([{ ...target, baseRevisedAt: '2027-01-08T01:00:00.000Z' }], CMS(true), quietIo(cms, lines));
    ok(r.skipped === 1 && cms.count('PATCH') === before, 'PATCH もう一度: 整形された本文でも「もう目標どおり」で skip（冪等）');

    lines = [];
    r = await runPatch(
      [{ ...target, baseRevisedAt: '2027-01-08T01:00:00.000Z', body: sent.replace('<p>募集量と応札量の差', '<p><a href="/glossary/balancing-market">募集量</a>と応札量の差') }],
      CMS(false),
      quietIo(cms, lines),
    );
    ok(lines.some((l) => l.includes('body 文は同じ（リンク・見出し・表・箇条のどれかが違う）')), 'PATCH: リンクを足しただけの直しを見逃さない');

    cms.dropOnSave = ['lead'];
    let threw = '';
    try {
      await runPatch([{ ...target, baseRevisedAt: '2027-01-08T01:00:00.000Z', lead: '新しい導入' }], CMS(true), quietIo(cms, []));
    } catch (e) {
      threw = e instanceof Error ? e.message : String(e);
    }
    ok(threw.includes('読み戻しが目標と違う') && threw.includes('lead'), 'PATCH: 保存されなかった欄があれば止める');
  }

  // ---- 4. POST の流れ ----
  {
    const cms = new MockCms();
    const a: PostDraft = { ...post, slug: 'weekly-new-a' };
    const b: PostDraft = { ...post, slug: 'weekly-new-b', category: ['動向'] };
    let lines: string[] = [];
    let r = await runPost([a, b], CMS(false), quietIo(cms, lines));
    ok(r.pending === 2 && cms.count('POST') === 0, 'POST dry run: 書かない');
    lines = [];
    r = await runPost([a, b], CMS(true), quietIo(cms, lines));
    ok(r.wrote === 2 && cms.count('POST') === 2, 'POST apply: 2 本');
    ok(lines.filter((l) => l.includes('を読み戻しで確認')).length === 2, 'POST apply: category を読み戻しで確かめる');
    lines = [];
    r = await runPost([a, b], CMS(true), quietIo(cms, lines));
    ok(r.skipped === 2 && cms.count('POST') === 2, 'POST もう一度: 同じ slug は skip（二重投稿しない）');
    cms.dropCategory = true;
    let threw = '';
    try {
      await runPost([{ ...post, slug: 'weekly-new-c' }, { ...post, slug: 'weekly-new-d' }], CMS(true), quietIo(cms, []));
    } catch (e) {
      threw = e instanceof Error ? e.message : String(e);
    }
    ok(threw.includes('category が空') && !cms.recs.some((x) => x.slug === 'weekly-new-d'), 'POST: category が黙って捨てられたら止め、次を書かない（#106）');
  }

  // ---- 5. 合格の線 ----
  {
    const para = `<p>${'系統用蓄電池の役割と収益の仕組みを説明します。'.repeat(10)}</p>`;
    const faq = '<h2>よくある質問</h2><h3>Q1</h3><p>a</p><h3>Q2</h3><p>b</p><h3>Q3</h3><p>c</p>';
    const links = '<p><a href="/grid">空き容量</a>・<a href="/tools/irr-simulator">IRR</a>・<a href="/explainer/grid-scale-bess">解説</a></p>';
    const table = '<table><tr><th>a</th></tr><tr><td>1</td></tr></table>';
    const mk = (h2: number, paras: number, extra: string) =>
      Array.from({ length: h2 - 1 }, (_, i) => `<h2>${i + 1}</h2>${para.repeat(paras)}`).join('') + extra + links + faq;
    const newOk = { slug: 'weekly-new-a', title: 'BESS とは？仕組みと収益源', category: ['基礎'], lead: 'BESS とは、電力系統につなぐ大型の蓄電池です。', body: mk(4, 4, table), sources: 'A https://www.enecho.meti.go.jp/ ／ B https://www.occto.or.jp/', relatedTerms: 'x' };
    const q = checkQuality(newOk);
    ok(q.tier === 'new' && q.ng.length === 0, `合格の線 new: よい下書きは合格（${q.ng.join('／')}）`);
    ok(checkQuality({ ...newOk, body: mk(4, 1, table) }).ng.some((n) => n.includes('2500 字以上')), '合格の線 new: 2,500 字に足りない');
    ok(checkQuality({ ...newOk, body: mk(4, 4, '<ul><li>a</li></ul>') }).ng.some((n) => n.includes('表が無い')), '合格の線 new: 表が要る（箇条では足りない）');
    ok(checkQuality({ ...newOk, body: mk(3, 6, table) }).ng.some((n) => n.includes('見出し（h2）')), '合格の線 new: h2 が 4 つ要る');
    ok(checkQuality({ ...newOk, body: mk(4, 4, table).replace(/<h3>Q3<\/h3><p>c<\/p>/, '') }).ng.some((n) => n.includes('よくある質問の問い 2')), '合格の線: 問いが 3 つ要る');
    ok(checkQuality({ ...newOk, sources: 'A https://www.enecho.meti.go.jp/' }).ng.some((n) => n.includes('出典の URL 1 件')), '合格の線 new: 出典の URL 2 件');
    ok(checkQuality({ ...newOk, title: 'あ'.repeat(46) }).ng.some((n) => n.includes('題名 46 字')), '合格の線: 題名 45 字まで');
    ok(checkQuality({ ...newOk, title: 'あ'.repeat(34) }).warn.some((n) => n.includes('題名 34 字')), '合格の線: 題名 33 字を超えたら WARN');
    ok(checkQuality({ ...newOk, lead: 'あ'.repeat(171) }).ng.some((n) => n.includes('導入 171 字')), '合格の線: 導入 170 字まで');
    ok(checkQuality({ ...newOk, body: mk(4, 4, table).replace('役割', '仲介') }).warn.some((n) => n.includes('仲介')), '合格の線: 「仲介」は WARN');
    ok(checkQuality({ ...newOk, body: mk(4, 4, table) + '<p>4.5 円/ΔkW・30分</p>' }).warn.some((n) => n.includes('EPRX')), '合格の線: EPRX の数字は WARN');
    ok(checkQuality({ ...newOk, body: mk(4, 4, table) + '<a href="/no-such-page">x</a>' }).ng.some((n) => n.includes('src/app に無い')), '合格の線: 行き先の無い内部リンク');
    ok(checkQuality(newOk, { overlapWith: '前置き。系統用蓄電池の役割と収益の仕組みを説明します。後ろ。' }).ng.some((n) => n.includes('15 字以上重なる')), '合格の線: --overlap-with の重なりは NG');
    ok(checkQuality(newOk, { overlapWith: 'まったく別の文で、重なりはありません。' }).ng.length === 0, '合格の線: 重ならなければ合格');
    const bOk = { slug: 'grid-capacity-map-reading', baseRevisedAt: '2026-10-22T03:46:06.191Z', tier: 'B' as const, body: mk(3, 4, '<ul><li>a</li></ul>'), sources: 'A https://www.occto.or.jp/' };
    ok(checkQuality(bOk).tier === 'B' && checkQuality(bOk).ng.length === 0, '合格の線 B: 1,800 字・h2 3・箇条で合格');
    ok(checkQuality({ ...bOk, body: mk(3, 4, '') }).ng.some((n) => n.includes('表も箇条も無い')), '合格の線 B: 表か箇条が要る');
    ok(checkQuality({ ...bOk, tier: 'A' }).ng.some((n) => n.includes('2500 字以上')), '合格の線 A: 2,500 字');
    const cOk = { ...bOk, tier: 'C' as const, body: mk(3, 4, '<ul><li>a</li></ul>').replace('<a href="/explainer/grid-scale-bess">解説</a>', '解説') };
    ok(checkQuality(cOk).ng.length === 0, '合格の線 C: 内部リンク 2 本で合格');
    ok(checkQuality({ slug: 'kwh-vs-mwh', baseRevisedAt: '2026-10-22T03:46:00.000Z', title: 'x' }).ng.some((n) => n.includes('tier')), '合格の線: 直しに tier が要る');
    ok(checkQuality({ slug: 'kwh-vs-mwh', baseRevisedAt: '2026-10-22T03:46:00.000Z', tier: 'B', title: 'kWh と MWh の違い' }).warn.some((n) => n.includes('本文を送らない')), '合格の線: 本文を送らない直しは WARN');
  }

  console.log(`[test-explainer-content-tools] ${fail === 0 ? 'ok' : 'NG'}   ${pass} 件通った${fail ? `・${fail} 件失敗` : ''}`);
  if (fail > 0) process.exit(1);
}

main().catch((e) => {
  console.error(`  FATAL ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
});

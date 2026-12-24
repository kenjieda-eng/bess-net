#!/usr/bin/env tsx
/**
 * scripts/test-patch-faq-glossary.ts — よくある質問・用語集の直しの道具（scripts/patch-faq-glossary.ts）の試験（2026-12-24）。microCMS には触れない
 * 実行: npx tsx scripts/test-patch-faq-glossary.ts（失敗があれば exit 1）
 */
import { checkRecPatches, runRecPatch, type RecPatch } from './patch-faq-glossary';
import type { Io } from './lib/explainer-content-tools';
export {};

let pass = 0;
let fail = 0;
const ok = (c: boolean, name: string) => {
  if (c) pass++;
  else {
    fail++;
    console.error(`  NG ${name}`);
  }
};
const R0 = '2026-05-12T06:53:10.247Z';
const R1 = '2026-12-24T03:00:00.000Z';
type Rec = { id: string; slug: string; revisedAt: string; question: string; answer: string; sourceUrl: string };
const mk = () => {
  const recs: Rec[] = [
    { id: 'a1', slug: 'faq-seido-02', revisedAt: R0, question: '容量市場とは？', answer: '古い答え\r\n2 行目 ', sourceUrl: 'https://old.example/' },
    { id: 'b2', slug: 'faq-gijutsu-06', revisedAt: R0, question: 'NAS電池とは？', answer: '古い', sourceUrl: 'https://old.example/' },
  ];
  const calls: { method: string; url: string; body?: Record<string, string> }[] = [];
  const opt = { stale: 0, drop: false };
  let before: Rec | null = null;
  const fetchImpl = (async (url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, string>) : undefined;
    calls.push({ method, url: String(url), body });
    if (method === 'GET') {
      const slug = decodeURIComponent(String(url)).match(/slug\[equals\]([a-z0-9-]+)/)?.[1];
      let r = recs.find((x) => x.slug === slug) ?? null;
      if (r && before && before.slug === slug && opt.stale > 0) {
        opt.stale--;
        r = before;
      }
      return new Response(JSON.stringify({ contents: r ? [r] : [] }), { status: 200 });
    }
    const r = recs.find((x) => String(url).endsWith(`/${x.id}`))!;
    before = { ...r };
    if (!opt.drop) Object.assign(r, body);
    r.revisedAt = R1;
    return new Response(JSON.stringify({ id: r.id }), { status: 200 });
  }) as unknown as typeof fetch;
  const logs: string[] = [];
  const io: Io = { fetchImpl, sleep: async () => {}, log: (s) => logs.push(s), err: (s) => logs.push(s) };
  return { recs, calls, opt, io, logs };
};
const P: RecPatch = { slug: 'faq-seido-02', baseRevisedAt: R0, answer: '新しい答え' };
const cms = (apply: boolean) => ({ base: 'https://x.microcms.io/api/v1', apiKey: 'k', apply });

async function main() {
  // 形の検査
  ok(checkRecPatches([P]).length === 0, '正しい形');
  ok(checkRecPatches([]).length > 0, '空');
  ok(checkRecPatches([P, P]).length > 0, '同じ slug が 2 回');
  ok(checkRecPatches([{ ...P, slug: 'seido-02' }]).length > 0, 'faq- で始まらない');
  ok(checkRecPatches([{ ...P, baseRevisedAt: 'x' }]).length > 0, 'baseRevisedAt の形');
  ok(checkRecPatches([{ slug: 'faq-a', baseRevisedAt: R0 }]).length > 0, '変える欄が無い');
  ok(checkRecPatches([{ ...P, answer: '<b>太字</b>' }]).length > 0, 'タグ');
  ok(checkRecPatches([{ ...P, sourceUrl: 'example' }]).length > 0, 'sourceUrl の形');
  ok(checkRecPatches([{ ...P, category: ['制度'] } as unknown as RecPatch]).length > 0, '送れない欄');
  ok(checkRecPatches(Array.from({ length: 21 }, (_, i) => ({ ...P, slug: `faq-x-${i}` }))).length > 0, '21 件');
  const G: RecPatch = { endpoint: 'glossary', slug: 'nas-battery', mustInclude: '世界で唯一量産する電池', shortDef: '新しい短い定義', detail: '<p>新しい <a href="/faq">説明</a></p>' };
  ok(checkRecPatches([G]).length === 0, '用語集の形（mustInclude）');
  ok(checkRecPatches([{ ...G, mustInclude: '短い' }]).length > 0, 'mustInclude が短い');
  ok(checkRecPatches([{ ...G, answer: 'x' }]).length > 0, '用語集に faq の欄');
  ok(checkRecPatches([{ ...G, detail: '<p><a href="/nai-page-desu">x</a></p>' }]).length > 0, '用語集のリンクの行き先');
  ok(checkRecPatches([{ slug: 'faq-a', mustInclude: '十文字以上の長さの文です', answer: 'x' }]).length > 0, 'faq は baseRevisedAt が要る');
  {
    const rec: Record<string, string> = { id: 'g1', slug: 'nas-battery', revisedAt: R0, shortDef: '古い', detail: '<p>日本ガイシが世界で唯一量産する電池</p>' };
    const urls: string[] = [];
    const io: Io = {
      sleep: async () => {}, log: () => {}, err: () => {},
      fetchImpl: (async (url: string, init?: RequestInit) => {
        urls.push(`${init?.method ?? 'GET'} ${String(url).split('?')[0]}`);
        if (init?.method === 'PATCH') {
          Object.assign(rec, JSON.parse(String(init.body)), { revisedAt: R1 });
          rec.detail = rec.detail.replace('<p>', '<p >'); // 保存のときの整形のまね
          return new Response('{}', { status: 200 });
        }
        return new Response(JSON.stringify({ contents: [rec] }), { status: 200 });
      }) as unknown as typeof fetch,
    };
    const r = await runRecPatch([G], cms(true), io);
    ok(r.wrote === 1 && urls.some((u) => u === 'PATCH https://x.microcms.io/api/v1/glossary/g1') && rec.shortDef === '新しい短い定義', '用語集へ書く・整形の違いは同じ');
    const r2 = await runRecPatch([G], cms(true), io);
    ok(r2.skipped === 1, '用語集の再実行は skip');
    rec.detail = '<p>だれかが直した文</p>';
    const r3 = await runRecPatch([G], cms(true), io);
    ok(r3.held === 1, 'mustInclude が無ければ HOLD');
  }
  // dry run は書かない
  {
    const m = mk();
    const r = await runRecPatch([P], cms(false), m.io);
    ok(r.wrote === 0 && m.calls.every((c) => c.method === 'GET') && m.logs.some((l) => l.includes('dry-run faq-seido-02')), 'dry run');
  }
  // 本実行: 違う欄だけ・読み戻し・もう一度流すと skip
  {
    const m = mk();
    const r = await runRecPatch([{ ...P, question: '容量市場とは？', sourceUrl: 'https://new.example/' }], cms(true), m.io);
    const patch = m.calls.filter((c) => c.method === 'PATCH');
    ok(r.wrote === 1 && patch.length === 1 && Object.keys(patch[0].body!).sort().join() === 'answer,sourceUrl', '違う欄だけ送る');
    ok(m.recs[0].answer === '新しい答え', '書けた');
    const r2 = await runRecPatch([{ ...P, baseRevisedAt: R0 }], cms(true), m.io);
    ok(r2.skipped === 1 && r2.wrote === 0, '再実行は skip（目標どおりなら revisedAt は見ない）');
  }
  // 改行・行末の空白の違いは同じ
  {
    const m = mk();
    const r = await runRecPatch([{ ...P, answer: '古い答え\n2 行目' }], cms(true), m.io);
    ok(r.skipped === 1, '改行コードと行末の空白');
  }
  // HOLD: 直された・見つからない
  {
    const m = mk();
    m.recs[0].revisedAt = R1;
    const r = await runRecPatch([P, { ...P, slug: 'faq-nai' }], cms(true), m.io);
    ok(r.held === 2 && r.wrote === 0 && m.calls.every((c) => c.method === 'GET'), 'HOLD');
  }
  // 読み戻しの遅れ・不一致
  {
    const m = mk();
    m.opt.stale = 2;
    const r = await runRecPatch([P], cms(true), m.io);
    ok(r.wrote === 1, '読み戻しの遅れは待つ');
    const m2 = mk();
    m2.opt.drop = true;
    let threw = false;
    await runRecPatch([P, { slug: 'faq-gijutsu-06', baseRevisedAt: R0, answer: '新' }], cms(true), m2.io).catch(() => (threw = true));
    ok(threw && m2.calls.filter((c) => c.method === 'PATCH').length === 1, '読み戻しが違えば止まり、次へ進まない');
  }
  console.log(`[test-patch-faq-glossary] ${pass} 件 ok・${fail} 件 NG`);
  if (fail) process.exit(1);
}
main();

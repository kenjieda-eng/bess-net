#!/usr/bin/env tsx
/**
 * scripts/test-patch-explainer-ops.ts — 「この文を、この文に」の道具（scripts/patch-explainer-ops.ts）の試験（2026-12-24）。microCMS には触れない
 * 実行: npx tsx scripts/test-patch-explainer-ops.ts（失敗があれば exit 1）
 */
import { applyOps, checkOps, runOps, type OpsItem } from './patch-explainer-ops';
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
const R0 = '2026-10-22T03:45:00.000Z';
const R1 = '2026-12-24T03:00:00.000Z';
const BODY = '<h2 id="h1">1. 位置づけ</h2><p>三次調整力①（45分）が入ります。</p><p>同じ文。同じ文。</p>';
const mk = () => {
  const recs = [{ id: 'x1', slug: 'fcr-detail', revisedAt: R0, title: '題', lead: '導入', body: BODY, sources: '出典', relatedTerms: 'FCR' }];
  const calls: { method: string; body?: Record<string, string> }[] = [];
  const fetchImpl = (async (url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, string>) : undefined;
    calls.push({ method, body });
    if (method === 'GET') {
      const slug = decodeURIComponent(String(url)).match(/slug\[equals\]([a-z0-9-]+)/)?.[1];
      const r = recs.find((x) => x.slug === slug);
      return new Response(JSON.stringify({ contents: r ? [r] : [] }), { status: 200 });
    }
    Object.assign(recs[0], body, { revisedAt: R1 });
    return new Response('{}', { status: 200 });
  }) as unknown as typeof fetch;
  const logs: string[] = [];
  const io: Io = { fetchImpl, sleep: async () => {}, log: (s) => logs.push(s), err: (s) => logs.push(s) };
  return { recs, calls, io, logs };
};
const item = (ops: OpsItem['ops'], over: Partial<OpsItem> = {}): OpsItem => ({ slug: 'fcr-detail', baseRevisedAt: R0, ops, ...over });
const OP = { field: 'body' as const, from: '三次調整力①（45分）', to: '三次調整力①（15分以内）' };
const cms = (apply: boolean) => ({ base: 'https://x.microcms.io/api/v1/explainer', apiKey: 'k', apply });

async function main() {
  ok(checkOps([item([OP])]).length === 0, '正しい形');
  ok(checkOps([]).length > 0, '空');
  ok(checkOps([item([])]).length > 0, 'ops が空');
  ok(checkOps([item([{ ...OP, from: '45分' }])]).length > 0, 'from が短い');
  ok(checkOps([item([{ ...OP, to: OP.from }])]).length > 0, 'from と to が同じ');
  ok(checkOps([item([{ ...OP, field: 'category' as never }])]).length > 0, '送れない欄');
  ok(checkOps([item([{ ...OP, to: '<a href="/nai-page-desu">x</a>' }])]).length > 0, 'リンクの行き先');
  ok(checkOps([item([OP]), item([OP])]).length > 0, '同じ slug が 2 回');
  const SRC = '電力広域的運営推進機関「資料」 https://www.occto.or.jp/x.pdf';
  ok(checkOps([item([{ field: 'sources', append: SRC }])]).length === 0, 'append の形');
  ok(checkOps([item([{ field: 'sources', append: 'URL の無い行' }])]).length > 0, 'append に URL が無い');
  ok(checkOps([item([{ field: 'body', append: SRC } as never])]).length > 0, 'append は sources だけ');
  ok(applyOps({ sources: '出典\n' }, [{ field: 'sources', append: SRC }]).next.sources === `出典\n${SRC}`, '出典を 1 行足す');
  ok(applyOps({ sources: `出典\n${SRC}` }, [{ field: 'sources', append: SRC }]).done === 1, '同じ出典は足さない');
  ok(applyOps({ sources: '' }, [{ field: 'sources', append: SRC }]).next.sources === SRC, '出典が空なら、改行を付けずに入れる');
  // applyOps
  ok(applyOps({ body: BODY }, [OP]).next.body === BODY.replace(OP.from, OP.to), '1 回だけ置き換え');
  ok(applyOps({ body: BODY }, [{ ...OP, from: '同じ文。同じ' }]).held.length === 0, '1 回なら通る');
  ok(applyOps({ body: `${BODY}${BODY}` }, [OP]).held.length === 1, '2 回あれば HOLD');
  ok(applyOps({ body: BODY.replace(OP.from, OP.to) }, [OP]).done === 1, 'もう直っている');
  ok(applyOps({ body: BODY }, [{ ...OP, from: '無い文です', to: '別の文' }]).held.length === 1, '無い文は HOLD');
  ok(applyOps({ body: BODY }, [{ ...OP, from: '無い文です', to: '' }]).done === 1, '消す op は、無ければ済み');
  {
    const ADD = { field: 'body' as const, from: '三次調整力①（45分）が入ります。', to: '三次調整力①（45分）が入ります。足した文です。' };
    const a = applyOps({ body: BODY }, [ADD]);
    ok(a.applied === 1 && a.next.body === BODY.replace(ADD.from, ADD.to), '文を足す op');
    const b = applyOps(a.next, [ADD]);
    ok(b.done === 1 && b.applied === 0 && b.next.body === undefined, '文を足す op は 2 度足さない');
  }
  ok(applyOps({ body: 'あいうえおか' }, [{ field: 'body', from: 'あいうえおか', to: '$& $1' }]).next.body === '$& $1', '$ を特別扱いしない');
  // 流れ
  {
    const m = mk();
    const r = await runOps([item([OP])], cms(false), m.io);
    ok(r.wrote === 0 && r.held === 0 && m.calls.every((c) => c.method === 'GET'), 'dry run は書かない');
  }
  {
    const m = mk();
    const r = await runOps([item([OP])], cms(true), m.io);
    const p = m.calls.filter((c) => c.method === 'PATCH');
    ok(r.wrote === 1 && p.length === 1 && Object.keys(p[0].body!).join() === 'body', 'body だけ送る');
    ok(m.recs[0].body.includes('15分以内') && m.recs[0].body.includes('同じ文。同じ文。'), 'ほかの所は変わらない');
    const r2 = await runOps([item([OP])], cms(true), m.io);
    ok(r2.wrote === 0 && r2.skipped === 1 && r2.held === 0, '再実行は skip');
    const m3 = mk();
    const r3 = await runOps([item([OP, { field: 'sources', append: SRC }])], cms(true), m3.io);
    const p3 = m3.calls.filter((c) => c.method === 'PATCH');
    ok(r3.wrote === 1 && Object.keys(p3[0].body!).sort().join() === 'body,sources' && m3.recs[0].sources === `出典\n${SRC}`, '文と出典を一緒に');
  }
  {
    const m = mk();
    m.recs[0].revisedAt = R1;
    const r = await runOps([item([OP])], cms(true), m.io);
    ok(r.held === 1 && r.wrote === 0, '下書きの後に直されていれば HOLD');
    const r2 = await runOps([item([OP], { slug: 'nai' })], cms(true), mk().io);
    ok(r2.held === 1, '見つからない');
  }
  console.log(`[test-patch-explainer-ops] ${pass} 件 ok・${fail} 件 NG`);
  if (fail) process.exit(1);
}
main();

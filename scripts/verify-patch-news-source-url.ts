/**
 * scripts/verify-patch-news-source-url.ts — scripts/patch-news-source-url.ts の試験（microCMS は読まない・にせの fetch）
 * 使い方: npm run verify:patch-news-source-url（失敗があれば exit 1）
 */
import * as fs from 'node:fs';
import { checkItems, plan, run, type Current, type Item } from './patch-news-source-url';

export {};

const TAG = '[verify:patch-news-source-url]';
let ng = 0;
let n = 0;
function check(name: string, got: unknown, want: unknown) {
  n++;
  const a = JSON.stringify(got);
  const b = JSON.stringify(want);
  if (a !== b) {
    ng++;
    console.log(`${TAG} NG   ${name}: ${a}（期待 ${b}）`);
  }
}

const FROM = 'https://www.release.tdnet.info/inbs/140120260702586749.pdf';
const TO = 'https://www2.jpx.co.jp/disc/70630/140120260702586749.pdf';
const item: Item = { slug: 'birdman-sakaiminato-bess-unten-2026-07', from: FROM, to: TO };
const body0 = `<p>本文。</p><p>関連：<a href="${FROM}">Birdmanの適時開示（2026年7月2日）</a></p>`;
const cur0: Current = { id: 'abc123', slug: item.slug, revisedAt: '2026-08-02T03:00:00.000Z', sourceUrl: FROM, body: body0 };

// 形
check('形: 便の JSON は通る', checkItems((JSON.parse(fs.readFileSync('scripts/news-source-url-2026-12-25.json', 'utf8')) as { items: Item[] }).items), []);
check('形: 空は NG', checkItems([]).length, 1);
check('形: slug', checkItems([{ ...item, slug: 'Bad Slug' }]).length, 1);
check('形: from と to が同じ', checkItems([{ ...item, to: FROM }]).length, 1);
check('形: URL でない', checkItems([{ ...item, to: 'www2.jpx.co.jp/x.pdf' }]).length, 1);
check('形: 同じ slug が 2 回', checkItems([item, item]).length, 1);

// 何を送るか
const p0 = plan(cur0, item);
check('送る欄は sourceUrl と body だけ', p0.kind === 'patch' ? Object.keys(p0.fields).sort() : null, ['body', 'sourceUrl']);
check('本文の中の 1 か所を替える', p0.kind === 'patch' ? [p0.bodyCount, p0.fields.body] : null, [1, body0.split(FROM).join(TO)]);
check('本文のほかの所は変えない', p0.kind === 'patch' ? (p0.fields.body || '').replace(TO, FROM) : null, body0);
check('本文に from が無ければ body は送らない', (() => { const p = plan({ ...cur0, body: '<p>本文。</p>' }, item); return p.kind === 'patch' ? Object.keys(p.fields) : null; })(), ['sourceUrl']);
check('もう直っていれば飛ばす', plan({ ...cur0, sourceUrl: TO, body: body0.split(FROM).join(TO) }, item).kind, 'skip');
check('sourceUrl だけ直っていて本文に残っていれば、本文を直す', (() => { const p = plan({ ...cur0, sourceUrl: TO }, item); return p.kind === 'patch' ? p.bodyCount : null; })(), 1);
check('sourceUrl が別の値なら HOLD', plan({ ...cur0, sourceUrl: 'https://example.com/other.pdf' }, item).kind, 'hold');
check('sourceUrl が空なら HOLD', plan({ ...cur0, sourceUrl: null }, item).kind, 'hold');
check('baseRevisedAt が違えば HOLD', plan(cur0, { ...item, baseRevisedAt: '2026-01-01T00:00:00.000Z' }).kind, 'hold');
check('baseRevisedAt が同じなら送る', plan(cur0, { ...item, baseRevisedAt: '2026-08-02T03:00:00.000Z' }).kind, 'patch');

// 流れ（にせの fetch）
function fake(store: Current[]) {
  const calls: Array<{ method: string; url: string; body?: string }> = [];
  const impl = async (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => {
    const method = init?.method || 'GET';
    calls.push({ method, url, body: init?.body });
    if (method === 'PATCH') {
      const id = url.split('/').pop() as string;
      const rec = store.find((x) => x.id === id);
      if (!rec) return { ok: false, status: 404, json: async () => ({}) };
      Object.assign(rec, JSON.parse(init?.body || '{}'), { revisedAt: '2026-12-25T08:00:00.000Z' });
      return { ok: true, status: 200, json: async () => ({ id }) };
    }
    if (url.includes('?filters=')) {
      const slug = decodeURIComponent(url.split('filters=')[1].split('&')[0]).replace('slug[equals]', '');
      return { ok: true, status: 200, json: async () => ({ contents: store.filter((x) => x.slug === slug) }) };
    }
    const id = url.split('/').pop()!.split('?')[0];
    return { ok: true, status: 200, json: async () => store.find((x) => x.id === id) };
  };
  return { calls, impl };
}
async function flows() {
  const base = 'https://example.microcms.io/api/v1/news';
  const quiet = () => {};
  {
    const store = [{ ...cur0 }];
    const f = fake(store);
    const r = await run([item], { base, apiKey: 'k', apply: false }, f.impl, quiet);
    check('dry run: 書かない', [r, f.calls.filter((c) => c.method !== 'GET').length, store[0].sourceUrl], [{ wrote: 0, skipped: 0, held: 0 }, 0, FROM]);
  }
  {
    const store = [{ ...cur0 }];
    const f = fake(store);
    const r = await run([item], { base, apiKey: 'k', apply: true }, f.impl, quiet);
    const patches = f.calls.filter((c) => c.method === 'PATCH');
    check('apply: PATCH 1 回・ほかの書き込み 0', [r, patches.length, f.calls.filter((c) => !['GET', 'PATCH'].includes(c.method)).length], [{ wrote: 1, skipped: 0, held: 0 }, 1, 0]);
    check('apply: PATCH の先は記事の id', patches[0]?.url, `${base}/abc123`);
    check('apply: 送った欄', Object.keys(JSON.parse(patches[0]?.body || '{}')).sort(), ['body', 'sourceUrl']);
    check('apply: 書いた後の値', [store[0].sourceUrl, (store[0].body || '').includes(FROM), (store[0].body || '').includes(TO)], [TO, false, true]);
    const r2 = await run([item], { base, apiKey: 'k', apply: true }, f.impl, quiet);
    check('2 回目は飛ばす（冪等）', [r2, f.calls.filter((c) => c.method === 'PATCH').length], [{ wrote: 0, skipped: 1, held: 0 }, 1]);
  }
  {
    const f = fake([]);
    check('見つからなければ HOLD', await run([item], { base, apiKey: 'k', apply: true }, f.impl, quiet), { wrote: 0, skipped: 0, held: 1 });
  }
  {
    const f = fake([{ ...cur0 }, { ...cur0, id: 'dup' }]);
    const r = await run([item], { base, apiKey: 'k', apply: true }, f.impl, quiet);
    check('2 件見つかれば HOLD・書かない', [r, f.calls.filter((c) => c.method === 'PATCH').length], [{ wrote: 0, skipped: 0, held: 1 }, 0]);
  }
  if (ng > 0) {
    console.log(`${TAG} 失敗 ${ng} 件（${n} 件中）`);
    process.exit(1);
  }
  console.log(`${TAG} OK（${n} 件）`);
}
flows();

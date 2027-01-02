#!/usr/bin/env tsx
/**
 * scripts/verify-projects-pref.ts — 都道府県別の蓄電所一覧（/projects/prefecture…）の検査（県別の蓄電所一覧便・2027-01）
 *
 * 軸 1（関数・合成の値だけ・microCMS に触れない）: src/lib/projects-pref.ts の集計・題名・説明と、projects-list.ts の県のページの道。
 * 軸 2（ソース）: 2 つのページが searchParams・useSearchParams を使わない／revalidate 600／一覧除外を除く／県は prefOf で決める／
 *   リンクを置く側（/grid の 3 ページ・プロジェクトの詳細）が件数を確かめてから県のページへつなぐ／sitemap に入っている。
 * 軸 3（--html <dir>・ビルドの後に手で。例 .next/server/app）: 県のページの HTML を全部読み、
 *   h1 の件数＝表の行の数＝要約の掲載件数＝ItemList の件数、状態の見出しの件数の合計＝行の数、
 *   県の入口のページのリンクの数＝県のページの数、県ごとの件数が同じ、県のページの行の合計＋入口のページの「決まっていないもの」＝全国の一覧の行の数。
 * 使い方: npm run verify:projects-pref（軸 1・2）／npx tsx scripts/verify-projects-pref.ts --html .next/server/app（軸 1〜3）
 * 問題があれば exit 1。
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { PREFECTURES, projectsPrefPagePath } from '../src/lib/projects-list';
import {
  buildProjectsPrefDescription,
  buildProjectsPrefTitle,
  cityLine,
  cityNames,
  prefCounts,
  prefFacts,
  projectsOfPref,
  regionRows,
  sameRegionPrefs,
  statusLine,
} from '../src/lib/projects-pref';

export {};

const TAG = '[verify:projects-pref]';
let checks = 0;
const fails: string[] = [];
const eq = (msg: string, got: unknown, want: unknown) => {
  checks++;
  if (JSON.stringify(got) !== JSON.stringify(want)) fails.push(`${msg}: ${JSON.stringify(got)}（期待 ${JSON.stringify(want)}）`);
};
const ok = (msg: string, cond: boolean) => {
  checks++;
  if (!cond) fails.push(msg);
};

// ───────────── 軸 1（関数） ─────────────
function axis1(): void {
  const items = [
    { slug: 'a', name: 'A蓄電所', status: ['稼働中'], prefecture: '兵庫県', city: '朝来市', outputMw: 2, capacityMwh: 8, revisedAt: '2026-12-01T00:00:00.000Z' },
    { slug: 'b', name: 'B蓄電所', status: ['計画中'], prefecture: '兵庫県', city: '朝来市', outputMw: 0, capacityMwh: 0, revisedAt: '2026-12-20T00:00:00.000Z' },
    { slug: 'c', name: 'C蓄電所', status: ['建設中'], prefecture: ' 兵庫県 ', city: '姫路市', outputMw: 50, capacityMwh: null, revisedAt: null },
    { slug: 'd', name: 'D蓄電所', status: ['稼働中'], prefecture: '兵庫県', city: '', outputMw: 1.5, capacityMwh: 6 },
    { slug: 'e', name: 'E蓄電所', status: [], prefecture: '大阪府', city: '堺市', outputMw: 10, capacityMwh: 40 },
    { slug: 'f', name: 'F蓄電所', status: ['計画中'], prefecture: '兵庫県・大阪府', city: '', outputMw: 5, capacityMwh: 20 },
    { slug: 'g', name: 'G蓄電所', status: ['計画中'], prefecture: '', city: '', outputMw: 5, capacityMwh: 20 },
    { slug: 'h', name: 'H蓄電所', status: ['計画中'], prefecture: '関西', city: '', outputMw: 5, capacityMwh: 20 },
    { slug: 'i', name: 'I蓄電所', status: ['計画中'], prefecture: undefined, city: null, outputMw: null, capacityMwh: null },
  ];
  const hyogo = projectsOfPref(items, '兵庫県');
  eq('県の一覧（前後の空白は除く・複数県と地方名は入らない）', hyogo.map((p) => p.slug), ['a', 'b', 'c', 'd']);
  eq('県の名前でなければ空', projectsOfPref(items, '関西').length, 0);

  const { counts, unplaced } = prefCounts(items);
  eq('県ごとの件数の鍵は 47 都道府県', Object.keys(counts), [...PREFECTURES]);
  eq('兵庫県の件数', counts['兵庫県'], 4);
  eq('大阪府の件数', counts['大阪府'], 1);
  eq('掲載の無い県は 0', counts['東京都'], 0);
  eq('県が 1 つに決まらない件数', unplaced, 4);
  eq('県の件数の合計＋決まらない件数＝全件', Object.values(counts).reduce((s, n) => s + n, 0) + unplaced, items.length);

  const regions = regionRows(counts);
  eq('地方は 8 つ', regions.length, 8);
  eq('地方の県を全部足すと 47', regions.reduce((s, r) => s + r.prefs.length, 0), 47);
  eq('近畿の兵庫県の件数', regions.find((r) => r.key === 'kinki')?.prefs.find((x) => x.pref === '兵庫県')?.count, 4);
  eq('同じ地方で蓄電所のあるほかの県', sameRegionPrefs('兵庫県', counts), [{ pref: '大阪府', count: 1 }]);
  eq('同じ地方にほかの県が無い（北海道）', sameRegionPrefs('北海道', counts), []);
  eq('県の名前でなければ空', sameRegionPrefs('関西', counts), []);

  const f = prefFacts(hyogo);
  eq('件数', f.count, 4);
  eq('状態ごとの件数（表の並び）', f.statuses, [{ status: '稼働中', count: 2 }, { status: '建設中', count: 1 }, { status: '計画中', count: 1 }]);
  eq('合計出力（0 と空は数えない）', [f.totalMw, f.mwCount], [53.5, 3]);
  eq('合計容量（0 と空は数えない）', [f.totalMwh, f.mwhCount], [14, 2]);
  eq('調査中（出力が 0 か容量が 0）', f.investigating, 1);
  eq('市町村ごとの件数（多い順・空は入らない）', f.cities, [{ city: '朝来市', count: 2 }, { city: '姫路市', count: 1 }]);
  eq('いちばん新しい更新', f.latestRevised, '2026-12-20T00:00:00.000Z');
  eq('状態の 1 行', statusLine(f), '稼働中2件・建設中1件・計画中1件');
  eq('市町村の 1 行（全部）', cityLine(f, 5), '朝来市 2件・姫路市 1件');
  eq('市町村の 1 行（上から 1 つ・残りは「ほか」）', cityLine(f, 1), '朝来市 2件ほか');
  eq('市町村の名前（全部）', cityNames(f, 3), '朝来市・姫路市');
  eq('市町村の名前（上から 1 つ・残りは「など」）', cityNames(f, 1), '朝来市など');
  eq('題名', buildProjectsPrefTitle('兵庫県', f), '兵庫県の蓄電所一覧（系統用蓄電池 4件）');
  eq(
    'description',
    buildProjectsPrefDescription('兵庫県', f),
    '兵庫県の蓄電所（系統用蓄電池）4件の一覧。稼働中2件・建設中1件・計画中1件。所在地は朝来市・姫路市。出力の合計は53.5MW（3件分）。出力・容量・事業者・運転開始の時期を、公表された情報をもとに掲載しています。'
  );
  const osaka = prefFacts(projectsOfPref(items, '大阪府'));
  eq('状態が空のものは「その他」', osaka.statuses, [{ status: 'その他', count: 1 }]);
  const empty = prefFacts([]);
  eq('0 件の事実', [empty.count, empty.statuses, empty.cities, empty.latestRevised, empty.totalMw], [0, [], [], '', 0]);
  eq('市町村が無ければ空の文字', [cityLine(empty, 3), cityNames(empty, 3)], ['', '']);

  eq('県のページの道', projectsPrefPagePath('兵庫県'), `/projects/prefecture/${encodeURIComponent('兵庫県')}`);
  eq('県の名前でなければ県別の入口', projectsPrefPagePath('関西'), '/projects/prefecture');
}

// ───────────── 軸 2（ソース） ─────────────
const stripComments = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
function axis2(): void {
  const files = {
    pref: 'src/app/projects/prefecture/[prefecture]/page.tsx',
    index: 'src/app/projects/prefecture/page.tsx',
  };
  for (const [name, f] of Object.entries(files)) {
    ok(`${f} がある`, fs.existsSync(f));
    if (!fs.existsSync(f)) continue;
    const code = stripComments(fs.readFileSync(f, 'utf8'));
    ok(`${name}: searchParams を受け取らない（ページが静的でなくなる）`, !/searchParams/.test(code));
    ok(`${name}: useSearchParams を使わない（#92）`, !/useSearchParams/.test(code));
    ok(`${name}: revalidate 600`, code.includes('export const revalidate = 600;'));
    ok(`${name}: 一覧除外を除く`, code.includes('LIST_EXCLUDED_PROJECT_SLUGS.has('));
    ok(`${name}: 件数を文に焼き込まない（「N件」の数字の直書きが無い）`, !/[>「（]\s*\d+\s*件/.test(code));
  }
  const pref = stripComments(fs.readFileSync(files.pref, 'utf8'));
  ok('県のページ: 県は prefOf で決める', /prefOf\(decodeURIComponent\(/.test(pref));
  ok('県のページ: generateStaticParams は生値を返す（encodeURIComponent しない・#101）', !/generateStaticParams[\s\S]{0,600}encodeURIComponent/.test(pref));
  ok('県のページ: 0 件は notFound', /items\.length === 0\) notFound\(\)/.test(pref));
  ok('県のページ: ご案内は land・othersProject', pref.includes('<NextStepBox variant="land" othersProject />'));

  // リンクを置く側は、件数を確かめてから県のページへつなぐ
  const gridPref = stripComments(fs.readFileSync('src/app/grid/prefecture/[prefecture]/page.tsx', 'utf8'));
  eq('/grid の県のページ: 県のページへのリンクは 2 つ', (gridPref.match(/projectsPrefPagePath\(decoded\)/g) ?? []).length, 2);
  eq('/grid の県のページ: どちらも件数の条件の中', (gridPref.match(/PREF_PROJECT_COUNT\[decoded\] \? \(/g) ?? []).length, 2);
  const gridSlug = stripComments(fs.readFileSync('src/app/grid/[slug]/page.tsx', 'utf8'));
  ok('変電所の詳細: 件数の条件の中', /PREF_PROJECT_COUNT\[place\.prefecture\] \? \([\s\S]{0,400}projectsPrefPagePath\(place\.prefecture\)/.test(gridSlug));
  const gridSearch = stripComments(fs.readFileSync('src/app/grid/search/page.tsx', 'utf8'));
  ok('変電所の検索: 件数の条件の中', /x\.projects > 0 && \([\s\S]{0,120}projectsPrefPagePath\(x\.pref\)/.test(gridSearch));
  const detail = stripComments(fs.readFileSync('src/app/projects/[slug]/page.tsx', 'utf8'));
  ok('プロジェクトの詳細: 件数のある県だけ', /pref && PREF_PROJECT_COUNT\[pref\] \? projectsPrefPagePath\(pref\) : null/.test(detail));
  for (const f of ['src/app/grid/prefecture/[prefecture]/page.tsx', 'src/app/grid/[slug]/page.tsx', 'src/app/grid/search/page.tsx']) {
    ok(`${f}: 前の行き先（projectsPrefHref）が残っていない`, !/projectsPrefHref/.test(stripComments(fs.readFileSync(f, 'utf8'))));
  }

  const sitemap = stripComments(fs.readFileSync('src/app/sitemap.ts', 'utf8'));
  ok('sitemap: 県別の入口', sitemap.includes('${siteConfig.url}/projects/prefecture`'));
  ok('sitemap: 県のページ（一覧除外を除く・prefOf）', /isListExcludedProject\(p\.slug\)\) continue;\s*const pref = prefOf\(p\.prefecture\);/.test(sitemap) && sitemap.includes('...projectPrefUrls,'));

  const list = stripComments(fs.readFileSync('src/app/projects/page.tsx', 'utf8'));
  ok('/projects: 都道府県から探すの段', list.includes('data-projects-pref-links') && list.includes('projectsPrefPagePath(x.pref)'));
}

// ───────────── 軸 3（--html） ─────────────
function axis3(dir: string): void {
  const prefDir = path.join(dir, 'projects', 'prefecture');
  const indexFile = path.join(dir, 'projects', 'prefecture.html');
  ok(`${indexFile} がある`, fs.existsSync(indexFile));
  ok(`${prefDir} がある`, fs.existsSync(prefDir));
  if (!fs.existsSync(indexFile) || !fs.existsSync(prefDir)) return;
  // React は隣り合う文字の間に <!-- --> を入れるので、読む前に除く
  const read = (f: string) => fs.readFileSync(f, 'utf8').replace(/<!-- -->/g, '');
  const dec = (s: string) => {
    try {
      return decodeURIComponent(s);
    } catch {
      return s;
    }
  };
  const pages = fs.readdirSync(prefDir).filter((f) => f.endsWith('.html'));
  const perPref: Record<string, number> = {};
  let rowsTotal = 0;
  for (const file of pages) {
    const pref = dec(file.replace(/\.html$/, ''));
    const html = read(path.join(prefDir, file));
    ok(`${pref}: 47 都道府県の名前`, (PREFECTURES as readonly string[]).includes(pref));
    const h1 = html.match(/<h1[^>]*>([^<]*)の蓄電所一覧（(\d+)件）<\/h1>/);
    ok(`${pref}: h1 が読める`, !!h1);
    if (!h1) continue;
    eq(`${pref}: h1 の県`, h1[1], pref);
    const n = Number(h1[2]);
    const trs = (html.match(/<tr data-slug="/g) ?? []).length;
    eq(`${pref}: h1 の件数＝表の行の数`, n, trs);
    ok(`${pref}: 1 件以上`, n > 0);
    const heads = [...html.matchAll(/<h2 class="subsidy-status-title[^"]*">([^<（]+)（(\d+)件）<\/h2>/g)].map((m) => Number(m[2]));
    eq(`${pref}: 状態の見出しの件数の合計＝行の数`, heads.reduce((s, x) => s + x, 0), trs);
    const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => {
      try {
        return JSON.parse(m[1]) as { '@type'?: string; numberOfItems?: number; itemListElement?: unknown[] };
      } catch {
        return {};
      }
    });
    const list = ld.find((x) => x['@type'] === 'ItemList');
    eq(`${pref}: ItemList の件数`, [list?.numberOfItems, list?.itemListElement?.length], [n, n]);
    ok(`${pref}: パンくずの JSON-LD`, ld.some((x) => x['@type'] === 'BreadcrumbList'));
    ok(`${pref}: title に県と件数`, new RegExp(`<title>${pref}の蓄電所一覧（系統用蓄電池 ${n}件）`).test(html));
    ok(`${pref}: canonical`, html.includes(`/projects/prefecture/${encodeURIComponent(pref)}"`));
    ok(`${pref}: 運営元からのご案内（land）が 1 つ`, (html.match(/data-next-step-box="land"/g) ?? []).length === 1);
    ok(`${pref}: 需給調整市場の資料の数値の語が無い`, !/円\/ΔkW|ΔkW・h|約定単価|上限価格/.test(html.replace(/<script[\s\S]*?<\/script>/g, '')));
    const box = html.match(/<dt>掲載件数<\/dt><dd>(\d+)件<\/dd>/);
    eq(`${pref}: 要約の掲載件数＝行の数`, box ? Number(box[1]) : null, trs);
    perPref[pref] = n;
    rowsTotal += n;
  }
  ok('県のページが 1 つ以上', pages.length > 0);

  const index = read(indexFile);
  const links = [...index.matchAll(/<a[^>]*class="grid-prefecture-link"[^>]*href="\/projects\/prefecture\/([^"]+)"[^>]*>[\s\S]*?<span class="grid-prefecture-count">(\d+) 件<\/span>/g)].map((m) => ({ pref: dec(m[1]), n: Number(m[2]) }));
  const links2 = links.length > 0 ? links : [...index.matchAll(/href="\/projects\/prefecture\/([^"]+)"[^>]*class="grid-prefecture-link"[^>]*>[\s\S]*?<span class="grid-prefecture-count">(\d+) 件<\/span>/g)].map((m) => ({ pref: dec(m[1]), n: Number(m[2]) }));
  eq('入口のページのリンクの数＝県のページの数', links2.length, pages.length);
  eq('入口のページの県ごとの件数＝県のページの件数', Object.fromEntries(links2.map((l) => [l.pref, l.n]).sort()), Object.fromEntries(Object.entries(perPref).sort()));
  const empties = (index.match(/data-pref-empty="/g) ?? []).length;
  eq('リンクのある県＋掲載なしの県＝47', links2.length + empties, 47);
  const all = index.match(/data-projects-pref-index="(\d+)"/);
  const un = index.match(/決まっていないもの（(\d+)件）/);
  ok('入口のページ: 全件の数が読める', !!all);
  if (all) eq('県のページの行の合計＋決まっていないもの＝全件', rowsTotal + (un ? Number(un[1]) : 0), Number(all[1]));
  const listFile = path.join(dir, 'projects.html');
  if (all && fs.existsSync(listFile)) {
    const total = read(listFile).match(/data-list-total="(\d+)"/);
    if (total) eq('入口のページの全件＝全国の一覧の掲載件数', Number(all[1]), Number(total[1]));
    const listLinks = [...read(listFile).matchAll(/href="\/projects\/prefecture\/(%[^"]+)"/g)].map((m) => dec(m[1]));
    eq('全国の一覧の「都道府県から探す」の県＝県のページ', [...new Set(listLinks)].sort(), Object.keys(perPref).sort());
  }
  console.log(`${TAG} 軸 3: 県のページ ${pages.length}・行の合計 ${rowsTotal}・決まっていないもの ${un ? un[1] : 0}・全件 ${all ? all[1] : '?'}`);
}

const args = process.argv.slice(2);
const htmlIdx = args.indexOf('--html');
axis1();
axis2();
if (htmlIdx >= 0 && args[htmlIdx + 1]) axis3(args[htmlIdx + 1]);
if (fails.length > 0) {
  for (const f of fails) console.log(`${TAG} NG   ${f}`);
  console.log(`${TAG} NG ${fails.length} 件（検査 ${checks}）`);
  process.exit(1);
}
console.log(`${TAG} ok（検査 ${checks}・軸 1・2${htmlIdx >= 0 ? '・3' : ''}）`);

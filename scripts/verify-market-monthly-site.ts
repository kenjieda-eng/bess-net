#!/usr/bin/env tsx
/**
 * scripts/verify-market-monthly-site.ts — 月報の「当サイトの一覧から」の節の検査（月報便その2・2026-12-07・prebuild）
 *
 * 1. 合成の値で: 運転開始の月の読み方（月まで書いていないものは数えない）・JST の日・「稼働中だけ」・一覧に加えた数と内訳・
 *    制度の日付と並び・補助金（次の月の締切だけ・随時と期日なしは入れない・原文の締切）が、手で数えた値と同じ。
 *    補助金の状態（市場のページの直しの便・2026-12-08）: 呼ぶ側が入れた状態をそのまま持つ・「受付終了」「採択結果公表」を受付を終えたものとする。
 *    状態の決め方は補助金カレンダーと同じ（displaySubsidyStatus）: 締切が過ぎたものは受付終了・期日なしは空。
 * 2. 生成物（src/lib/generated/market-monthly-site.json）: 月の鍵が月報の号（market-monthly.json）と同じ・
 *    中身が決まりどおり（monthSiteProblems が 0）・一覧から外した蓄電所（LIST_EXCLUDED_PROJECT_SLUGS）と制度（events-excluded）が入っていない。
 * 3. 状態の並びが projects-list.ts と同じ。ブラウザの部品（'use client'）が market-monthly-site を import していない。
 *
 * microCMS・ネットには出ない（生成物を作り直しはしない＝作るのは build:market-monthly-site）。問題があれば exit 1。
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { SITE_STATUS_ORDER, buildMonthSite, codMonth, isClosedSubsidyStatus, jstDayOf, monthSiteProblems, type MarketMonthlySiteFile } from '../src/lib/market-monthly-site';
import { displaySubsidyStatus } from '../src/lib/subsidies-meta';
import { STATUS_ORDER } from '../src/lib/projects-list';
import { LIST_EXCLUDED_PROJECT_SLUGS } from '../src/lib/projects-excluded';
import { EVENTS_EXCLUDED_SLUGS } from '../src/lib/events-excluded';
export {};

const TAG = '[verify:market-monthly-site]';
const problems: string[] = [];
const eq = (label: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) problems.push(`${label}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`);
};

// 1. 合成の値
eq(
  '運転開始の月',
  ['2026-11-20', '2026年11月20日（予定）', '2026年11月', '2026年1月下旬', '２０２６年１１月', '2026年度', '2026年', '2026年下期', '2026年夏頃', '2026年度下期', '', null].map((c) => codMonth(c)),
  ['2026-11', '2026-11', '2026-11', '2026-01', '2026-11', null, null, null, null, null, null, null],
);
eq('JST の日（UTC の 15 時は次の日）', [jstDayOf('2026-10-31T15:00:00.000Z'), jstDayOf('2026-11-30T14:59:59.000Z'), jstDayOf('2026-11-30T15:00:00.000Z'), jstDayOf('2026-11-05'), jstDayOf(''), jstDayOf('x')], ['2026-11-01', '2026-11-30', '2026-12-01', '2026-11-05', null, null]);
{
  const P = (slug: string, status: string, cod: string, publishedAt: string, mw: number | null = 2) => ({ slug, name: slug, status: status ? [status] : [], prefecture: '県', city: '市', outputMw: mw, capacityMwh: 8, operator: '', cod, publishedAt });
  const s = buildMonthSite(
    {
      projects: [
        P('b', '稼働中', '2026-11-20', '2026-11-25T03:00:00.000Z', 1.5),
        P('a', '稼働中', '2026年11月4日', '2026-10-31T15:00:00.000Z', 0), // 出力 0＝調査中（合計に入れない）。公開は JST の 11/1
        P('c', '稼働中', '2026年11月', '2026-09-01T00:00:00.000Z', null), // 日が無い → 後ろ
        P('d', '計画中', '2026年11月（予定）', '2026-11-30T14:59:59.000Z'), // 稼働中でない → 運転開始に数えない
        P('e', '稼働中', '2026年度', '2026-11-30T15:00:00.000Z'), // 月まで書いていない → 数えない。公開は JST の 12/1
        P('f', '稼働中', '2026-10-31', '2026-11-10T00:00:00.000Z'),
        P('g', '', '', '2026-11-11T00:00:00.000Z'), // 状態なし → 「その他」
        P('h', '建設中', '', '2026-11-12T00:00:00.000Z'),
      ],
      events: [
        { slug: 'e2', title: 'い', eventDate: '2026-11-04T15:00:00.000Z', issuer: 'OCCTO', sourceUrl: 'https://www.occto.or.jp/' }, // JST 11/5
        { slug: 'e1', title: 'あ', eventDate: '2026-10-31T15:00:00.000Z', issuer: '経産省', sourceUrl: '' }, // JST 11/1
        { slug: 'e3', title: 'う', eventDate: '2026-11-30T15:00:00.000Z' }, // JST 12/1 → 入らない
        { slug: 'e4', title: 'え', eventDate: '2026-10-30T15:00:00.000Z' }, // JST 10/31 → 入らない
      ],
      subsidies: [
        { slug: 's2', name: 'ろ', organization: '県', deadline_raw: '2026年12月25日', deadline_iso: '2026-12-25', displayStatus: '受付終了' },
        { slug: 's1', name: 'い', organization: '市', deadline_raw: '2026年12月上旬', deadline_iso: '2026-12-10', displayStatus: '公募中' },
        { slug: 's3', name: 'は', deadline_raw: '随時', deadline_iso: '2026-12-01', is_rolling: true },
        { slug: 's4', name: 'に', deadline_raw: '', deadline_iso: '2026-12-02', no_schedule: true },
        { slug: 's5', name: 'ほ', deadline_raw: '2026年11月30日', deadline_iso: '2026-11-30' },
        { slug: 's6', name: 'へ', deadline_raw: '2027年1月5日', deadline_iso: '2027-01-05' },
        { slug: 's7', name: 'と', deadline_raw: '未定' },
      ],
    },
    '2026-11',
  );
  eq('合成: 制度（JST の日・日付の順）', s.events.map((e) => [e.date, e.slug, e.issuer, e.sourceUrl]), [['2026-11-01', 'e1', '経産省', ''], ['2026-11-05', 'e2', 'OCCTO', 'https://www.occto.or.jp/']]);
  eq('合成: 運転開始（稼働中だけ・月まで書いてあるものだけ・日の順）', s.started.map((p) => [p.slug, p.cod]), [['a', '2026年11月4日'], ['b', '2026-11-20'], ['c', '2026年11月']]);
  eq('合成: 出力の合計（0 と空は入れない）', [s.startedMw, s.startedMwCount], [1.5, 1]);
  eq('合成: 一覧に加えた数と内訳（JST の日・状態の並び）', s.added, { total: 6, byStatus: [{ status: '稼働中', count: 3 }, { status: '建設中', count: 1 }, { status: '計画中', count: 1 }, { status: 'その他', count: 1 }] });
  eq('合成: 補助金（次の月の締切だけ・随時と期日なしは入れない・原文の締切）', [s.subsidyMonth, s.subsidies.map((x) => [x.slug, x.deadline])], ['2026-12', [['s1', '2026年12月上旬'], ['s2', '2026年12月25日']]]);
  eq('合成: 補助金の状態（呼ぶ側が入れた状態をそのまま持つ）', s.subsidies.map((x) => [x.slug, x.status]), [['s1', '公募中'], ['s2', '受付終了']]);
  eq('合成: 受付を終えた状態', ['公募中', '受付終了', '採択結果公表', '公募予定', '', 'その他'].map(isClosedSubsidyStatus), [false, true, true, false, false, false]);
  eq(
    '合成: 状態の決め方は補助金カレンダーと同じ（締切が過ぎたら受付終了・生の受付終了はそのまま・期日なしは空）',
    [
      displaySubsidyStatus({ status: ['公募中'], deadline_iso: '2026-12-04' }, '2026-12-08'),
      displaySubsidyStatus({ status: ['受付終了'], deadline_iso: '2026-12-25' }, '2026-12-08'),
      displaySubsidyStatus({ status: ['公募中'], deadline_iso: '2026-12-25' }, '2026-12-08'),
      displaySubsidyStatus({ status: ['公募中'], deadline_iso: '2026-12-25', no_schedule: true }, '2026-12-08'),
    ],
    ['受付終了', '受付終了', '公募中', ''],
  );
  eq('合成: 決まりどおりなら 0', monthSiteProblems(s, '2026-11'), []);
  const broken = JSON.parse(JSON.stringify(s)) as typeof s;
  broken.added.total = 9;
  broken.started[0].cod = '2026-10-01';
  broken.subsidies[0].deadlineIso = '2027-01-01';
  eq('合成: 決まりに合わないものを見つける', monthSiteProblems(broken, '2026-11').length, 3);
  eq('合成: 12 月号の補助金は次の年の 1 月', buildMonthSite({ projects: [], events: [], subsidies: [{ slug: 's6', name: 'へ', deadline_raw: '2027年1月5日', deadline_iso: '2027-01-05' }] }, '2026-12').subsidies.length, 1);
}

// 3. 状態の並び
eq('状態の並びが projects-list と同じ', [...SITE_STATUS_ORDER], [...STATUS_ORDER]);

// 2. 生成物
const GEN = path.join(process.cwd(), 'src', 'lib', 'generated');
const monthly = JSON.parse(fs.readFileSync(path.join(GEN, 'market-monthly.json'), 'utf8')) as { months: string[] };
const site = JSON.parse(fs.readFileSync(path.join(GEN, 'market-monthly-site.json'), 'utf8')) as MarketMonthlySiteFile;
if (!/^\d{4}-\d{2}-\d{2}$/.test(site.run_date ?? '')) problems.push('生成物: 集計した日（run_date）が無い');
if (!(site.counts?.projects > 0) || !(site.counts?.events > 0)) problems.push(`生成物: 読んだ件数が 0（蓄電所 ${site.counts?.projects}・制度 ${site.counts?.events}）`);
eq('生成物: 月の鍵が月報の号と同じ', Object.keys(site.months ?? {}).sort(), [...monthly.months].sort());
for (const m of monthly.months) {
  const s = site.months?.[m];
  if (!s) continue;
  for (const p of monthSiteProblems(s, m)) problems.push(`${m}: ${p}`);
  for (const p of s.started) if (LIST_EXCLUDED_PROJECT_SLUGS.has(p.slug)) problems.push(`${m}: 一覧から外した蓄電所が入っている（${p.slug}）`);
  for (const e of s.events) if (EVENTS_EXCLUDED_SLUGS.has(e.slug)) problems.push(`${m}: 表示から外した制度の出来事が入っている（${e.slug}）`);
}

const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? walk(path.join(d, x.name)) : /\.(tsx?|jsx?)$/.test(x.name) ? [path.join(d, x.name)] : []));
for (const f of [...walk('src/components'), ...walk('src/app')]) {
  const t = fs.readFileSync(f, 'utf8');
  if (/^['"]use client['"]/m.test(t) && /from ['"][^'"]*market-monthly-site['"]/.test(t)) problems.push(`${f}: ブラウザの部品が market-monthly-site を import している`);
}

const latest = monthly.months[0] ? site.months?.[monthly.months[0]] : null;
console.log(`${TAG} 号 ${monthly.months.length} 本・集計した日 ${site.run_date}` + (latest ? `・最新号 ${latest.month}: 制度 ${latest.events.length}／運転開始 ${latest.started.length}／加えた ${latest.added.total}／補助金 ${latest.subsidies.length}` : ''));
if (problems.length) {
  console.error(`${TAG} NG ${problems.length}`);
  for (const p of problems.slice(0, 30)) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`${TAG} ok   運転開始の月の読み方・JST の日・稼働中だけ・加えた数と内訳・補助金は次の月の締切だけ・生成物の月は号と同じ・中身は決まりどおり・外した蓄電所と出来事は入っていない`);

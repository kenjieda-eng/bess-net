#!/usr/bin/env tsx
/**
 * scripts/metrics/fetch-search-metrics.ts — サーチコンソール・GA4・Bing Webmaster の数字を、読むだけの API で取って保存する（PC で動かす）
 *
 * 便: 計測の自動取得便（_QUEUE.md 146 行・2026-11-29）。サイトのページ・ビルドとは関係しない（prebuild からは呼ばない）。
 *
 * ★読むだけ: Google はスコープ webmasters.readonly と analytics.readonly だけ。書く API（サイトマップの送信など）は呼ばない。
 *   Bing は公式の JSON の API の GetPageStats・GetQueryStats だけ。
 * ★鍵の扱い: サービスアカウントの鍵（JSON）と Bing の API キーは、画面にもログにも出力のファイルにも出さない。
 *   読むのは環境変数から（リポの .env.local・gitignore 済み）:
 *     GSC_GA4_SA_KEY_FILE    サービスアカウントの鍵のファイルのパス（リポの外）
 *     GA4_PROPERTY_ID        GA4 のプロパティ ID（数字）
 *     GSC_SITE_URL           サーチコンソールのプロパティ（sc-domain:bess-net.jp か https://bess-net.jp/）
 *     BING_WEBMASTER_API_KEY Bing Webmaster の API キー
 *     BING_SITE_URL          Bing に登録したサイト（省略時 https://bess-net.jp/）
 *     METRICS_OUT_DIR        出力の置き場所（省略時 OneDrive の 蓄電所ネット/02_計画・運営/計測_自動取得）。リポの中は不可
 * ★出力はリポに入れない: <METRICS_OUT_DIR>/<取得日 JST>/<from>_<to>/ に CSV（UTF-8・BOM つき）と JSON、summary.json。
 *   --compare のときは、直前の同じ長さの期間を prev_<from>_<to>/ に。
 * ★失敗したら、その取り先は止めて summary.json の errors に書く（ほかの方法で取りに行かない）。
 *
 * 公式のドキュメント:
 *   GSC  searchAnalytics.query  https://developers.google.com/webmaster-tools/v1/searchanalytics/query
 *   GA4  properties.runReport   https://developers.google.com/analytics/devguides/reporting/data/v1/rest/v1beta/properties/runReport
 *   GA4  ディメンションと指標  https://developers.google.com/analytics/devguides/reporting/data/v1/api-schema
 *   Bing GetPageStats／GetQueryStats  https://learn.microsoft.com/en-us/dotnet/api/microsoft.bing.webmaster.api.interfaces.iwebmasterapi
 *   認証 google-auth-library（Node.js・公式）  https://github.com/googleapis/google-cloud-node-core/tree/main/packages/google-auth-library-nodejs
 *
 * 実行: set -a && . ./.env.local && set +a && npx tsx scripts/metrics/fetch-search-metrics.ts --from 2026-10-31 --to 2026-11-26 [--compare] [--only=gsc,ga4,bing] [--query-contains=変電所 …]
 *
 * --query-contains=<語>（何度でも・2026-12-01・_QUEUE.md 149 行）: 指定があるときだけ、GSC の「ページ＋検索語」を
 *   検索語に <語> を含むものに絞って全部取る（行の上限 25,000 ごとに分けて最後まで・1 秒あけ）。出力 gsc-page-query-contains-<語>.csv／.json。
 *   summary の gsc.query_contains[<語>] に、行数と、絞った条件での合計（ディメンションなし＝ページ×検索語の足し算ではない）を書く。
 *   上位 1,000 行（gsc-page-query）では拾い切れない語の集計のため。指定が無ければ今までと同じ動き。
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { JWT } from 'google-auth-library';
export {};

const arg = (k: string): string | undefined => {
  const i = process.argv.indexOf(`--${k}`);
  if (i >= 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--')) return process.argv[i + 1];
  return process.argv.find((x) => x.startsWith(`--${k}=`))?.slice(k.length + 3);
};
const FROM = arg('from');
const TO = arg('to');
const COMPARE = process.argv.includes('--compare');
const ONLY = new Set((arg('only') ?? 'gsc,ga4,bing').split(',').filter(Boolean));
// --query-contains は何度でも指定できる（--query-contains=語 と --query-contains 語 の両方）
const QUERY_CONTAINS = [...new Set(process.argv.flatMap((x, i, a) => {
  if (x.startsWith('--query-contains=')) return [x.slice('--query-contains='.length)];
  if (x === '--query-contains' && a[i + 1] && !a[i + 1].startsWith('--')) return [a[i + 1]];
  return [];
}).map((s) => s.trim()).filter(Boolean))];
const ISO = /^\d{4}-\d{2}-\d{2}$/;
if (!FROM || !TO || !ISO.test(FROM) || !ISO.test(TO) || FROM > TO) {
  console.error('使い方: --from YYYY-MM-DD --to YYYY-MM-DD [--compare] [--only=gsc,ga4,bing]');
  process.exit(1);
}

const REPO = path.resolve(process.cwd()); // リポの直下で動かす前提（ほかの scripts と同じ）
const OUT_BASE = process.env.METRICS_OUT_DIR || 'C:/Users/kenji/OneDrive/デスクトップ/AI2026/蓄電所ネット/02_計画・運営/計測_自動取得';
if (path.resolve(OUT_BASE).toLowerCase().startsWith(REPO.toLowerCase())) {
  console.error('METRICS_OUT_DIR がリポの中です。出力はリポの外に置いてください。');
  process.exit(1);
}
const KEY_FILE = process.env.GSC_GA4_SA_KEY_FILE ?? '';
const GA4_PROPERTY = process.env.GA4_PROPERTY_ID ?? '';
const GSC_SITE = process.env.GSC_SITE_URL ?? '';
const BING_KEY = process.env.BING_WEBMASTER_API_KEY ?? '';
const BING_SITE = process.env.BING_SITE_URL || 'https://bess-net.jp/';
const SCOPES = ['https://www.googleapis.com/auth/webmasters.readonly', 'https://www.googleapis.com/auth/analytics.readonly'];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const todayJst = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const addDays = (iso: string, d: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + d * 86400e3).toISOString().slice(0, 10);
const days = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400e3) + 1;

/** エラーの文から鍵・API キー・メールアドレスを消す（ログに出さない） */
function redact(s: string): string {
  let t = String(s);
  if (BING_KEY) t = t.split(BING_KEY).join('<apikey>');
  t = t.replace(/apikey=[^&\s"']+/gi, 'apikey=<apikey>');
  t = t.replace(/-----BEGIN [A-Z ]+-----[\s\S]*?-----END [A-Z ]+-----/g, '<private key>');
  t = t.replace(/[\w.+-]+@[\w-]+\.iam\.gserviceaccount\.com/g, '<service account>');
  return t.slice(0, 500);
}

function csv(rows: Record<string, unknown>[], cols: string[]): string {
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '\ufeff' + [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n') + '\n';
}
function save(dir: string, name: string, rows: Record<string, unknown>[], cols: string[]): void {
  fs.writeFileSync(path.join(dir, `${name}.json`), JSON.stringify(rows, null, 1));
  fs.writeFileSync(path.join(dir, `${name}.csv`), csv(rows, cols));
}

type Period = { from: string; to: string };
type Summary = Record<string, unknown>;

// ---------------------------------------------------------------- Google（GSC・GA4）
let googleClient: JWT | null = null;
async function google() {
  if (!googleClient) {
    if (!KEY_FILE || !fs.existsSync(KEY_FILE)) throw new Error('GSC_GA4_SA_KEY_FILE が無いか、そのパスにファイルが無い');
    // GoogleAuth に keyFile・credentials を渡す書き方は google-auth-library 11 で非推奨（外から来た種類の分からない鍵を読み込むおそれ）。
    // 推奨どおり認証のオブジェクト（JWT＝サービスアカウント）を直接作る。鍵を読んで、サービスアカウントの鍵であることを確かめてから、
    // 要る 2 つだけを渡す（中身はどこにも出さない）
    const k = JSON.parse(fs.readFileSync(KEY_FILE, 'utf8')) as { type?: string; client_email?: string; private_key?: string };
    if (k.type !== 'service_account' || !k.client_email || !k.private_key) throw new Error('鍵のファイルがサービスアカウントの鍵（type service_account）ではない');
    googleClient = new JWT({ email: k.client_email, key: k.private_key, scopes: SCOPES });
  }
  return googleClient;
}
async function gpost<T>(url: string, data: unknown): Promise<T> {
  const c = await google();
  const r = await c.request<T>({ url, method: 'POST', data });
  return r.data;
}

type GscRow = { keys?: string[]; clicks: number; impressions: number; ctr: number; position: number };
async function fetchGsc(p: Period, dir: string): Promise<Summary> {
  if (!GSC_SITE) throw new Error('GSC_SITE_URL が無い');
  const url = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(GSC_SITE)}/searchAnalytics/query`;
  const base = { startDate: p.from, endDate: p.to, type: 'web' };
  let calls = 0;
  // (1) 全体の合計（ディメンションなし）
  const tot = await gpost<{ rows?: GscRow[] }>(url, { ...base });
  calls++;
  const t = tot.rows?.[0] ?? { clicks: 0, impressions: 0, ctr: 0, position: 0 };
  await sleep(1000);
  // (2) ページ別（行の上限 25,000 ごとに分けて全部）
  const pages: Record<string, unknown>[] = [];
  for (let start = 0; ; start += 25000) {
    const r = await gpost<{ rows?: GscRow[] }>(url, { ...base, dimensions: ['page'], rowLimit: 25000, startRow: start });
    calls++;
    for (const x of r.rows ?? []) pages.push({ page: x.keys?.[0], clicks: x.clicks, impressions: x.impressions, ctr: x.ctr, position: x.position });
    await sleep(1000);
    if (!r.rows || r.rows.length < 25000) break;
  }
  save(dir, 'gsc-page', pages, ['page', 'clicks', 'impressions', 'ctr', 'position']);
  // (3) ページ＋クエリの上位 1,000 行
  const r3 = await gpost<{ rows?: GscRow[] }>(url, { ...base, dimensions: ['page', 'query'], rowLimit: 1000 });
  calls++;
  const pq = (r3.rows ?? []).map((x) => ({ page: x.keys?.[0], query: x.keys?.[1], clicks: x.clicks, impressions: x.impressions, ctr: x.ctr, position: x.position }));
  save(dir, 'gsc-page-query', pq, ['page', 'query', 'clicks', 'impressions', 'ctr', 'position']);
  // (4) --query-contains: 検索語に <語> を含むものだけの「ページ＋検索語」を全部（2026-12-01・149 行）
  const queryContains: Record<string, unknown> = {};
  for (const term of QUERY_CONTAINS) {
    await sleep(1000);
    const dimensionFilterGroups = [{ filters: [{ dimension: 'query', operator: 'contains', expression: term }] }];
    const ct = await gpost<{ rows?: GscRow[] }>(url, { ...base, dimensionFilterGroups });
    calls++;
    const tt = ct.rows?.[0] ?? { clicks: 0, impressions: 0, ctr: 0, position: 0 };
    const rows: Record<string, unknown>[] = [];
    for (let start = 0; ; start += 25000) {
      await sleep(1000);
      const r = await gpost<{ rows?: GscRow[] }>(url, { ...base, dimensions: ['page', 'query'], dimensionFilterGroups, rowLimit: 25000, startRow: start });
      calls++;
      for (const x of r.rows ?? []) rows.push({ page: x.keys?.[0], query: x.keys?.[1], clicks: x.clicks, impressions: x.impressions, ctr: x.ctr, position: x.position });
      if (!r.rows || r.rows.length < 25000) break;
    }
    save(dir, `gsc-page-query-contains-${term.replace(/[\\/:*?"<>|\s]/g, '_')}`, rows, ['page', 'query', 'clicks', 'impressions', 'ctr', 'position']);
    queryContains[term] = { rows: rows.length, clicks: tt.clicks, impressions: tt.impressions, ctr: tt.ctr, position: tt.position };
  }
  return {
    ok: true, calls, rows_page: pages.length, rows_page_query: pq.length, clicks: t.clicks, impressions: t.impressions, ctr: t.ctr, position: t.position,
    ...(QUERY_CONTAINS.length ? { query_contains: queryContains } : {}),
  };
}

type Ga4Resp = { rows?: { dimensionValues?: { value: string }[]; metricValues?: { value: string }[] }[]; rowCount?: number; totals?: { metricValues?: { value: string }[] }[] };
async function ga4All(body: Record<string, unknown>, dims: string[], mets: string[], limit = 100000): Promise<{ rows: Record<string, unknown>[]; calls: number; totals?: Record<string, number> }> {
  if (!/^\d+$/.test(GA4_PROPERTY)) throw new Error('GA4_PROPERTY_ID が数字でない');
  const url = `https://analyticsdata.googleapis.com/v1beta/properties/${GA4_PROPERTY}:runReport`;
  const rows: Record<string, unknown>[] = [];
  let calls = 0;
  let totals: Record<string, number> | undefined;
  for (let offset = 0; ; offset += limit) {
    const r = await gpost<Ga4Resp>(url, { ...body, dimensions: dims.map((name) => ({ name })), metrics: mets.map((name) => ({ name })), limit, offset });
    calls++;
    for (const x of r.rows ?? []) {
      const o: Record<string, unknown> = {};
      dims.forEach((d, i) => { o[d] = x.dimensionValues?.[i]?.value; });
      mets.forEach((m, i) => { o[m] = Number(x.metricValues?.[i]?.value ?? 0); });
      rows.push(o);
    }
    if (r.totals?.[0] && !totals) totals = Object.fromEntries(mets.map((m, i) => [m, Number(r.totals?.[0]?.metricValues?.[i]?.value ?? 0)]));
    await sleep(300);
    if (!r.rows || rows.length >= (r.rowCount ?? 0) || r.rows.length < limit) break;
  }
  return { rows, calls, totals };
}
async function fetchGa4(p: Period, dir: string): Promise<Summary> {
  const dateRanges = [{ startDate: p.from, endDate: p.to }];
  // (1) トラフィック獲得（チャネル × セッションの手動参照元）
  const chMets = ['sessions', 'totalUsers', 'engagedSessions', 'engagementRate', 'userEngagementDuration'];
  const ch = await ga4All({ dateRanges, metricAggregations: ['TOTAL'] }, ['sessionDefaultChannelGroup', 'sessionManualSource'], chMets, 10000);
  save(dir, 'ga4-acquisition', ch.rows, ['sessionDefaultChannelGroup', 'sessionManualSource', ...chMets]);
  // (2) ページ別の表示回数
  const pg = await ga4All({ dateRanges, metricAggregations: ['TOTAL'] }, ['pagePath'], ['screenPageViews', 'totalUsers']);
  save(dir, 'ga4-pages', pg.rows, ['pagePath', 'screenPageViews', 'totalUsers']);
  // (3) /projects は「?」の付かない URL だけを数えた値も出す（11/22 の決まり A）
  const pj = await ga4All(
    { dateRanges, dimensionFilter: { filter: { fieldName: 'pagePathPlusQueryString', stringFilter: { matchType: 'BEGINS_WITH', value: '/projects' } } } },
    ['pagePathPlusQueryString'], ['screenPageViews'],
  );
  const onlyList = pj.rows.filter((r) => r.pagePathPlusQueryString === '/projects' || String(r.pagePathPlusQueryString).startsWith('/projects?'));
  const projects = {
    views_no_query: onlyList.filter((r) => r.pagePathPlusQueryString === '/projects').reduce((s, r) => s + Number(r.screenPageViews), 0),
    views_with_query: onlyList.filter((r) => String(r.pagePathPlusQueryString).startsWith('/projects?')).reduce((s, r) => s + Number(r.screenPageViews), 0),
    views_pagePath_projects: Number(pg.rows.find((r) => r.pagePath === '/projects')?.screenPageViews ?? 0),
  };
  save(dir, 'ga4-projects-list', onlyList, ['pagePathPlusQueryString', 'screenPageViews']);
  fs.writeFileSync(path.join(dir, 'ga4-projects-list-summary.json'), JSON.stringify(projects, null, 1));
  return {
    ok: true, calls: ch.calls + pg.calls + pj.calls,
    rows_acquisition: ch.rows.length, rows_pages: pg.rows.length,
    sessions: ch.totals?.sessions, totalUsers: ch.totals?.totalUsers, engagedSessions: ch.totals?.engagedSessions,
    screenPageViews: pg.totals?.screenPageViews,
    projects_list: projects,
  };
}

// ---------------------------------------------------------------- Bing
type BingRow = Record<string, unknown> & { Date?: string; Clicks?: number; Impressions?: number };
const bingDate = (d: unknown): string | null => {
  const m = /\/Date\((-?\d+)([+-]\d{4})?\)\//.exec(String(d ?? ''));
  return m ? new Date(Number(m[1]) + 9 * 3600e3).toISOString().slice(0, 10) : null; // JST の日付
};
async function bingGet(method: string): Promise<BingRow[]> {
  if (!BING_KEY) throw new Error('BING_WEBMASTER_API_KEY が無い');
  const url = `https://ssl.bing.com/webmaster/api.svc/json/${method}?siteUrl=${encodeURIComponent(BING_SITE)}&apikey=${encodeURIComponent(BING_KEY)}`;
  const r = await fetch(url, { headers: { Accept: 'application/json' } });
  const text = await r.text();
  if (!r.ok) throw new Error(`Bing ${method} HTTP ${r.status}: ${redact(text)}`);
  const j = JSON.parse(text) as { d?: BingRow[] };
  return Array.isArray(j.d) ? j.d : [];
}
let bingCache: { page: BingRow[]; query: BingRow[] } | null = null;
async function fetchBing(p: Period, dir: string): Promise<Summary> {
  if (!bingCache) {
    const page = await bingGet('GetPageStats');
    await sleep(1000);
    const query = await bingGet('GetQueryStats');
    bingCache = { page, query };
  }
  // API は期間を受け取らない（返る期間は API の決まりのまま）。日付（週の区切り）が期間に入る行だけを数える。全行は raw に残す
  const conv = (rows: BingRow[], keyName: string) => rows.map((r) => ({ [keyName]: r.Query, date: bingDate(r.Date), clicks: r.Clicks, impressions: r.Impressions, avgClickPosition: r.AvgClickPosition, avgImpressionPosition: r.AvgImpressionPosition }));
  const pageAll = conv(bingCache.page, 'page');
  const queryAll = conv(bingCache.query, 'query');
  const inP = (r: { date: string | null }) => !!r.date && r.date >= p.from && r.date <= p.to;
  const pageIn = pageAll.filter(inP);
  const queryIn = queryAll.filter(inP);
  const cols = ['date', 'clicks', 'impressions', 'avgClickPosition', 'avgImpressionPosition'];
  save(dir, 'bing-page', pageIn, ['page', ...cols]);
  save(dir, 'bing-query', queryIn, ['query', ...cols]);
  const dates = [...new Set([...pageAll, ...queryAll].map((r) => r.date).filter(Boolean) as string[])].sort();
  return {
    ok: true,
    rows_page_all: pageAll.length, rows_query_all: queryAll.length, rows_page: pageIn.length, rows_query: queryIn.length,
    dates_returned: { first: dates[0] ?? null, last: dates[dates.length - 1] ?? null, distinct: dates.length },
    clicks_page: pageIn.reduce((s, r) => s + Number(r.clicks ?? 0), 0), impressions_page: pageIn.reduce((s, r) => s + Number(r.impressions ?? 0), 0),
    clicks_query: queryIn.reduce((s, r) => s + Number(r.clicks ?? 0), 0), impressions_query: queryIn.reduce((s, r) => s + Number(r.impressions ?? 0), 0),
  };
}

// ---------------------------------------------------------------- 実行
async function runPeriod(p: Period, sub: string): Promise<Summary> {
  const dir = path.join(OUT_BASE, todayJst, sub);
  fs.mkdirSync(dir, { recursive: true });
  const out: Summary = { period: p, days: days(p.from, p.to), dir };
  const errors: string[] = [];
  for (const [name, fn] of [['gsc', fetchGsc], ['ga4', fetchGa4], ['bing', fetchBing]] as const) {
    if (!ONLY.has(name)) continue;
    try {
      out[name] = await fn(p, dir);
      console.log(`[${sub}] ${name} ok ${JSON.stringify(out[name])}`);
    } catch (e) {
      const msg = redact((e as Error).message);
      out[name] = { ok: false, error: msg };
      errors.push(`${name}: ${msg}`);
      console.log(`[${sub}] ${name} ★取れなかった: ${msg}`);
    }
  }
  out.errors = errors;
  fs.writeFileSync(path.join(dir, 'summary.json'), JSON.stringify({ fetchedAt: new Date().toISOString(), ...out }, null, 1));
  return out;
}

async function main(): Promise<void> {
  const cur: Period = { from: FROM!, to: TO! };
  const res: Summary = { current: await runPeriod(cur, `${cur.from}_${cur.to}`) };
  if (COMPARE) {
    const n = days(cur.from, cur.to);
    const prev: Period = { from: addDays(cur.from, -n), to: addDays(cur.from, -1) };
    res.previous = await runPeriod(prev, `prev_${prev.from}_${prev.to}`);
  }
  const anyErr = Object.values(res).some((r) => ((r as Summary).errors as string[]).length > 0);
  console.log(`[done] 出力: ${path.join(OUT_BASE, todayJst)}${anyErr ? '（★取れなかったものがある＝summary.json の errors）' : ''}`);
  if (anyErr) process.exitCode = 2;
}
main().catch((e) => { console.error(redact((e as Error).message)); process.exit(1); });

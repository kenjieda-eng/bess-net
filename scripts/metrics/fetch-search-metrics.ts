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
 *   毎週（2026-12-02〜）: scripts/metrics/weekly.ps1 が --last-week --compare --query-contains=変電所 --accumulate で動かす（PC の予約は register-weekly.ps1）
 *
 * --query-contains=<語>（何度でも・2026-12-01・_QUEUE.md 149 行）: 指定があるときだけ、GSC の「ページ＋検索語」を
 *   検索語に <語> を含むものに絞って全部取る（行の上限 25,000 ごとに分けて最後まで・1 秒あけ）。出力 gsc-page-query-contains-<語>.csv／.json。
 *   summary の gsc.query_contains[<語>] に、行数と、絞った条件での合計（ディメンションなし＝ページ×検索語の足し算ではない）を書く。
 *   上位 1,000 行（gsc-page-query）では拾い切れない語の集計のため。指定が無ければ今までと同じ動き。
 *
 * --last-week（2026-12-02・_QUEUE.md 153 行）: --from／--to の代わり（両方の指定はエラー）。今日（JST）から 3 日以上前の
 *   日曜日のうち、いちばん新しい日を週の終わりにし、その週の月曜〜日曜の 7 日を期間にする（GSC の数は 2〜3 日遅れて固まるため）。
 *   例: 12/2（水）に動かすと 11/23〜11/29、12/9（水）なら 11/30〜12/6。--compare と一緒なら、その前の週も取る。
 * --accumulate（同じ便）: 取り終えたら <METRICS_OUT_DIR>/_累積/ に 3 つを書く（同じキーの行は新しい取得で置き換え＝取り直しても増えない）。
 *   週次の一覧.csv … 1 週 1 行（キーは from）。月曜〜日曜の 7 日の期間だけを書く（ほかの期間は書かずに summary に理由）。
 *     取れなかった取り先（summary の errors）の列は、前の行の値を残す（空で上書きしない）。
 *   bing-page.csv・bing-query.csv … API が返した全部の行を（ページ or 検索語, 週の日付）で 1 行にして貯める。列に fetchedAt。
 *   書いた行数（足した／置き換えた）は、いまの期間の summary.json の accumulate に書く。
 *   ★Excel でファイルを開いたままだと書けない（EBUSY）＝summary の errors に書いて終了コード 2。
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
const LAST_WEEK = process.argv.includes('--last-week');
const ACCUMULATE = process.argv.includes('--accumulate');
const todayJst = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const addDays = (iso: string, d: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + d * 86400e3).toISOString().slice(0, 10);
const days = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400e3) + 1;
const dow = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay(); // 0＝日曜
/** 今日から 3 日以上前の日曜日のうち、いちばん新しい日で終わる月曜〜日曜の 7 日 */
function lastWeek(today: string): { from: string; to: string } {
  const d = addDays(today, -3);
  const to = addDays(d, -dow(d));
  return { from: addDays(to, -6), to };
}
if (LAST_WEEK && (arg('from') !== undefined || arg('to') !== undefined)) {
  console.error('--last-week と --from／--to は一緒に使えません（どちらか一方）。');
  process.exit(1);
}
const FROM = LAST_WEEK ? lastWeek(todayJst).from : arg('from');
const TO = LAST_WEEK ? lastWeek(todayJst).to : arg('to');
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
  console.error('使い方: (--from YYYY-MM-DD --to YYYY-MM-DD | --last-week) [--compare] [--only=gsc,ga4,bing] [--query-contains=語] [--accumulate]');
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

// ---------------------------------------------------------------- 累積（--accumulate）
/** csv() で書いた CSV（BOM つき・"" の引用）を読み戻す */
function parseCsv(text: string): string[][] {
  const s = text.replace(/^﻿/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let f = '';
  let q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(f); rows.push(row); row = []; f = '';
    } else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows;
}
function readTable(file: string): { cols: string[]; rows: Record<string, unknown>[] } {
  if (!fs.existsSync(file)) return { cols: [], rows: [] };
  const all = parseCsv(fs.readFileSync(file, 'utf8')).filter((r) => !(r.length === 1 && r[0] === ''));
  if (!all.length) return { cols: [], rows: [] };
  const [cols, ...body] = all;
  return { cols, rows: body.map((r) => Object.fromEntries(cols.map((c, i) => [c, r[i] ?? '']))) };
}

const WEEK_HEAD = {
  gsc: ['GSC_クリック', 'GSC_表示回数', 'GSC_CTR', 'GSC_平均掲載順位'],
  ga4: ['GA4_セッション', 'GA4_ユーザー', 'GA4_表示回数', 'GA4_/projects表示回数（?なし）'],
  bing: ['Bing_ページ_クリック', 'Bing_ページ_表示回数', 'Bing_ページ_行数', 'Bing_検索語_クリック', 'Bing_検索語_表示回数', 'Bing_検索語_行数'],
} as const;
const termCols = (t: string) => [`GSC「${t}」_クリック`, `GSC「${t}」_表示回数`];
const WEEK_TAIL = ['取れなかったもの', 'fetchedAt'];

/** 週次の一覧.csv の 1 行（取れた取り先の列だけを埋める） */
function weekValues(r: Summary): { values: Record<string, unknown>; okSources: Set<string> } {
  const v: Record<string, unknown> = {};
  const ok = new Set<string>();
  const g = r.gsc as Summary | undefined;
  if (g?.ok) {
    ok.add('gsc');
    [v['GSC_クリック'], v['GSC_表示回数'], v['GSC_CTR'], v['GSC_平均掲載順位']] = [g.clicks, g.impressions, g.ctr, g.position];
    const qc = (g.query_contains ?? {}) as Record<string, Summary>;
    for (const t of QUERY_CONTAINS) {
      const [c1, c2] = termCols(t);
      v[c1] = qc[t]?.clicks;
      v[c2] = qc[t]?.impressions;
    }
  }
  const a = r.ga4 as Summary | undefined;
  if (a?.ok) {
    ok.add('ga4');
    const pl = (a.projects_list ?? {}) as Summary;
    [v['GA4_セッション'], v['GA4_ユーザー'], v['GA4_表示回数'], v['GA4_/projects表示回数（?なし）']] = [a.sessions, a.totalUsers, a.screenPageViews, pl.views_no_query];
  }
  const b = r.bing as Summary | undefined;
  if (b?.ok) {
    ok.add('bing');
    [v['Bing_ページ_クリック'], v['Bing_ページ_表示回数'], v['Bing_ページ_行数'], v['Bing_検索語_クリック'], v['Bing_検索語_表示回数'], v['Bing_検索語_行数']] =
      [b.clicks_page, b.impressions_page, b.rows_page, b.clicks_query, b.impressions_query, b.rows_query];
  }
  return { values: v, okSources: ok };
}

function accumulateWeekly(dir: string, periods: Summary[], fetchedAt: string): Summary {
  const file = path.join(dir, '週次の一覧.csv');
  const { cols: oldCols, rows } = readTable(file);
  // 列: 決まった頭 → 語の列（前からあるもの → 今回の新しいもの）→ 尻
  const fixed = new Set<string>(['from', 'to', ...WEEK_HEAD.gsc, ...WEEK_HEAD.ga4, ...WEEK_HEAD.bing, ...WEEK_TAIL]);
  const terms = [...oldCols.filter((c) => !fixed.has(c)), ...QUERY_CONTAINS.flatMap(termCols).filter((c) => !oldCols.includes(c))];
  const cols = ['from', 'to', ...WEEK_HEAD.gsc, ...WEEK_HEAD.ga4, ...WEEK_HEAD.bing, ...terms, ...WEEK_TAIL];
  const groupOf = (c: string): string | null => (c.startsWith('GSC') ? 'gsc' : c.startsWith('GA4') ? 'ga4' : c.startsWith('Bing') ? 'bing' : null);
  let added = 0;
  let replaced = 0;
  const skipped: string[] = [];
  const carried: Record<string, string[]> = {};
  for (const r of periods) {
    const p = r.period as Period;
    if (days(p.from, p.to) !== 7 || dow(p.from) !== 1) { skipped.push(`${p.from}_${p.to}（月曜〜日曜の 7 日ではない）`); continue; }
    const { values, okSources } = weekValues(r);
    const i = rows.findIndex((x) => x.from === p.from);
    const old = i >= 0 ? rows[i] : undefined;
    const next: Record<string, unknown> = { from: p.from, to: p.to, 取れなかったもの: ((r.errors as string[]) ?? []).map((e) => e.split(':')[0]).join(' '), fetchedAt };
    const keep: string[] = [];
    for (const c of cols) {
      const gname = groupOf(c);
      if (!gname) continue;
      if (okSources.has(gname) && (c in values)) next[c] = values[c];
      else if (old && !okSources.has(gname)) { next[c] = old[c] ?? ''; if (!keep.includes(gname)) keep.push(gname); }
      else if (old) next[c] = old[c] ?? ''; // 今回の指定に無い語の列は前の値を残す
    }
    if (keep.length) carried[p.from] = keep;
    if (old) { rows[i] = next; replaced++; } else { rows.push(next); added++; }
  }
  rows.sort((x, y) => String(x.from).localeCompare(String(y.from)));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, csv(rows, cols));
  return { file, added, replaced, total: rows.length, ...(skipped.length ? { skipped } : {}), ...(Object.keys(carried).length ? { kept_previous_values: carried } : {}) };
}

function accumulateBing(dir: string, fetchedAt: string): Summary {
  if (!bingCache) return { skipped: 'Bing を取っていない（--only に無いか、取れなかった）' };
  const out: Summary = {};
  for (const [name, keyName, src] of [['bing-page', 'page', bingCache.page], ['bing-query', 'query', bingCache.query]] as const) {
    const file = path.join(dir, `${name}.csv`);
    const cols = [keyName, 'date', 'clicks', 'impressions', 'avgClickPosition', 'avgImpressionPosition', 'fetchedAt'];
    const { rows } = readTable(file);
    const k = (r: Record<string, unknown>) => JSON.stringify([String(r[keyName] ?? ''), String(r.date ?? '')]);
    const idx = new Map(rows.map((r, i) => [k(r), i]));
    const before = new Set(idx.keys());
    const touched = new Set<string>();
    let dupInResponse = 0;
    let noDate = 0;
    for (const x of src) {
      const r: Record<string, unknown> = { [keyName]: x.Query, date: bingDate(x.Date) ?? '', clicks: x.Clicks, impressions: x.Impressions, avgClickPosition: x.AvgClickPosition, avgImpressionPosition: x.AvgImpressionPosition, fetchedAt };
      if (!r.date) noDate++;
      const key = k(r);
      if (touched.has(key)) dupInResponse++; // 同じ応答の中で同じキー＝後の行で置き換える（数だけ残す）
      touched.add(key);
      const i = idx.get(key);
      if (i !== undefined) rows[i] = r;
      else { idx.set(key, rows.length); rows.push(r); }
    }
    const added = [...touched].filter((x) => !before.has(x)).length;
    const replaced = touched.size - added;
    const order = rows.map((r, i) => ({ r, i }));
    order.sort((a, b) => String(a.r.date).localeCompare(String(b.r.date)) || a.i - b.i);
    fs.writeFileSync(file, csv(order.map((o) => o.r), cols));
    const dates = [...new Set(order.map((o) => String(o.r.date)).filter(Boolean))];
    out[name] = { file, returned: src.length, added, replaced, total: rows.length, weeks: dates.length, first: dates[0] ?? null, last: dates[dates.length - 1] ?? null, ...(dupInResponse ? { dup_in_response: dupInResponse } : {}), ...(noDate ? { no_date: noDate } : {}) };
  }
  return out;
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
  if (LAST_WEEK) console.log(`[last-week] 今日 ${todayJst}（JST）→ 期間 ${cur.from}〜${cur.to}`);
  const res: Summary = { current: await runPeriod(cur, `${cur.from}_${cur.to}`) };
  if (COMPARE) {
    const n = days(cur.from, cur.to);
    const prev: Period = { from: addDays(cur.from, -n), to: addDays(cur.from, -1) };
    res.previous = await runPeriod(prev, `prev_${prev.from}_${prev.to}`);
  }
  if (ACCUMULATE) {
    // 書いた行数は、いまの期間の summary.json の accumulate に書く（書けなかったら errors に）
    const curSum = res.current as Summary;
    const sumFile = path.join(String(curSum.dir), 'summary.json');
    const accDir = path.join(OUT_BASE, '_累積');
    const fetchedAt = new Date().toISOString();
    const acc: Summary = { dir: accDir };
    for (const [name, fn] of [
      ['weekly', () => accumulateWeekly(accDir, [res.previous as Summary, curSum].filter(Boolean), fetchedAt)],
      ['bing', () => accumulateBing(accDir, fetchedAt)],
    ] as const) {
      try {
        fs.mkdirSync(accDir, { recursive: true });
        acc[name] = fn();
      } catch (e) {
        const msg = redact((e as Error).message);
        acc[name] = { ok: false, error: msg };
        (curSum.errors as string[]).push(`accumulate-${name}: ${msg}`);
      }
    }
    curSum.accumulate = acc;
    const saved = JSON.parse(fs.readFileSync(sumFile, 'utf8')) as Summary;
    fs.writeFileSync(sumFile, JSON.stringify({ ...saved, errors: curSum.errors, accumulate: acc }, null, 1));
    console.log(`[accumulate] ${JSON.stringify(acc)}`);
  }
  const anyErr = Object.values(res).some((r) => ((r as Summary).errors as string[]).length > 0);
  console.log(`[done] 出力: ${path.join(OUT_BASE, todayJst)}${anyErr ? '（★取れなかったものがある＝summary.json の errors）' : ''}`);
  if (anyErr) process.exitCode = 2;
}
main().catch((e) => { console.error(redact((e as Error).message)); process.exit(1); });

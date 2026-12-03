#!/usr/bin/env tsx
/**
 * scripts/metrics/inspect-urls.ts — 変電所の詳細ページが Google に登録（インデックス）されているかを、
 *   Search Console の URL 検査 API で読むだけで調べる（PC で動かす）
 *
 * 便: 計測の取得便その4（_QUEUE.md 156 行・2026-12-03）。サイトのページ・ビルドとは関係しない（prebuild からは呼ばない）。
 *
 * ★読むだけ: 呼ぶのは urlInspection.index.inspect だけ（スコープ webmasters.readonly）。インデックス登録のリクエストはしない
 *   （API にその機能は無い）。Search Console の画面の操作もしない。
 * ★鍵の扱い: fetch-search-metrics.ts と同じ（サービスアカウントの鍵・メールは画面にもログにも出力にも出さない）。
 *   環境変数: GSC_GA4_SA_KEY_FILE・GSC_SITE_URL・METRICS_OUT_DIR（省略時 OneDrive の 蓄電所ネット/02_計画・運営/計測_自動取得。リポの中は不可）
 * ★上限: 1 プロパティ 2,000 件／日・600 件／分（Usage Limits）。送るのは 1 秒に 1 件まで（応答を待たずに次を送る・同時に待つのは最大 8 本）。
 *   429 は新しく送るのを 60 秒止めてその 1 本だけ 1 度やり直し、続けば止める。401・403 は回り道をしないで止める。
 *   ほかの誤りは URL ごとに記録して進み、5 回続けば止める。止めたときも、そこまでの結果を書いて終了コード 2。
 *
 * 公式のドキュメント（2026-12-03 に HTTP 200 で取得）:
 *   Method: index.inspect        https://developers.google.com/webmaster-tools/v1/urlInspection.index/inspect
 *   UrlInspectionResult          https://developers.google.com/webmaster-tools/v1/urlInspection.index/UrlInspectionResult
 *   Usage Limits                 https://developers.google.com/webmaster-tools/limits
 *   認証 google-auth-library（JWT）  https://github.com/googleapis/google-cloud-node-core/tree/main/packages/google-auth-library-nodejs
 *
 * 入力: ユウの JSON（keywords[]: keyword・volume・rakko_rank・rakko_kind・rakko_url・match・detail[{slug,name,pref,url}]）。
 * 出力: <METRICS_OUT_DIR>/<実行日 JST>/url-inspection/ に
 *   url-inspection.csv／.json（URL ごと。json は返った inspectionResult の全部）・by-keyword.csv（語ごと）・summary.json（ページの種類ごと）。
 *
 * 実行: set -a && . ./.env.local && set +a && npx tsx scripts/metrics/inspect-urls.ts --input <入力.json> [--limit N]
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
const INPUT = arg('input');
const LIMIT = arg('limit') ? Number(arg('limit')) : Infinity;
if (!INPUT || !fs.existsSync(INPUT) || !(LIMIT > 0)) {
  console.error('使い方: --input <入力.json> [--limit N]');
  process.exit(1);
}
const REPO = path.resolve(process.cwd());
const OUT_BASE = process.env.METRICS_OUT_DIR || 'C:/Users/kenji/OneDrive/デスクトップ/AI2026/蓄電所ネット/02_計画・運営/計測_自動取得';
if (path.resolve(OUT_BASE).toLowerCase().startsWith(REPO.toLowerCase())) {
  console.error('METRICS_OUT_DIR がリポの中です。出力はリポの外に置いてください。');
  process.exit(1);
}
const KEY_FILE = process.env.GSC_GA4_SA_KEY_FILE ?? '';
const GSC_SITE = process.env.GSC_SITE_URL ?? '';
const todayJst = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function redact(s: string): string {
  let t = String(s);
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

let client: JWT | null = null;
function google(): JWT {
  if (!client) {
    if (!KEY_FILE || !fs.existsSync(KEY_FILE)) throw new Error('GSC_GA4_SA_KEY_FILE が無いか、そのパスにファイルが無い');
    const k = JSON.parse(fs.readFileSync(KEY_FILE, 'utf8')) as { type?: string; client_email?: string; private_key?: string };
    if (k.type !== 'service_account' || !k.client_email || !k.private_key) throw new Error('鍵のファイルがサービスアカウントの鍵（type service_account）ではない');
    client = new JWT({ email: k.client_email, key: k.private_key, scopes: ['https://www.googleapis.com/auth/webmasters.readonly'] });
  }
  return client;
}

type IndexStatus = {
  verdict?: string; coverageState?: string; robotsTxtState?: string; indexingState?: string; lastCrawlTime?: string;
  pageFetchState?: string; googleCanonical?: string; userCanonical?: string; sitemap?: string[]; referringUrls?: string[]; crawledAs?: string;
};
type Inspection = { inspectionResult?: { inspectionResultLink?: string; indexStatusResult?: IndexStatus } & Record<string, unknown> };
type Row = { url: string; slug: string; http: number; fetchedAt: string; result?: Inspection['inspectionResult']; error?: string };

/** 1 本を検査する。戻り値の http が 0 は通信の誤り */
async function inspect(url: string): Promise<{ http: number; body?: Inspection; error?: string }> {
  try {
    const r = await google().request<Inspection>({
      url: 'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect',
      method: 'POST',
      data: { inspectionUrl: url, siteUrl: GSC_SITE, languageCode: 'ja-JP' },
      validateStatus: () => true,
    });
    if (r.status >= 200 && r.status < 300) return { http: r.status, body: r.data };
    return { http: r.status, error: redact(JSON.stringify(r.data)) };
  } catch (e) {
    return { http: 0, error: redact((e as Error).message) };
  }
}

const norm = (u: string | undefined) => {
  if (!u) return '';
  try { return decodeURI(u).replace(/\/$/, ''); } catch { return u.replace(/\/$/, ''); }
};

async function main(): Promise<void> {
  if (!GSC_SITE) throw new Error('GSC_SITE_URL が無い');
  const input = JSON.parse(fs.readFileSync(INPUT!, 'utf8')) as {
    keywords: { keyword: string; volume?: string; rakko_rank?: string; rakko_kind?: string; rakko_url?: string; match?: string; detail: { slug: string; name?: string; pref?: string; url: string }[] }[];
  };
  const urlSlug = new Map<string, string>();
  for (const k of input.keywords) for (const d of k.detail) urlSlug.set(d.url, d.slug);
  const targets = [...urlSlug.entries()].slice(0, Number.isFinite(LIMIT) ? LIMIT : undefined);
  const dir = path.join(OUT_BASE, todayJst, 'url-inspection');
  fs.mkdirSync(dir, { recursive: true });
  console.log(`[inspect] URL ${targets.length} 本（ユニーク ${urlSlug.size}）→ ${dir}`);

  // 送るのは 1 秒に 1 件まで（前の応答を待たずに次を送る。応答に 10 秒ほどかかるため・同時に待つのは最大 MAX_IN_FLIGHT 本）。
  // 2026-12-03 の 1 回目は応答を待ってから次を送ったため 1 本あたり約 15 秒かかり、50 本で止めて流し直した（報告 (5)）。
  const MAX_IN_FLIGHT = 8;
  const slots: (Row | undefined)[] = new Array(targets.length);
  const errors: string[] = [];
  let stopped = '';
  let consecutive = 0;
  let done = 0;
  let inFlight = 0;
  let pauseUntil = 0;
  const t0 = Date.now();
  const running = new Set<Promise<void>>();
  const run = async (i: number): Promise<void> => {
    const [url, slug] = targets[i];
    let r = await inspect(url);
    if (r.http === 429) {
      console.log(`[inspect] 429（${i + 1} 本目）→ 新しく送るのを 60 秒止めて、この 1 本だけやり直す`);
      pauseUntil = Math.max(pauseUntil, Date.now() + 60000);
      await sleep(60000);
      r = await inspect(url);
      if (r.http === 429 && !stopped) stopped = `429 が続いた（${i + 1} 本目）`;
    }
    slots[i] = { url, slug, http: r.http, fetchedAt: new Date().toISOString(), result: r.body?.inspectionResult, error: r.error };
    if ((r.http === 401 || r.http === 403) && !stopped) stopped = `権限の誤り HTTP ${r.http}（${i + 1} 本目）: ${r.error}`;
    if (r.error) {
      errors.push(`${url}: HTTP ${r.http} ${r.error}`);
      if (++consecutive >= 5 && !stopped) stopped = `誤りが 5 回続いた（${i + 1} 本目まで）`;
    } else consecutive = 0;
    done++;
    if (done % 50 === 0) console.log(`[inspect] ${done}/${targets.length}（${Math.round((Date.now() - t0) / 1000)} 秒）`);
  };
  for (let i = 0; i < targets.length && !stopped; i++) {
    while ((inFlight >= MAX_IN_FLIGHT || Date.now() < pauseUntil) && !stopped) await sleep(200);
    if (stopped) break;
    inFlight++;
    const p: Promise<void> = run(i).finally(() => { inFlight--; running.delete(p); });
    running.add(p);
    if (i + 1 < targets.length) await sleep(1000);
  }
  await Promise.all([...running]);
  const rows = slots.filter(Boolean) as Row[];

  // ---- URL ごと
  const flat = rows.map((x) => {
    const s = x.result?.indexStatusResult ?? {};
    return {
      url: x.url, slug: x.slug, http: x.http, verdict: s.verdict ?? '', coverageState: s.coverageState ?? '', indexingState: s.indexingState ?? '',
      robotsTxtState: s.robotsTxtState ?? '', pageFetchState: s.pageFetchState ?? '', lastCrawlTime: s.lastCrawlTime ?? '',
      googleCanonical: s.googleCanonical ?? '', userCanonical: s.userCanonical ?? '', crawledAs: s.crawledAs ?? '',
      sitemap: (s.sitemap ?? []).length ? 'あり' : '', sitemap_count: (s.sitemap ?? []).length, referringUrls_count: (s.referringUrls ?? []).length,
      canonical_is_self: s.googleCanonical ? (norm(s.googleCanonical) === norm(x.url) ? 'yes' : 'no') : '',
      error: x.error ?? '', fetchedAt: x.fetchedAt,
    };
  });
  const byUrl = new Map(flat.map((f) => [f.url, f]));
  fs.writeFileSync(path.join(dir, 'url-inspection.json'), JSON.stringify(rows, null, 1));
  fs.writeFileSync(path.join(dir, 'url-inspection.csv'), csv(flat, ['url', 'slug', 'http', 'verdict', 'coverageState', 'indexingState', 'robotsTxtState', 'pageFetchState', 'lastCrawlTime', 'googleCanonical', 'userCanonical', 'crawledAs', 'sitemap', 'sitemap_count', 'referringUrls_count', 'canonical_is_self', 'error', 'fetchedAt']));

  // ---- 語ごと
  const mode = (xs: string[]) => {
    const c = new Map<string, number>();
    for (const x of xs) if (x) c.set(x, (c.get(x) ?? 0) + 1);
    return [...c.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
  };
  const kw = input.keywords.map((k) => {
    const ds = k.detail.map((d) => byUrl.get(d.url));
    const inspected = ds.filter(Boolean) as (typeof flat)[number][];
    return {
      keyword: k.keyword, volume: k.volume ?? '', rakko_rank: k.rakko_rank ?? '', rakko_kind: k.rakko_kind ?? '', rakko_url: k.rakko_url ?? '', match: k.match ?? '',
      detail_count: k.detail.length, inspected: inspected.length, pass: inspected.filter((f) => f.verdict === 'PASS').length,
      top_coverageState: mode(inspected.map((f) => f.coverageState)), slugs: k.detail.map((d) => d.slug).join(' '),
    };
  });
  fs.writeFileSync(path.join(dir, 'by-keyword.csv'), csv(kw, ['keyword', 'volume', 'rakko_rank', 'rakko_kind', 'rakko_url', 'match', 'detail_count', 'inspected', 'pass', 'top_coverageState', 'slugs']));

  // ---- ページの種類ごと
  const kinds = [...new Set(input.keywords.map((k) => k.rakko_kind ?? ''))];
  const count = (xs: string[]) => Object.fromEntries([...xs.reduce((m, x) => m.set(x || '（なし）', (m.get(x || '（なし）') ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]));
  const byKind: Record<string, unknown> = {};
  for (const kind of kinds) {
    const ks = kw.filter((k) => k.rakko_kind === kind);
    const urls = [...new Set(input.keywords.filter((k) => k.rakko_kind === kind).flatMap((k) => k.detail.map((d) => d.url)))];
    const fs_ = urls.map((u) => byUrl.get(u)).filter(Boolean) as (typeof flat)[number][];
    byKind[kind] = {
      keywords: ks.length, keywords_with_detail: ks.filter((k) => k.detail_count > 0).length, keywords_with_pass: ks.filter((k) => k.pass > 0).length,
      urls: urls.length, urls_inspected: fs_.length, verdict: count(fs_.map((f) => f.verdict)), coverageState: count(fs_.map((f) => f.coverageState)),
    };
  }
  const summary = {
    fetchedAt: new Date().toISOString(), input: path.basename(INPUT!), dir, site: GSC_SITE ? '（GSC_SITE_URL）' : '',
    urls_unique: urlSlug.size, urls_inspected: rows.length, http: count(rows.map((r) => String(r.http))),
    verdict: count(flat.map((f) => f.verdict)), coverageState: count(flat.map((f) => f.coverageState)), indexingState: count(flat.map((f) => f.indexingState)),
    robotsTxtState: count(flat.map((f) => f.robotsTxtState)), pageFetchState: count(flat.map((f) => f.pageFetchState)), crawledAs: count(flat.map((f) => f.crawledAs)),
    canonical_not_self: flat.filter((f) => f.canonical_is_self === 'no').map((f) => ({ url: f.url, googleCanonical: f.googleCanonical, userCanonical: f.userCanonical })),
    by_kind: byKind, stopped: stopped || null, errors,
  };
  fs.writeFileSync(path.join(dir, 'summary.json'), JSON.stringify(summary, null, 1));
  console.log(`[inspect] 検査 ${rows.length} 本・verdict ${JSON.stringify(summary.verdict)}・HTTP ${JSON.stringify(summary.http)}`);
  if (stopped) console.log(`[inspect] ★止めた: ${stopped}`);
  console.log(`[done] 出力: ${dir}`);
  if (stopped || errors.length) process.exitCode = 2;
}
main().catch((e) => { console.error(redact((e as Error).message)); process.exit(1); });

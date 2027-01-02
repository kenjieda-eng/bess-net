/**
 * scripts/metrics/fetch-ga4-direct-breakdown.ts — GA4 の「Direct（参照元なし）」の訪問の中身を 1 回取る（読むだけ）
 *
 * なぜ（2027-01-02・ユウ）: 週次の一覧で、GA4 のセッションが 11/16 の週 3,263 → 12/14 の週 12,842 に増えた。
 *   増えたのはほぼ全部 Direct（516 → 9,041）で、12/14 の週の Direct は engaged 389（4.3%）。人ではない自動のアクセスの疑い。
 *   国・端末・ブラウザ・画面の大きさ・入口のページ・時間帯・ホスト名で分けて、出どころを見る。
 *
 * 取るもの（どれも GA4 Data API の properties.runReport・読むだけ・スコープは analytics.readonly）:
 *   フィルタ: sessionDefaultChannelGroup が「Direct」と完全に一致するセッションだけ。
 *   指標: sessions・engagedSessions・totalUsers・userEngagementDuration・screenPageViews
 *   分け方（1 回の報告に 1 つ。どれも isoYearIsoWeek〔週〕と組み合わせる）:
 *     country／city（country つき）／deviceCategory／operatingSystem／browser／screenResolution／
 *     landingPagePlusQueryString／hour／hostName／newVsReturning／language
 *   もう 1 つ、比べる用に「全部のチャネル」を週 × sessionDefaultChannelGroup で取る（フィルタなし）。
 *
 * 出力: <METRICS_OUT_DIR>/_調べ/ga4-direct_<from>_<to>/ に、分け方ごとの CSV（BOM つき）と JSON、summary.json。
 *   ★出力はリポの外（METRICS_OUT_DIR がリポの中なら止まる）。数字は報告（reports/）に書かない。
 *   ★鍵・メールアドレスは画面にも出さない（fetch-search-metrics.ts と同じ伏せ方）。
 *
 * 実行（.env.local をこの実行の環境変数に読み込んでから。値は表示しない）:
 *   npx tsx scripts/metrics/fetch-ga4-direct-breakdown.ts --from 2026-11-16 --to 2026-12-27
 *   --from は月曜、--to は日曜にする（週で比べるため。そうでなければ止まる）。最長 12 週。
 * 終了コード: 0＝全部取れた／2＝取れなかった分け方がある（summary.json の errors）／1＝動かせなかった。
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
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const dow = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay(); // 0＝日曜
const days = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400e3) + 1;
if (!FROM || !TO || !ISO.test(FROM) || !ISO.test(TO) || FROM > TO) {
  console.error('使い方: --from YYYY-MM-DD（月曜） --to YYYY-MM-DD（日曜）');
  process.exit(1);
}
if (dow(FROM) !== 1 || dow(TO) !== 0 || days(FROM, TO) > 84) {
  console.error('--from は月曜、--to は日曜、期間は 12 週まで。');
  process.exit(1);
}

const REPO = path.resolve(process.cwd()); // リポの直下で動かす前提
const OUT_BASE = process.env.METRICS_OUT_DIR || 'C:/Users/kenji/OneDrive/デスクトップ/AI2026/蓄電所ネット/02_計画・運営/計測_自動取得';
if (path.resolve(OUT_BASE).toLowerCase().startsWith(REPO.toLowerCase())) {
  console.error('METRICS_OUT_DIR がリポの中です。出力はリポの外に置いてください。');
  process.exit(1);
}
const KEY_FILE = process.env.GSC_GA4_SA_KEY_FILE ?? '';
const GA4_PROPERTY = process.env.GA4_PROPERTY_ID ?? '';
const SCOPES = ['https://www.googleapis.com/auth/analytics.readonly'];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** エラーの文から鍵・メールアドレスを消す（ログに出さない） */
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

let googleClient: JWT | null = null;
async function google() {
  if (!googleClient) {
    if (!KEY_FILE || !fs.existsSync(KEY_FILE)) throw new Error('GSC_GA4_SA_KEY_FILE が無いか、そのパスにファイルが無い');
    const k = JSON.parse(fs.readFileSync(KEY_FILE, 'utf8')) as { type?: string; client_email?: string; private_key?: string };
    if (k.type !== 'service_account' || !k.client_email || !k.private_key) throw new Error('鍵のファイルがサービスアカウントの鍵（type service_account）ではない');
    googleClient = new JWT({ email: k.client_email, key: k.private_key, scopes: SCOPES });
  }
  return googleClient;
}
type Ga4Resp = { rows?: { dimensionValues?: { value: string }[]; metricValues?: { value: string }[] }[]; rowCount?: number };
async function ga4All(body: Record<string, unknown>, dims: string[], mets: string[], limit = 50000): Promise<{ rows: Record<string, unknown>[]; calls: number; rowCount: number }> {
  if (!/^\d+$/.test(GA4_PROPERTY)) throw new Error('GA4_PROPERTY_ID が数字でない');
  const url = `https://analyticsdata.googleapis.com/v1beta/properties/${GA4_PROPERTY}:runReport`;
  const c = await google();
  const rows: Record<string, unknown>[] = [];
  let calls = 0;
  let rowCount = 0;
  for (let offset = 0; offset < 200000; offset += limit) {
    const r = (await c.request<Ga4Resp>({ url, method: 'POST', data: { ...body, dimensions: dims.map((name) => ({ name })), metrics: mets.map((name) => ({ name })), limit, offset } })).data;
    calls++;
    rowCount = r.rowCount ?? 0;
    for (const x of r.rows ?? []) {
      const o: Record<string, unknown> = {};
      dims.forEach((d, i) => { o[d] = x.dimensionValues?.[i]?.value; });
      mets.forEach((m, i) => { o[m] = Number(x.metricValues?.[i]?.value ?? 0); });
      rows.push(o);
    }
    await sleep(300);
    if (!r.rows || rows.length >= rowCount || r.rows.length < limit) break;
  }
  return { rows, calls, rowCount };
}

const METS = ['sessions', 'engagedSessions', 'totalUsers', 'userEngagementDuration', 'screenPageViews'];
const WEEK = 'isoYearIsoWeek';
const DIRECT = { filter: { fieldName: 'sessionDefaultChannelGroup', stringFilter: { matchType: 'EXACT', value: 'Direct' } } };
/** 名前 → 分け方（週のほかに足すディメンション）。direct=false はフィルタなし */
const REPORTS: { name: string; dims: string[]; direct: boolean }[] = [
  { name: 'all-channels', dims: ['sessionDefaultChannelGroup'], direct: false },
  { name: 'direct-country', dims: ['country'], direct: true },
  { name: 'direct-city', dims: ['country', 'city'], direct: true },
  { name: 'direct-device', dims: ['deviceCategory'], direct: true },
  { name: 'direct-os', dims: ['operatingSystem'], direct: true },
  { name: 'direct-browser', dims: ['browser'], direct: true },
  { name: 'direct-screen', dims: ['screenResolution'], direct: true },
  { name: 'direct-landing', dims: ['landingPagePlusQueryString'], direct: true },
  { name: 'direct-hour', dims: ['hour'], direct: true },
  { name: 'direct-hostname', dims: ['hostName'], direct: true },
  { name: 'direct-new-returning', dims: ['newVsReturning'], direct: true },
  { name: 'direct-language', dims: ['language'], direct: true },
];

async function main(): Promise<void> {
  const dir = path.join(OUT_BASE, '_調べ', `ga4-direct_${FROM}_${TO}`);
  fs.mkdirSync(dir, { recursive: true });
  const dateRanges = [{ startDate: FROM, endDate: TO }];
  const summary: Record<string, unknown> = { from: FROM, to: TO, dir, fetchedAt: new Date().toISOString(), reports: {} as Record<string, unknown>, errors: [] as string[] };
  for (const rep of REPORTS) {
    const dims = [WEEK, ...rep.dims];
    try {
      const body: Record<string, unknown> = { dateRanges, orderBys: [{ dimension: { dimensionName: WEEK } }, { metric: { metricName: 'sessions' }, desc: true }] };
      if (rep.direct) body.dimensionFilter = DIRECT;
      const r = await ga4All(body, dims, METS);
      fs.writeFileSync(path.join(dir, `${rep.name}.json`), JSON.stringify(r.rows, null, 1));
      fs.writeFileSync(path.join(dir, `${rep.name}.csv`), csv(r.rows, [...dims, ...METS]));
      (summary.reports as Record<string, unknown>)[rep.name] = { ok: true, rows: r.rows.length, rowCount: r.rowCount, calls: r.calls };
      console.log(`[${rep.name}] ok 行 ${r.rows.length}（API の rowCount ${r.rowCount}・${r.calls} 回）`);
    } catch (e) {
      const msg = redact((e as Error).message);
      (summary.reports as Record<string, unknown>)[rep.name] = { ok: false, error: msg };
      (summary.errors as string[]).push(`${rep.name}: ${msg}`);
      console.log(`[${rep.name}] ★取れなかった: ${msg}`);
    }
  }
  fs.writeFileSync(path.join(dir, 'summary.json'), JSON.stringify(summary, null, 1));
  const anyErr = (summary.errors as string[]).length > 0;
  console.log(`[done] 出力: ${dir}${anyErr ? '（★取れなかったものがある＝summary.json の errors）' : ''}`);
  if (anyErr) process.exitCode = 2;
}
main().catch((e) => { console.error(redact((e as Error).message)); process.exit(1); });

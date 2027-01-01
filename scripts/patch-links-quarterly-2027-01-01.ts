#!/usr/bin/env tsx
/**
 * scripts/patch-links-quarterly-2027-01-01.ts — お役立ちサイト便（四半期 1 月）links PATCH 4（url と description の「公式URL：」だけ）
 *
 * 原稿: OneDrive 03_5月13日朝_実行/お役立ちサイト便_四半期1月_転送4件のURLを移り先に_閉鎖1件を非表示_PATCH4とコード1行_Claude_Code投入_2027-01-01起草_ユウ.md（■1）。_QUEUE.md 247 行。
 * 各件: (1) GET で url が「いまの url」・updatedAt が 2026-06-30 のままであることを確かめる（違えば止める）
 *       (3) description の「公式URL：<いまの url>」がちょうど 1 回 → 「公式URL：<新しい url>」に置き換える（ほかの文字は変えない）
 *       (4) PATCH は {url, description} だけ (5) GET で読み戻し、送った 2 欄が一致・ほかの欄の変化 0（#106）
 *   (2) 移り先の素の curl の確かめは、このスクリプトの外で各件の直前に行う（-L なし・UA なし・2 秒あけ）。
 *
 * ★R32（落とし穴 #125）: 既定は dry run。本実行は --apply を明示したときだけ（--dry-run は受け付けて無視）。
 * ★冪等: url が新しい url で、description に「公式URL：<新しい url>」が 1 回あり古い方が 0 回なら skip。
 *
 * 実行: set -a && . ./.env.local && set +a && npx tsx scripts/patch-links-quarterly-2027-01-01.ts [--apply] [--only=re100-org] [--log=…] < /dev/null
 */
import * as fs from 'node:fs';
export {};

const DOMAIN = process.env.MICROCMS_SERVICE_DOMAIN ?? 'bess-net';
const KEY = process.env.MICROCMS_API_KEY;
if (!KEY) { console.error('MICROCMS_API_KEY 未設定'); process.exit(1); }
const ARGV = process.argv;
const DRY = !ARGV.includes('--apply');
const ONLY = new Set((ARGV.find((a) => a.startsWith('--only='))?.slice(7) ?? '').split(',').map((x) => x.trim()).filter(Boolean));
const LOG_PATH = ARGV.find((a) => a.startsWith('--log='))?.slice(6);
const EP = `https://${DOMAIN}.microcms.io/api/v1/links`;

// 原稿 ■1 の表（id は slug と同じ）
const ROWS: { id: string; from: string; to: string }[] = [
  { id: 're100-org', from: 'https://www.there100.org/', to: 'https://www.theclimategroup.org/re100' },
  { id: 'jpea-japan', from: 'https://www.jpea.gr.jp/', to: 'https://www.jpea.or.jp/' },
  { id: 'egov-laws', from: 'https://elaws.e-gov.go.jp/', to: 'https://laws.e-gov.go.jp/' },
  {
    id: 'eu-taxonomy',
    from: 'https://ec.europa.eu/info/business-economy-euro/banking-and-finance/sustainable-finance/eu-taxonomy-sustainable-activities_en',
    to: 'https://finance.ec.europa.eu/sustainable-finance/tools-and-standards/eu-taxonomy-sustainable-activities_en',
  },
];
const UPDATED_PREFIX = '2026-06-30';

type Rec = Record<string, unknown> & { id: string; url: string; description: string; updatedAt: string };
const calls: Record<string, number> = {};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function api<T = unknown>(method: string, url: string, body?: unknown): Promise<T> {
  calls[method] = (calls[method] ?? 0) + 1;
  const headers: Record<string, string> = { 'X-MICROCMS-API-KEY': KEY! };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(url, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
    if (r.status === 429 && attempt < 4) { await sleep(2000 * (attempt + 1)); continue; }
    if (!r.ok) throw new Error(`${method} → HTTP ${r.status}: ${(await r.text()).slice(0, 300)}`);
    return r.json() as T;
  }
}
const count = (s: string, w: string) => (w ? s.split(w).length - 1 : 0);
const norm = (v: unknown) => JSON.stringify(v === undefined ? null : v);

let patched = 0, skipped = 0, aborted = 0, failed = 0;
const log: Record<string, unknown>[] = [];

async function run(row: (typeof ROWS)[number]): Promise<void> {
  console.log(`\n■ ${row.id}`);
  const before = await api<Rec>('GET', `${EP}/${row.id}`);
  const desc = String(before.description ?? '');
  const oldMark = `公式URL：${row.from}`;
  const newMark = `公式URL：${row.to}`;
  if (before.url === row.to && count(desc, newMark) === 1 && count(desc, oldMark) === 0) {
    console.log('   [skip] url と description は適用済み（冪等）'); skipped++; log.push({ id: row.id, result: 'skip_idempotent' }); return;
  }
  const mism: string[] = [];
  if (before.url !== row.from) mism.push(`url 現在=${before.url}（期待 ${row.from}）`);
  if (!String(before.updatedAt).startsWith(UPDATED_PREFIX)) mism.push(`updatedAt 現在=${before.updatedAt}（期待 ${UPDATED_PREFIX}）`);
  const n = count(desc, oldMark);
  if (n !== 1) mism.push(`description の「${oldMark}」が ${n} 回`);
  if (mism.length) { console.log(`   [中止] ${mism.join(' / ')}`); aborted++; log.push({ id: row.id, result: 'aborted', mism }); return; }
  const next = desc.replace(oldMark, () => newMark);
  const payload = { url: row.to, description: next };
  console.log(`   updatedAt ${before.updatedAt}・url: ${row.from} → ${row.to}`);
  console.log(`   description: 「${oldMark}」1 回 → 置換（${desc.length} → ${next.length} 字・差は URL の長さの差 ${row.to.length - row.from.length}）`);
  console.log(`   置換後の全文: ${JSON.stringify(next)}`);
  if (DRY) { patched++; log.push({ id: row.id, result: 'dry', before: { url: before.url, description: desc, updatedAt: before.updatedAt }, payload }); return; }
  await api('PATCH', `${EP}/${row.id}`, payload);
  await sleep(900);
  const after = await api<Rec>('GET', `${EP}/${row.id}`);
  const bad: string[] = [];
  for (const k of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (['updatedAt', 'revisedAt'].includes(k)) continue;
    if (k in payload) { if (norm(after[k]) !== norm((payload as Record<string, unknown>)[k])) bad.push(`${k}: 送信値と不一致`); }
    else if (norm(before[k]) !== norm(after[k])) bad.push(`${k}: 送っていないのに変化`);
  }
  console.log(`   #106: ${bad.length === 0 ? `✓ 送信 2 field 一致・他 field 変化 0（updatedAt ${after.updatedAt}）` : `★NG ${bad.join(' / ')}`}`);
  if (bad.length === 0) patched++; else failed++;
  log.push({ id: row.id, result: bad.length ? 'failed' : 'patched', check: bad, before: { url: before.url, description: desc, updatedAt: before.updatedAt }, after: { url: after.url, description: after.description, updatedAt: after.updatedAt } });
}

async function main(): Promise<void> {
  const rows = ROWS.filter((r) => ONLY.size === 0 || ONLY.has(r.id));
  if (ONLY.size && rows.length !== ONLY.size) { console.log(`[中止] --only に表に無い id: ${[...ONLY].filter((x) => !ROWS.some((r) => r.id === x)).join('・')}`); process.exit(1); }
  console.log(`[links 四半期 2027-01-01] mode=${DRY ? 'DRY-RUN' : '本実行'}・対象 ${rows.map((r) => r.id).join('・')}`);
  for (const r of rows) await run(r);
  console.log(`\n[done] PATCH ${patched} / skip ${skipped} / 中止 ${aborted} / 失敗 ${failed}`);
  console.log(`[microCMS 呼び出し] ${Object.entries(calls).map(([m, c]) => `${m} ${c}`).join('・')}`);
  if (LOG_PATH) fs.writeFileSync(LOG_PATH, JSON.stringify(log, null, 2));
  if (aborted || failed) process.exit(2);
}
main().catch((e) => { console.error(String(e).replace(KEY!, '***')); process.exit(1); });

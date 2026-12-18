#!/usr/bin/env tsx
/**
 * scripts/post-policy-events-2026-12-18b.ts — 週次政策 12/18 の追い便・経産省の翌週の会議（policy-events POST 3・うち任意 ③／PATCH なし）
 *
 * 原稿: OneDrive 03_5月13日朝_実行/週次政策_policy-calendar投入_2026-12-18b_経産省追い便.md（§2）。_QUEUE.md 205 行。
 * 値の正: 同名 .data.json（post[]・patch[] は空・sha256 の先頭 16 桁 c79116cb23245272）。リポには reports/weekly-policy-2026-12-18b.data.json として写す。
 * 型: scripts/post-policy-events-2026-12-18.ts の写し（PATCH の処理は残すが patch[] は空）。出典はすべて経産省（素の curl は 403＝生死確認はしない。原稿 §1 の逐語を正とする）。
 *   事前の重複確認は原稿 §2 手順 1(b) のとおり欄ごとに見る（① sourceUrl に「20261221_1k」または title に「電力安定供給」と「第9回」／
 *   ② sourceUrl に「20261225_3k」または title に「第27回」と「同時市場」／③ sourceUrl に「20261224_2k」または title に「第121回」と「調達価格」）。
 *   事前の重複確認（#87）を全件 GET の中で行う。title の語の組が既存にあれば、その POST は作らずに中止。slug が既にあれば skip。
 *   ★時刻の判定: 実行時刻が各行の _startJst の 30 分前を過ぎていたら、その行は書かずに中止（原稿 §2）。
 *   ★この JSON の post[] は optional ではなく required を持つ（③ が required: false＝任意）。読み込みの直後に optional = !required に直す。
 *
 * ★R32（落とし穴 #125）: 既定は dry run。本実行は --apply を明示したときだけ（--dry-run は受け付けて無視＝既定と同じ）。
 * ★id は slug から解決する。原稿の id と違えば解決結果を正とし、ログに併記する。
 * ★#106: eventType / status / category は配列で送り、v4 スキーマの選択肢に実在する値だけ。kind / relatedTopics / eventTopics は []。
 *   endDate は JSON にある行だけ。registrationDeadline は送らない。
 * ★#122: description は textArea。置換は置換元が description 内でちょうど 1 回出現するときだけ。
 *
 * 実行: set -a && . ./.env.local && set +a && npx tsx scripts/post-policy-events-2026-12-18b.ts [--apply] [--skip-optional] [--exclude=③] [--only=①,②] [--data=…] [--log=…]
 *   「…時点」の文は無い（--asof は使わない）。
 */
import * as fs from 'node:fs';
export {};

const DOMAIN = process.env.MICROCMS_SERVICE_DOMAIN ?? 'bess-net';
const KEY = process.env.MICROCMS_API_KEY;
if (!KEY) { console.error('MICROCMS_API_KEY 未設定'); process.exit(1); }
const ARGV = process.argv;
const DRY = !ARGV.includes('--apply');
const SKIP_OPTIONAL = ARGV.includes('--skip-optional');
// --exclude=①,A,B: 一次（sourceUrl）を読めなかった行を書かない（原稿 §4 手順 3「WebFetch で読めなければ…その行は書かない」）
const EXCLUDE = new Set((ARGV.find((a) => a.startsWith('--exclude='))?.slice(10) ?? '').split(',').map((x) => x.trim()).filter(Boolean));
// --only=①,A,B: この行だけを対象にする（追い便 11/14・_QUEUE.md 112 行）。指定が無ければ全行
const ONLY = new Set((ARGV.find((a) => a.startsWith('--only='))?.slice(7) ?? '').split(',').map((x) => x.trim()).filter(Boolean));
// --asof=YYYY-MM-DD: POST の description の「…時点」の日付を、その日（＝実行日 JST）に置き換えて送る（追い便 ■2）。
//   実行日（JST）が指定日と違えば、その POST は書かずに中止。置換元が description 内でちょうど 1 回のときだけ置換。JSON は書き換えない。
const ASOF = ARGV.find((a) => a.startsWith('--asof='))?.slice(7);
const jp = (d: string) => `${Number(d.slice(0, 4))}年${Number(d.slice(5, 7))}月${Number(d.slice(8, 10))}日`;
// 12/18 追い便の POST には「…時点」が無い。--asof の置換先は無し
const ASOF_REPLACE: Record<string, { from: string; to: (d: string) => string }> = {};
void jp;
const todayJst = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
const DATA_PATH = ARGV.find((a) => a.startsWith('--data='))?.slice(7) ?? 'reports/weekly-policy-2026-12-18b.data.json';
const LOG_PATH = ARGV.find((a) => a.startsWith('--log='))?.slice(6);
const EP = `https://${DOMAIN}.microcms.io/api/v1/policy-events`;

type Rec = Record<string, unknown> & { id: string; slug: string };
type PostRow = Record<string, unknown> & { slug: string; _no: string; optional: boolean };
// 手順 1(b): 欄ごとの語の組（すべて含む）を持つ既存レコードがあれば、その POST は作らない（原稿 §2）
//   ① sourceUrl に「20261221_1k」、または title に「電力安定供給」と「第9回」
//   ② sourceUrl に「20261225_3k」、または title に「第27回」と「同時市場」
//   ③ sourceUrl に「20261224_2k」、または title に「第121回」と「調達価格」
//   ★回の番号だけを語にしない＝回＋会議名の組で照らす（11/20 の教訓）
type DupCombo = { field: 'title' | 'sourceUrl'; terms: string[] };
const DUP_TERMS: Record<string, DupCombo[]> = {
  'meti-denryoku-anteikyoukyu-wg-9-2026-12': [
    { field: 'sourceUrl', terms: ['20261221_1k'] },
    { field: 'title', terms: ['電力安定供給', '第9回'] },
  ],
  'meti-douji-shijou-kentoukai-27-2026-12': [
    { field: 'sourceUrl', terms: ['20261225_3k'] },
    { field: 'title', terms: ['第27回', '同時市場'] },
  ],
  'meti-chotatsu-kakaku-121-2026-12': [
    { field: 'sourceUrl', terms: ['20261224_2k'] },
    { field: 'title', terms: ['第121回', '調達価格'] },
  ],
};
const dupBlocked = new Map<string, string[]>();
type Patch = {
  key: string;
  required: boolean;
  slug: string;
  id: string;
  updatedAt: string;
  expected: { status: string[]; sourceUrl: string; descLen: number; title?: string };
  set: Record<string, unknown>;
  replace: { from: string; to: string }[];
};
const data = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8')) as { post: PostRow[]; patch: Patch[] };
// 無い set は空として扱う（12/11 の 1 行を残す。この便の patch[] は空）
for (const p of data.patch ?? []) p.set ??= {};
data.patch ??= [];
// この便の post[] は optional ではなく required を持つ（③ が required: false）。optional = !required に直す
for (const r of data.post) if (r.optional === undefined && typeof r.required === 'boolean') r.optional = !r.required;
// 時刻の判定（原稿 §2）: 実行時刻が _startJst の 30 分前を過ぎていたら、その行は書かない
const tooLate = (row: PostRow): string | null => {
  const s = row._startJst;
  if (typeof s !== 'string') return null;
  const cutoff = new Date(s).getTime() - 30 * 60_000;
  return Date.now() > cutoff ? new Date(cutoff + 9 * 3600_000).toISOString().replace('T', ' ').slice(0, 16) + ' JST' : null;
};

const calls: Record<string, number> = {};
const log: Record<string, unknown>[] = [];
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
const bySlug = async (slug: string): Promise<Rec | null> =>
  (await api<{ contents: Rec[] }>('GET', `${EP}?filters=slug[equals]${encodeURIComponent(slug)}&limit=1`)).contents[0] ?? null;
const byId = (id: string) => api<Rec>('GET', `${EP}/${id}`);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const norm = (v: unknown) => JSON.stringify(v === undefined || v === '' ? null : v);
const count = (s: string, w: string) => (w ? s.split(w).length - 1 : 0);

// v4 スキーマの選択肢（scripts/microcms-schema-policy-events-v4-2026-08-27.json）＝ #106 の実在確認
const SELECTS: Record<string, string[]> = {
  eventType: ['法改正', 'パブコメ', '重要会議', 'オークション', '公表', '展示会', 'セミナー', 'シンポジウム', '学会', '業界団体総会'],
  status: ['予定', '進行中', '終了'],
  category: ['容量市場', '需給調整市場', '長期脱炭素オークション', 'パブコメ', '重要会議', '補助金', '法改正', '公表'],
};
const POST_FIELDS = ['slug', 'title', 'eventDate', 'endDate', 'eventType', 'issuer', 'description', 'sourceUrl', 'status', 'category', 'kind', 'relatedTopics', 'eventTopics'];

let posted = 0, patched = 0, skipped = 0, failed = 0, aborted = 0;

function payloadOf(row: PostRow): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of POST_FIELDS) if (k in row) out[k] = row[k];
  return out;
}
function checkSelects(row: Record<string, unknown>, tag: string): string[] {
  const bad: string[] = [];
  for (const [k, opts] of Object.entries(SELECTS)) {
    if (!(k in row)) continue;
    const v = row[k];
    if (!Array.isArray(v)) { bad.push(`${tag}.${k} が配列でない`); continue; }
    for (const x of v) if (!opts.includes(String(x))) bad.push(`${tag}.${k}「${x}」は選択肢に無い`);
  }
  return bad;
}
const sameDate = (got: unknown, sent: unknown) => {
  const g = String(got ?? '');
  return g.slice(0, 10) === String(sent) || (g !== '' && new Date(g).toISOString().slice(0, 10) === String(sent));
};

async function tally(label: string): Promise<{ total: number; seisaku: number; gyokai: number }> {
  const all: Rec[] = [];
  for (let off = 0; ; off += 100) {
    const r = await api<{ contents: Rec[] }>('GET', `${EP}?limit=100&offset=${off}&fields=id,slug,kind,title,sourceUrl&orders=-publishedAt,-createdAt`);
    all.push(...r.contents);
    if (r.contents.length < 100) break;
  }
  if (new Set(all.map((x) => x.id)).size !== all.length) console.log(`  ★[${label}] 全件 GET に id の重複がある（#124）`);
  if (label === '前') {
    for (const [slug, combos] of Object.entries(DUP_TERMS)) {
      // 同じ slug のレコード（＝この便で作ったもの）は重なりに数えない。再実行では slug 既存の skip に進む（冪等）
      const hits = all.filter((x) => x.slug !== slug && combos.some((c) => c.terms.every((w) => String(x[c.field] ?? '').includes(w))));
      const same = all.filter((x) => x.slug === slug);
      console.log(`  重複確認 ${slug}: slug ${same.length} 件・${combos.map((c) => `${c.field} に ${c.terms.join('＋')}`).join('／')} ${hits.length} 件${hits.length ? `（${hits.map((h) => `${h.slug}「${h.title}」`).join('・')}）` : ''}`);
      if (hits.length) dupBlocked.set(slug, hits.map((h) => String(h.slug)));
    }
  }
  const gyokai = all.filter((x) => Array.isArray(x.kind) && (x.kind as string[]).includes('業界')).length;
  const out = { total: all.length, seisaku: all.length - gyokai, gyokai };
  console.log(`[${label}] policy-events 全 ${out.total} 件（kind 未設定 ${out.seisaku}・業界 ${out.gyokai}）`);
  return out;
}

async function runPost(row: PostRow): Promise<void> {
  console.log(`\n■ POST ${row._no} ${row.slug}${row.optional ? '（任意）' : ''}`);
  const late = tooLate(row);
  if (late) { console.log(`   [中止] 実行時刻が開始の 30 分前（${late}）を過ぎている（原稿 §2 の時刻の判定）`); aborted++; log.push({ kind: 'post', slug: row.slug, result: 'aborted_too_late', cutoff: late }); return; }
  console.log(`   時刻の判定: 開始 ${row._startJst}・30 分前まで書いてよい → 実行時刻（JST ${new Date(Date.now() + 9 * 3600_000).toISOString().replace('T', ' ').slice(0, 19)}）は前＝可`);
  if (dupBlocked.has(row.slug)) { console.log(`   [中止] title の語が既存と重なる: ${dupBlocked.get(row.slug)!.join('・')}`); aborted++; log.push({ kind: 'post', slug: row.slug, result: 'aborted_dup_title', hits: dupBlocked.get(row.slug) }); return; }
  const cur = await bySlug(row.slug);
  if (cur) { console.log(`   [skip] 既存あり（id=${cur.id}）`); skipped++; log.push({ kind: 'post', slug: row.slug, result: 'skip_exists', id: cur.id }); return; }
  const payload = payloadOf(row);
  if (ASOF) {
    const ar = ASOF_REPLACE[row._no];
    if (ar) {
      const today = todayJst();
      if (today !== ASOF) { console.log(`   [中止] --asof=${ASOF} だが実行日（JST）は ${today}（「…時点」を確かめ直してから流す）`); aborted++; log.push({ kind: 'post', slug: row.slug, result: 'aborted_asof_date', asof: ASOF, today }); return; }
      const desc = String(payload.description);
      const n = count(desc, ar.from);
      if (n !== 1) { console.log(`   [中止] 「…時点」の置換元が ${n} 回（一意でない）`); aborted++; log.push({ kind: 'post', slug: row.slug, result: 'aborted_asof_count', n }); return; }
      const to = ar.to(ASOF);
      payload.description = desc.replace(ar.from, () => to);
      console.log(`   「…時点」: 「${ar.from}」→「${to}」（description ${desc.length}→${String(payload.description).length} 字）`);
    }
  }
  console.log(`   title: ${payload.title}`);
  console.log(`   eventDate: ${payload.eventDate}${payload.endDate ? `／endDate: ${payload.endDate}` : ''}・status ${norm(payload.status)}・description ${String(payload.description).length} 字`);
  if (DRY) { posted++; log.push({ kind: 'post', slug: row.slug, result: 'dry', payload }); return; }
  const res = await api<{ id: string }>('POST', EP, payload);
  await sleep(900);
  const after = await byId(res.id);
  const diffs: string[] = [];
  for (const [k, v] of Object.entries(payload)) {
    const got = after[k];
    const same = k === 'eventDate' || k === 'endDate' ? sameDate(got, v) : norm(got) === norm(v);
    if (!same) diffs.push(`${k}: 送信=${norm(v).slice(0, 60)} 保存=${norm(got).slice(0, 60)}`);
  }
  console.log(diffs.length === 0 ? `   #106: ✓ 全 ${Object.keys(payload).length} field 一致（id=${res.id}）` : `   #106: ★差分 ${diffs.length} 件 → ${diffs.join(' / ')}`);
  if (diffs.length === 0) posted++; else failed++;
  log.push({ kind: 'post', slug: row.slug, id: res.id, result: diffs.length ? 'failed' : 'posted', diffs, after });
}

async function runPatch(p: Patch): Promise<void> {
  console.log(`\n■ PATCH ${p.key} ${p.slug}${p.required ? '' : '（任意）'}`);
  const found = await bySlug(p.slug);
  if (!found) { console.log('   [中止] slug が存在しない'); aborted++; log.push({ kind: 'patch', key: p.key, result: 'aborted', reason: 'no slug' }); return; }
  if (found.id !== p.id) console.log(`   ★slug→id の解決結果（${found.id}）が原稿の id（${p.id}）と違う → 解決結果を正とする`);
  else console.log(`   id: ${found.id}（slug から解決・原稿の id と一致）`);
  const before = await byId(found.id);
  const desc = String(before.description ?? '');

  // 既に適用済みか（set の値・置換後の文が揃っている）
  const setDone = Object.entries(p.set).every(([k, v]) => norm(before[k]) === norm(v));
  const repDone = p.replace.every((r) => desc.includes(r.to) && (r.to.includes(r.from) || !desc.includes(r.from)));
  if (setDone && repDone) { console.log('   [skip] 全項目が適用済み（冪等）'); skipped++; log.push({ kind: 'patch', key: p.key, id: found.id, result: 'skip_idempotent' }); return; }

  // 期待値（原稿＝本番の埋め込みデータ）との照合。updatedAt も含め 1 項目でも違えば中止（原稿 §4 手順 1(c)）
  const e = p.expected;
  const mism: string[] = [];
  if (before.updatedAt !== p.updatedAt) mism.push(`updatedAt 現在=${before.updatedAt} 期待=${p.updatedAt}`);
  if (norm(before.status) !== norm(e.status) && !(p.set.status && norm(before.status) === norm(p.set.status))) mism.push(`status 現在=${norm(before.status)} 期待=${norm(e.status)}`);
  if (before.sourceUrl !== e.sourceUrl && !(p.set.sourceUrl && before.sourceUrl === p.set.sourceUrl)) mism.push(`sourceUrl 現在=${before.sourceUrl}`);
  if (desc.length !== e.descLen) mism.push(`description ${desc.length} 字（期待 ${e.descLen} 字）`);
  if (e.title !== undefined && before.title !== e.title && !(p.set.title && before.title === p.set.title)) mism.push(`title 現在=${before.title}`);
  if (mism.length) { console.log(`   [中止] 現在値が原稿の期待値と違う: ${mism.join(' / ')}`); aborted++; log.push({ kind: 'patch', key: p.key, id: found.id, result: 'aborted', mism }); return; }

  const payload: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(p.set)) {
    if (norm(before[k]) === norm(v)) { console.log(`   ${k}: ${norm(v)} [同値・skip]`); continue; }
    payload[k] = v;
    console.log(`   ${k}: 前 ${norm(before[k])} → 後 ${norm(v)}`);
  }
  let next = desc;
  for (const [i, r] of p.replace.entries()) {
    if (next.includes(r.to) && (r.to.includes(r.from) || !next.includes(r.from))) { console.log(`   置換${i + 1}: 適用済み（冪等）`); continue; }
    const n = count(next, r.from);
    if (n !== 1) { console.log(`   [中止] 置換${i + 1}: 置換元が ${n} 回（一意でない）`); aborted++; log.push({ kind: 'patch', key: p.key, id: found.id, result: 'aborted', reason: `replace${i + 1} count ${n}` }); return; }
    next = next.replace(r.from, () => r.to);
    console.log(`   置換${i + 1}: 置換元 1 回 → 置換`);
  }
  if (next !== desc) payload.description = next;
  if (Object.keys(payload).length === 0) { console.log('   [skip] 変更なし（冪等）'); skipped++; log.push({ kind: 'patch', key: p.key, id: found.id, result: 'skip_idempotent' }); return; }
  const afterLen = (p as unknown as { _afterLen?: number })._afterLen;
  console.log(`   送る field: ${Object.keys(payload).join('・')}${payload.description ? `（description ${desc.length}→${String(payload.description).length}字・原稿の置換後 ${afterLen} 字${afterLen === String(payload.description).length ? '＝一致' : '★不一致'}）` : ''}`);
  if (payload.description) console.log(`   置換後の全文: ${payload.description}`);
  if (DRY) { patched++; log.push({ kind: 'patch', key: p.key, id: found.id, result: 'dry', payload, before: Object.fromEntries(Object.keys(payload).map((k) => [k, before[k]])) }); return; }
  await api('PATCH', `${EP}/${found.id}`, payload);
  await sleep(900);
  const after = await byId(found.id);
  const bad: string[] = [];
  for (const k of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (['updatedAt', 'revisedAt'].includes(k)) continue;
    if (k in payload) { if (norm(after[k]) !== norm(payload[k])) bad.push(`${k}: 送信値と不一致`); }
    else if (norm(before[k]) !== norm(after[k])) bad.push(`${k}: 送っていないのに変化`);
  }
  console.log(`   #106/#122: ${bad.length === 0 ? `✓ 送信 ${Object.keys(payload).length} field 一致・他 field 変化 0` : `★NG ${bad.join(' / ')}`}`);
  if (bad.length === 0) patched++; else failed++;
  log.push({ kind: 'patch', key: p.key, id: found.id, result: bad.length ? 'failed' : 'patched', check: bad, before: Object.fromEntries(Object.keys(payload).map((k) => [k, before[k]])), after: Object.fromEntries(Object.keys(payload).map((k) => [k, after[k]])) });
}

async function main(): Promise<void> {
  console.log(`[週次政策 2026-12-18b 経産省追い便 policy-events] mode=${DRY ? 'DRY-RUN' : '本実行'}${SKIP_OPTIONAL ? '・任意は skip' : ''} data=${DATA_PATH}`);
  const posts = data.post.filter((r) => !(SKIP_OPTIONAL && r.optional) && !EXCLUDE.has(r._no) && (ONLY.size === 0 || ONLY.has(r._no)));
  const patches = data.patch.filter((p) => !(SKIP_OPTIONAL && !p.required) && !EXCLUDE.has(p.key) && (ONLY.size === 0 || ONLY.has(p.key)));
  if (EXCLUDE.size) console.log(`--exclude: ${[...EXCLUDE].join('・')} は書かない（一次を読めなかった）`);
  if (ONLY.size) {
    const known = new Set([...data.post.map((r) => r._no), ...data.patch.map((p) => p.key)]);
    const unknown = [...ONLY].filter((x) => !known.has(x));
    if (unknown.length) { console.log(`[中止] --only に原稿に無い行: ${unknown.join('・')}`); process.exit(1); }
    console.log(`--only: ${[...ONLY].join('・')} だけ（POST ${posts.map((r) => r._no).join('・') || 'なし'}・PATCH ${patches.map((p) => p.key).join('・') || 'なし'}）`);
  }
  if (ASOF) console.log(`--asof: ${ASOF}（実行日 JST ${todayJst()}）`);
  const bad = [...posts.flatMap((r) => checkSelects(r, r.slug)), ...patches.flatMap((p) => checkSelects(p.set, p.key))];
  if (bad.length) { console.log(`[中止] #106 選択肢の不実在: ${bad.join(' / ')}`); process.exit(1); }
  console.log(`#106: POST ${posts.length} 件・PATCH ${patches.length} 件の select はすべて v4 の選択肢に実在・配列`);
  await tally('前');
  for (const r of posts) await runPost(r);
  for (const p of patches) await runPatch(p);
  if (!DRY) await tally('後');
  console.log(`\n[done] POST ${posted} / PATCH ${patched} / skip ${skipped} / 中止 ${aborted} / 失敗 ${failed}`);
  console.log(`[microCMS 呼び出し] ${Object.entries(calls).map(([m, n]) => `${m} ${n}`).join('・')}`);
  if (LOG_PATH) fs.writeFileSync(LOG_PATH, JSON.stringify(log, null, 2));
  if (aborted || failed) process.exit(2);
}
main().catch((e) => { console.error(e); process.exit(1); });

#!/usr/bin/env tsx
/**
 * scripts/verify-jepx-dashboard.ts — /market/jepx の「直近 30 日の動きと、値差の試算」の検査（2026-12-07・模擬データの置き換えの便・prebuild）
 *
 * 1. 値差の試算の式（arbitrageDay・arbitrageSummary）を、手で計算した値と照らす。
 * 2. 合成の系列で: 集計した日より後の日を出さない・日は古い順で最大 30 日・月はそろった月だけで最大 12 か月・
 *    最後の日が月末ならその月も入る・欠けのある月の平均は null。
 * 3. 生成物（src/lib/generated/jepx-dashboard.json）が、src/data/eic の系列からこの場で作り直したものと同じ。
 *    日ごとの値は元の系列の値そのまま（丸めない）。月ごとの平均を、関数を通さない素朴な計算で数え直して同じ。
 * 4. 模擬データを画面に戻さない: src/app と src/components のどのファイルも、src/data/jepx-history と src/lib/jepx-analyzer を
 *    import していない。/market/jepx のページと JEPXDashboard に「モック」「デモデータ」「模擬」の語が無い。
 * 5. src/lib/jepx-dashboard.ts が、ほかのファイルを import していない（ブラウザの部品から読むので、データを連れてこない）。
 * 6. 英語版（/en/market/jepx・2026-12-12）: エリアの英語の名前が 10 か所そろい、かな・漢字が無い。ページの文字（コメントを除く）の
 *    かな・漢字は、日本語のページへのリンクの名前など決まったものだけ（訳し漏れを拾う）。jepx.jp へのリンクはトップだけ。模擬データの語が無い。
 *
 * microCMS・ネットには出ない。問題があれば exit 1＝ビルドで落ちる。
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  DASH_AREAS,
  DASH_DAYS,
  DASH_MONTHS,
  DASH_SERIES_PREFIX,
  arbitrageDay,
  arbitrageSummary,
  buildJepxDashData,
  compareAreas,
  dashSeriesIds,
  type DashSeriesLike,
  type JepxDashData,
} from '../src/lib/jepx-dashboard';
import { WEEKLY_AREA_LABEL_EN } from '../src/lib/market-weekly-en';
export {};

const TAG = '[verify:jepx-dashboard]';
const problems: string[] = [];
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const eq = (label: string, got: unknown, want: unknown) => {
  if (!same(got, want)) problems.push(`${label}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`);
};
const near = (label: string, got: number | null, want: number) => {
  if (got === null || Math.abs(got - want) > 1e-6) problems.push(`${label}: got ${got} want ${want}`);
};

// 1. 式
near('式: 高い 20・安い 5・10MWh・85%', arbitrageDay(20, 5, 10, 0.85), 10 * 1000 * (20 - 5 / 0.85));
near('式: 効率 100% なら 容量 × 1,000 × 値差', arbitrageDay(20, 5, 10, 1), 150000);
eq('式: 差額が負の日は 0', arbitrageDay(10, 9, 10, 0.85), 0);
eq('式: 値が無い日は null', [arbitrageDay(null, 5, 10, 0.85), arbitrageDay(20, null, 10, 0.85)], [null, null]);
eq('式: 入力がおかしいときは null', [arbitrageDay(20, 5, 0, 0.85), arbitrageDay(20, 5, 10, 0), arbitrageDay(20, 5, 10, 1.2)], [null, null, null]);
{
  const days = [
    { date: '2026-12-01', spot: 12, high8: 20, low8: 5, spread8: 15, spread4: 18 },
    { date: '2026-12-02', spot: 10, high8: 10, low8: 9, spread8: 1, spread4: 2 },
    { date: '2026-12-03', spot: 11, high8: null, low8: null, spread8: null, spread4: null },
  ];
  const s = arbitrageSummary(days, 10, 1);
  eq('まとめ: 日数・0 の日', [s.days, s.zeroDays], [2, 0]);
  near('まとめ: 合計', s.total, 150000 + 10000);
  near('まとめ: 1 日あたり', s.avgPerDay, 80000);
  eq('まとめ: 最も大きい日・小さい日', [s.best?.date, s.worst?.date], ['2026-12-01', '2026-12-02']);
  near('まとめ: 値差の平均', s.avgSpread8, 8);
  const s2 = arbitrageSummary(days, 10, 0.85);
  eq('まとめ: 85% だと 12/2 は 0', [s2.zeroDays, s2.worst?.value], [1, 0]);
  eq('まとめ: 値が 1 日も無い', arbitrageSummary([days[2]], 10, 0.85).avgPerDay, null);
}

// 2. 合成の系列
{
  const mk = (from: string, n: number, base: number): DashSeriesLike['points'] =>
    Array.from({ length: n }, (_, i) => {
      const d = new Date(`${from}T00:00:00Z`);
      d.setUTCDate(d.getUTCDate() + i);
      return { date: d.toISOString().slice(0, 10), value: base + i };
    });
  const series: DashSeriesLike[] = [];
  for (const a of DASH_AREAS) {
    series.push({ id: `${DASH_SERIES_PREFIX.spot}${a}`, points: mk('2025-10-01', 430, 1) }); // 2025-10-01〜2026-12-04
    series.push({ id: `${DASH_SERIES_PREFIX.spread8}${a}`, points: mk('2025-10-01', 430, 0) });
  }
  const d1 = buildJepxDashData(series, '2026-12-01', ['出典: x']);
  eq('合成: 集計した日より後の日を出さない', d1.days[d1.days.length - 1], '2026-12-01');
  eq('合成: 日は最大 30 日・古い順', [d1.days.length, d1.days[0], [...d1.days].sort().join() === d1.days.join()], [DASH_DAYS, '2026-11-02', true]);
  eq('合成: 月は 12 か月・最後はそろった前の月', [d1.months.length, d1.months[0], d1.months[d1.months.length - 1]], [DASH_MONTHS, '2025-12', '2026-11']);
  const d2 = buildJepxDashData(series, '2026-11-30', ['出典: x']);
  eq('合成: 最後の日が月末なら、その月も入る', d2.months[d2.months.length - 1], '2026-11');
  const d3 = buildJepxDashData(series, '2026-11-29', ['出典: x']);
  eq('合成: 月の途中なら、その月は入らない', d3.months[d3.months.length - 1], '2026-10');
  // 2026-11 の平均: 値は 1 + 日数（2025-10-01 を 0 日目として）。11/1 は 396 日目 → 397〜426 の平均 = 411.5
  near('合成: 月の平均', d1.monthly.tokyo[d1.monthly.tokyo.length - 1].spot, 411.5);
  const holed = series.map((s) => (s.id === 'jepx-spot-tokyo' ? { ...s, points: s.points.filter((p) => p.date !== '2026-11-15') } : s));
  const d4 = buildJepxDashData(holed, '2026-12-01', ['出典: x']);
  eq('合成: 欠けのある月の平均は null（日数は出す）', [d4.monthly.tokyo[11].spot, d4.monthly.tokyo[11].days, d4.monthly.kansai[11].days], [null, 29, 30]);
  eq('合成: 値が無い指標は null', d1.daily.tokyo[0].high8, null);
  eq('合成: 系列が 1 本も無い', buildJepxDashData([], '2026-12-01', []).days.length, 0);
}

// 3. 生成物
const EIC = path.join(process.cwd(), 'src', 'data', 'eic');
const series: DashSeriesLike[] = [];
for (const id of dashSeriesIds()) {
  try {
    const s = JSON.parse(fs.readFileSync(path.join(EIC, `${id}.json`), 'utf8')) as DashSeriesLike;
    if (s.id === id && Array.isArray(s.points) && s.points.length > 0) series.push(s);
  } catch {
    /* 読めない系列は、生成のときと同じく入れない */
  }
}
const generated = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src', 'lib', 'generated', 'jepx-dashboard.json'), 'utf8')) as JepxDashData;
if (!/^\d{4}-\d{2}-\d{2}$/.test(generated.run_date ?? '')) problems.push('生成物: 集計した日（run_date）が無い');
const rebuilt = buildJepxDashData(series, generated.run_date, generated.notice_lines ?? []);
if (!same(rebuilt, generated)) problems.push('生成物が、この場で作り直したものと違う');
if (generated.days.length > DASH_DAYS || generated.months.length > DASH_MONTHS) problems.push(`生成物: 日 ${generated.days.length}・月 ${generated.months.length}（多すぎる）`);
for (const d of generated.days) if (d > generated.run_date) problems.push(`生成物: 集計した日より後の日 ${d}`);
if (generated.days.length > 0 && (!Array.isArray(generated.notice_lines) || !generated.notice_lines.some((l) => /出典|出所/.test(l)))) problems.push('生成物: 出所の行（notice_lines）が無い');

let checked = 0;
const raw = new Map(series.map((s) => [s.id, new Map(s.points.map((p) => [p.date, p.value]))]));
for (const a of DASH_AREAS) {
  for (const day of generated.daily[a] ?? []) {
    for (const m of Object.keys(DASH_SERIES_PREFIX) as Array<keyof typeof DASH_SERIES_PREFIX>) {
      const v = raw.get(`${DASH_SERIES_PREFIX[m]}${a}`)?.get(day.date);
      const want = typeof v === 'number' ? v : null;
      if (day[m] !== want) problems.push(`日 ${day.date} ${a} ${m}: 生成物 ${day[m]}・元の系列 ${want}`);
      checked++;
    }
    // 高い 8 コマ − 安い 8 コマ ＝ 4 時間ぶんの値差（元の系列どうしの関係。浮動小数の誤差まで）
    if (day.high8 !== null && day.low8 !== null && day.spread8 !== null && Math.abs(day.high8 - day.low8 - day.spread8) > 1e-6) problems.push(`日 ${day.date} ${a}: 高い 8 コマ ${day.high8} − 安い 8 コマ ${day.low8} ≠ 値差 ${day.spread8}`);
  }
  for (const mo of generated.monthly[a] ?? []) {
    const spot = raw.get(`${DASH_SERIES_PREFIX.spot}${a}`);
    const [y, m] = mo.ym.split('-').map(Number);
    const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
    let sum = 0;
    let cnt = 0;
    for (let d = 1; d <= n; d++) {
      const v = spot?.get(`${mo.ym}-${String(d).padStart(2, '0')}`);
      if (typeof v === 'number') {
        sum += v;
        cnt++;
      }
    }
    const want = cnt === n ? sum / cnt : null;
    if ((want === null ? mo.spot !== null : mo.spot === null || Math.abs(mo.spot - want) > 1e-9) || mo.days !== cnt) problems.push(`月 ${mo.ym} ${a}: 生成物 ${mo.spot}（${mo.days} 日）・数え直し ${want}（${cnt} 日）`);
    checked++;
  }
}
// エリアの比べは 10 か所・大きい順
if (generated.days.length > 0) {
  const cmp = compareAreas(generated.daily, 10, 0.85);
  if (cmp.length !== DASH_AREAS.length) problems.push(`エリアの比べが ${cmp.length} か所`);
  for (let i = 1; i < cmp.length; i++) if ((cmp[i - 1].summary.avgPerDay ?? -1) < (cmp[i].summary.avgPerDay ?? -1)) problems.push('エリアの比べが大きい順でない');
}

// 4. 模擬データを画面に戻さない
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? walk(path.join(d, x.name)) : /\.(tsx?|jsx?)$/.test(x.name) ? [path.join(d, x.name)] : []));
for (const f of [...walk('src/components'), ...walk('src/app')]) {
  const t = fs.readFileSync(f, 'utf8');
  if (/from ['"][^'"]*(data\/jepx-history|lib\/jepx-analyzer)['"]/.test(t)) problems.push(`${f}: 模擬データ（jepx-history・jepx-analyzer）を import している`);
}
for (const f of [path.join('src', 'app', 'market', 'jepx', 'page.tsx'), path.join('src', 'components', 'JEPXDashboard.tsx')]) {
  // コメントは見ない（経緯を書くため）。画面に出る文字だけ
  const t = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  for (const word of ['モック', 'デモデータ', '模擬']) if (t.includes(word)) problems.push(`${f}: 画面の文字に「${word}」`);
}

// 6. 英語版（/en/market/jepx）
const JP_CHARS = /[\u3040-\u30ff\u4e00-\u9fff]/;
for (const a of DASH_AREAS) {
  const label = (WEEKLY_AREA_LABEL_EN as Record<string, string | undefined>)[a];
  if (!label) problems.push(`英語版: エリア ${a} の英語の名前が無い`);
  else if (JP_CHARS.test(label)) problems.push(`英語版: エリア ${a} の英語の名前に日本語の文字（${label}）`);
}
{
  const enPage = path.join('src', 'app', 'en', 'market', 'jepx', 'page.tsx');
  const t = fs.readFileSync(enPage, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
  // 日本語のまま出してよいもの（日本語のページへのリンクの名前・運営元の名前・日本語版への切り替え）
  const ALLOWED_JA = ['日本語', 'JEPX スポット価格ハブ', '蓄電所マーケット月報', '蓄電池 IRR シミュレーター', '一般社団法人エネルギー情報センター'];
  let rest = t;
  for (const w of ALLOWED_JA) rest = rest.split(w).join(' ');
  for (const m of rest.matchAll(/[^<>{}"'`\n]*[\u3040-\u30ff\u4e00-\u9fff][^<>{}"'`\n]*/g)) {
    problems.push(`英語版: 決まったもの以外の日本語の文字（${m[0].trim().slice(0, 40)}）`);
  }
  for (const m of t.matchAll(/https?:\/\/(?:www\.)?jepx\.jp[^\s"'`)]*/g)) if (m[0] !== 'https://www.jepx.jp/') problems.push(`英語版: JEPX のトップ以外へのリンク（${m[0]}）`);
  for (const word of ['モック', 'デモデータ', '模擬', 'mock', 'demo data']) if (t.toLowerCase().includes(word.toLowerCase())) problems.push(`英語版: 画面の文字に「${word}」`);
  if (!/<main[^>]*lang="en"/.test(t)) problems.push('英語版: main に lang="en" が無い');
}

// 5. jepx-dashboard.ts は何も import しない
const libText = fs.readFileSync(path.join('src', 'lib', 'jepx-dashboard.ts'), 'utf8');
if (/^\s*import\s/m.test(libText)) problems.push('src/lib/jepx-dashboard.ts が、ほかのファイルを import している（ブラウザの部品から読むので、何も連れてこない）');

console.log(`${TAG} 日 ${generated.days.length} 日（${generated.days[0] ?? '—'}〜${generated.days[generated.days.length - 1] ?? '—'}）・月 ${generated.months.length} か月・集計した日 ${generated.run_date}・照らした値 ${checked} 個`);
if (problems.length) {
  console.error(`${TAG} NG ${problems.length}`);
  for (const p of problems.slice(0, 30)) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`${TAG} ok   値差の試算の式・日と月の取り出し方（集計した日まで・そろった月だけ）・生成物は作り直しと同じ・日ごとの値は元の系列と同じ・月の平均は数え直しと同じ・模擬データを import していない・英語版の名前と文字`);

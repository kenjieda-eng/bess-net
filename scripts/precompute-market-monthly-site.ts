#!/usr/bin/env tsx
/**
 * scripts/precompute-market-monthly-site.ts — 蓄電所マーケット月報の「当サイトの一覧から」の節を作る（月報便その2・2026-12-07）
 *
 * prebuild で build:market-monthly の後に走る（build:market-monthly-site）。
 * 号がある月（src/lib/generated/market-monthly.json の months）ごとに、当サイトの 3 つの一覧から、その月のぶんを抜き出して
 * src/lib/generated/market-monthly-site.json に書く。ページは、この生成物だけを読む（描画のときに microCMS を読まない）。
 *
 *   - 蓄電所: microCMS の projects（サイトの一覧と同じ取得・同じ除外＝LIST_EXCLUDED_PROJECT_SLUGS）
 *   - 制度: microCMS の policy-events（サイトの政策・法制度カレンダーと同じ取得＝getAllPolicyEvents。除外と業界イベントの外しはその中）
 *   - 補助金: src/data/subsidies.json（prebuild の build:subsidies がもう作っている。ここでは microCMS を読み直さない）
 *     状態は、補助金カレンダーと同じ決め方（displaySubsidyStatus）で、集計した日の状態を入れる（市場のページの直しの便・2026-12-08）
 *
 * ★蓄電所か制度が 0 件のとき・補助金のファイルが無いときは exit 1（ビルドを止める）。
 *   一時的な読み込みの失敗で、号に「0 件」と出てしまうのを防ぐ（getAllPolicyEvents は失敗を空の配列で返すため、0 件を失敗として扱う）。
 *
 * 実行: npm run build:market-monthly-site（MICROCMS_API_KEY と MICROCMS_SERVICE_DOMAIN が要る）
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { getAllPolicyEvents, getAllProjects } from '../src/lib/microcms';
import { LIST_EXCLUDED_PROJECT_SLUGS } from '../src/lib/projects-excluded';
import { displaySubsidyStatus, subsidyDisplayName } from '../src/lib/subsidies-meta';
import { todayJst } from '../src/lib/eic-date';
import { buildMonthSite, isClosedSubsidyStatus, type MarketMonthlySiteFile, type SiteSubsidyLike } from '../src/lib/market-monthly-site';
export {};

const TAG = '[market-monthly-site]';
const MONTHLY = path.join(process.cwd(), 'src', 'lib', 'generated', 'market-monthly.json');
const SUBSIDIES = path.join(process.cwd(), 'src', 'data', 'subsidies.json');
const OUT = path.join(process.cwd(), 'src', 'lib', 'generated', 'market-monthly-site.json');

async function main(): Promise<void> {
  const months = (JSON.parse(fs.readFileSync(MONTHLY, 'utf8')) as { months: string[] }).months;

  const projects = (await getAllProjects()).filter((p) => !LIST_EXCLUDED_PROJECT_SLUGS.has(p.slug));
  const events = await getAllPolicyEvents();
  if (!fs.existsSync(SUBSIDIES)) {
    console.error(`${TAG} FAIL: src/data/subsidies.json が無い（build:subsidies が先に走っていない）`);
    process.exit(1);
  }
  const runDate = todayJst();
  const subsidies = (JSON.parse(fs.readFileSync(SUBSIDIES, 'utf8')) as Array<SiteSubsidyLike & { status?: string[] | null; start_iso?: string | null }>).map((s) => ({
    ...s,
    name: subsidyDisplayName(s.slug, s.name),
    displayStatus: displaySubsidyStatus({ ...s, status: Array.isArray(s.status) ? s.status : [] }, runDate),
  }));
  if (projects.length === 0 || events.length === 0) {
    console.error(`${TAG} FAIL: 蓄電所 ${projects.length} 件・制度 ${events.length} 件（0 件は読み込みの失敗として扱う）。号に「0 件」と出さないため、ビルドを止める`);
    process.exit(1);
  }

  const out: MarketMonthlySiteFile = { run_date: runDate, counts: { projects: projects.length, events: events.length, subsidies: subsidies.length }, months: {} };
  for (const m of months) out.months[m] = buildMonthSite({ projects, events, subsidies }, m);

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
  const latest = months[0] ? out.months[months[0]] : null;
  console.log(
    `${TAG} 号 ${months.length} 本・読んだ一覧: 蓄電所 ${projects.length}・制度 ${events.length}・補助金 ${subsidies.length}` +
      (latest ? `・最新号 ${latest.month}: 制度 ${latest.events.length} 件／運転開始 ${latest.started.length} 件（${latest.startedMw} MW）／加えた ${latest.added.total} 件／${latest.subsidyMonth} 締切の補助金 ${latest.subsidies.length} 件（うち ${runDate} の時点で受付を終えたもの ${latest.subsidies.filter((x) => isClosedSubsidyStatus(x.status)).length} 件）` : '') +
      ` → ${path.relative(process.cwd(), OUT)}（${fs.statSync(OUT).size.toLocaleString('en-US')} bytes）`,
  );
}
main().catch((e) => {
  console.error(`${TAG} FAIL:`, e instanceof Error ? e.message : e);
  process.exit(1);
});

/**
 * src/lib/market-monthly-site.ts — 蓄電所マーケット月報の「当サイトの一覧から」の節（月報便その2・2026-12-07）
 *
 * 何をするか
 * ----------
 * 号の月について、当サイトの 3 つの一覧から、その月のぶんを抜き出す:
 *   - 制度: 政策・法制度カレンダーで、日付（JST）がその月の出来事
 *   - 蓄電所: 全国の蓄電所一覧で、その月に運転を始めたもの／その月に一覧に加えたものの数
 *   - 補助金: 補助金カレンダーで、締切が次の月にあるもの
 *
 * 決まり
 * ------
 * - 「運転を始めた」は、状態が「稼働中」で、運転開始（cod）の月がその月のものだけ。
 *   cod が過去でも、状態が稼働中でなければ数えない（projects-cod.ts と同じ考え。遅れて未稼働のものを実現と言わない）。
 *   cod が「2026年度」「2026年」「2026年下期」のように月まで書いていないものは、どの月にも数えない。
 * - 「一覧に加えた」は、公開した日（publishedAt）を JST の日にして、その月のもの。
 * - 制度の日付は、microCMS の日付（UTC で入っている）を JST の日にして見る。
 * - 補助金は、随時受付・期日なしを入れない。締切の書き方は原文のまま出す（日まで決まっていない締切に、日を足さない）。
 * - 補助金の状態（市場のページの直しの便・2026-12-08）: 補助金カレンダーと同じ決め方（subsidies-meta.ts の displaySubsidyStatus）で、
 *   集計した日（run_date）の状態を、呼ぶ側が displayStatus に入れて渡す。ページは「受付終了」「採択結果公表」を分けて出す
 *   （172 行の申告: 期限より前に予算の上限で受付を終えた 2 件〔滋賀・岐阜〕が、受付中のものと同じ並びに出ていた）。
 * - 文は作らない（並べるだけ）。理由・見通しは書かない。
 *
 * ★このファイルはデータを import しない（引数で受ける）。除外の一覧（projects-excluded・events-excluded）は、呼ぶ側が先に当てる。
 * ★ブラウザの部品（'use client'）から import しない。
 */
import { addMonths, isMonth } from './market-monthly';

/** 蓄電所の状態の並び（projects-list.ts の STATUS_ORDER と同じ。検査が同じであることを確かめる） */
export const SITE_STATUS_ORDER = ['稼働中', '建設中', '接続検討中', '計画中', '廃止'] as const;
const OPERATING = '稼働中';

export type SiteProjectLike = {
  slug: string;
  name: string;
  status?: string[] | null;
  prefecture?: string | null;
  city?: string | null;
  outputMw?: number | null;
  capacityMwh?: number | null;
  operator?: string | null;
  cod?: string | null;
  publishedAt?: string | null;
};
export type SiteEventLike = { slug: string; title: string; eventDate: string; issuer?: string | null; sourceUrl?: string | null };
export type SiteSubsidyLike = {
  slug: string;
  name: string;
  organization?: string | null;
  deadline_raw?: string | null;
  deadline_iso?: string | null;
  is_rolling?: boolean;
  no_schedule?: boolean;
  /** 集計した日の状態（補助金カレンダーと同じ決め方・呼ぶ側が入れる）。無ければ空 */
  displayStatus?: string | null;
};

/** 受付を終えた状態（月報の補助金の節で、受付中のものと分けて出す） */
export const SITE_SUBSIDY_CLOSED_STATUSES = ['受付終了', '採択結果公表'] as const;
export function isClosedSubsidyStatus(status: string): boolean {
  return (SITE_SUBSIDY_CLOSED_STATUSES as readonly string[]).includes(status);
}

/** ISO の日時（または YYYY-MM-DD）→ JST の日（YYYY-MM-DD）。読めなければ null */
export function jstDayOf(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  return new Date(t + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * 運転開始（cod）の月（YYYY-MM）。月まで書いてあるものだけ:
 *   '2026-11-20' / '2026年11月20日（予定）' / '2026年11月' / '2026年11月下旬' → '2026-11'
 *   '2026年度' / '2026年' / '2026年下期' / '2026年夏頃' / 空 → null
 */
export function codMonth(cod: string | null | undefined): string | null {
  const s = (cod ?? '').normalize('NFKC').trim();
  let m = s.match(/^(\d{4})-(\d{2})-\d{2}/);
  if (!m) m = s.match(/^(\d{4})年\s*(\d{1,2})月/);
  if (!m) return null;
  const ym = `${m[1]}-${m[2].padStart(2, '0')}`;
  return isMonth(ym) ? ym : null;
}

/** 並べるときの鍵: cod の日（日が無ければ 99）。同じなら名前 */
function codDayKey(cod: string): string {
  const s = cod.normalize('NFKC');
  const m = s.match(/^\d{4}-\d{2}-(\d{2})/) ?? s.match(/^\d{4}年\s*\d{1,2}月\s*(\d{1,2})日/);
  return m ? m[1].padStart(2, '0') : '99';
}

export type MonthSiteEvent = { date: string; title: string; issuer: string; sourceUrl: string; slug: string };
export type MonthSiteStarted = {
  slug: string;
  name: string;
  prefecture: string;
  city: string;
  outputMw: number | null;
  capacityMwh: number | null;
  operator: string;
  /** 運転開始（原文のまま） */
  cod: string;
};
export type MonthSiteSubsidy = {
  slug: string;
  name: string;
  organization: string;
  deadline: string;
  deadlineIso: string;
  /** 集計した日の状態（補助金カレンダーと同じ決め方）。分からなければ空 */
  status: string;
};

export type MonthSite = {
  month: string;
  /** 制度: その月の出来事（日付の順） */
  events: MonthSiteEvent[];
  /** 蓄電所: その月に運転を始めたもの（運転開始の日の順） */
  started: MonthSiteStarted[];
  /** 出力が分かるもの（0 と空は「調査中」で合計に入れない）の合計（MW・小数 1 桁）と、その件数 */
  startedMw: number;
  startedMwCount: number;
  /** 蓄電所: その月に一覧に加えた数と、状態ごとの内訳（0 件の状態は入れない） */
  added: { total: number; byStatus: Array<{ status: string; count: number }> };
  /** 補助金: 締切がある月（号の次の月）と、その月に締切があるもの（締切の順） */
  subsidyMonth: string;
  subsidies: MonthSiteSubsidy[];
};

export function buildMonthSite(input: { projects: readonly SiteProjectLike[]; events: readonly SiteEventLike[]; subsidies: readonly SiteSubsidyLike[] }, ym: string): MonthSite {
  if (!isMonth(ym)) throw new Error(`月（YYYY-MM）でない: ${ym}`);

  const events: MonthSiteEvent[] = input.events
    .map((e) => ({ date: jstDayOf(e.eventDate), e }))
    .filter((x): x is { date: string; e: SiteEventLike } => x.date !== null && x.date.startsWith(`${ym}-`))
    .sort((a, b) => a.date.localeCompare(b.date) || a.e.title.localeCompare(b.e.title, 'ja'))
    .map(({ date, e }) => ({ date, title: e.title, issuer: e.issuer ?? '', sourceUrl: e.sourceUrl ?? '', slug: e.slug }));

  const started: MonthSiteStarted[] = input.projects
    .filter((p) => (p.status?.[0] ?? '') === OPERATING && codMonth(p.cod) === ym)
    .sort((a, b) => codDayKey(a.cod as string).localeCompare(codDayKey(b.cod as string)) || a.name.localeCompare(b.name, 'ja'))
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      prefecture: p.prefecture ?? '',
      city: p.city ?? '',
      outputMw: typeof p.outputMw === 'number' ? p.outputMw : null,
      capacityMwh: typeof p.capacityMwh === 'number' ? p.capacityMwh : null,
      operator: p.operator ?? '',
      cod: (p.cod as string).trim(),
    }));
  const reliable = started.map((s) => s.outputMw).filter((v): v is number => typeof v === 'number' && v > 0);

  const addedRows = input.projects.filter((p) => (jstDayOf(p.publishedAt) ?? '').startsWith(`${ym}-`));
  const counts = new Map<string, number>();
  for (const p of addedRows) {
    const st = p.status?.[0] || 'その他';
    counts.set(st, (counts.get(st) ?? 0) + 1);
  }
  const order: string[] = [...SITE_STATUS_ORDER, ...[...counts.keys()].filter((k) => !(SITE_STATUS_ORDER as readonly string[]).includes(k)).sort()];
  const byStatus = order.filter((st) => counts.has(st)).map((st) => ({ status: st, count: counts.get(st) as number }));

  const subsidyMonth = addMonths(ym, 1);
  const subsidies: MonthSiteSubsidy[] = input.subsidies
    .filter((s) => !s.is_rolling && !s.no_schedule && typeof s.deadline_iso === 'string' && s.deadline_iso.startsWith(`${subsidyMonth}-`))
    .sort((a, b) => (a.deadline_iso as string).localeCompare(b.deadline_iso as string) || a.name.localeCompare(b.name, 'ja'))
    .map((s) => ({
      slug: s.slug,
      name: s.name,
      organization: s.organization ?? '',
      deadline: (s.deadline_raw ?? '').trim(),
      deadlineIso: s.deadline_iso as string,
      status: (s.displayStatus ?? '').trim(),
    }));

  return {
    month: ym,
    events,
    started,
    startedMw: Math.round(reliable.reduce((a, b) => a + b, 0) * 10) / 10,
    startedMwCount: reliable.length,
    added: { total: addedRows.length, byStatus },
    subsidyMonth,
    subsidies,
  };
}

/** 生成物の中身の決まりに合わない所（空なら ok）。検査が毎ビルド通す（ネットに出ずに確かめられることだけ） */
export function monthSiteProblems(s: MonthSite, ym: string): string[] {
  const out: string[] = [];
  if (s.month !== ym) out.push(`月が違う（${s.month}）`);
  for (const e of s.events) {
    if (!e.date.startsWith(`${ym}-`)) out.push(`制度: 月の外の日付 ${e.date}（${e.title.slice(0, 20)}）`);
    if (!e.title.trim()) out.push('制度: 題が無い');
    if (e.sourceUrl && !/^https?:\/\//.test(e.sourceUrl)) out.push(`制度: 出典の URL の形（${e.sourceUrl}）`);
  }
  for (let i = 1; i < s.events.length; i++) if (s.events[i - 1].date > s.events[i].date) out.push('制度: 日付の順でない');
  for (const p of s.started) {
    if (codMonth(p.cod) !== ym) out.push(`蓄電所: 運転開始がこの月でない（${p.name}・${p.cod}）`);
    if (!p.slug || !p.name) out.push('蓄電所: slug か名前が無い');
  }
  const reliable = s.started.map((p) => p.outputMw).filter((v): v is number => typeof v === 'number' && v > 0);
  if (s.startedMwCount !== reliable.length || s.startedMw !== Math.round(reliable.reduce((a, b) => a + b, 0) * 10) / 10) out.push('蓄電所: 出力の合計か件数が、並べた行と合わない');
  if (s.added.total !== s.added.byStatus.reduce((a, b) => a + b.count, 0)) out.push('蓄電所: 加えた数と、状態ごとの内訳の合計が合わない');
  if (s.added.byStatus.some((b) => b.count <= 0)) out.push('蓄電所: 0 件の状態が入っている');
  if (s.subsidyMonth !== addMonths(ym, 1)) out.push(`補助金: 締切の月が、号の次の月でない（${s.subsidyMonth}）`);
  for (const x of s.subsidies) {
    if (!x.deadlineIso.startsWith(`${s.subsidyMonth}-`)) out.push(`補助金: 締切が次の月でない（${x.name}・${x.deadlineIso}）`);
    if (!x.slug || !x.name) out.push('補助金: slug か名前が無い');
    if (typeof x.status !== 'string') out.push(`補助金: 状態の欄が無い（${x.name}）`);
  }
  return out;
}

/** 生成物（src/lib/generated/market-monthly-site.json・scripts/precompute-market-monthly-site.ts が毎ビルド書く） */
export type MarketMonthlySiteFile = {
  run_date: string;
  /** 読んだ件数（除外を当てた後） */
  counts: { projects: number; events: number; subsidies: number };
  months: Record<string, MonthSite>;
};

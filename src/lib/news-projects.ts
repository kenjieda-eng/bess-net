/**
 * src/lib/news-projects.ts — ニュースの記事から「蓄電所一覧」へつなぐ（ニュースのページの直し便・その 2・2026-12-25）
 *
 * なぜ: ニュースの記事に、その蓄電所のページ（/projects/…）へのリンクが無かった（12/25 にエネハブと見比べて分かった弱い点）。
 * それまでの「関連プロジェクト」は、蓄電所一覧の名前の全部（「米原湖東蓄電所（オリックス・東芝プラント）」）が本文にそのまま出てくるときだけ出ていた。
 *
 * ここでやること:
 *  1. 名前での照合: 一覧の名前からかっこを外した「芯」（「米原湖東蓄電所」）が、記事の題名・導入文・本文に出てくる蓄電所を拾う。
 *     - 説明の形の名前（「岐阜県可児市の系統用蓄電所」など）と、5 文字より短い芯は、照合に使わない（別の蓄電所に当たるため）。
 *     - 芯のすぐ前が漢字・カタカナ・英数字なら当てない（「JAPEX苫小牧蓄電所」に「苫小牧蓄電所」を当てない）。数字の境目も見る。
 *     - 同じ芯の蓄電所が 2 つ以上あるときは、事業者の名前も記事に出てくるものだけ。1 つに決まらなければ当てない。
 *     - 6 文字以下の芯（「松山蓄電所」など）は、事業者の名前・市町村・出力か容量の数字のどれかも記事にあるときだけ。
 *  2. 検索の件数: 記事を出した会社（出典の名前）と、本文に出てくる事業者の名前で蓄電所一覧を検索したときの件数と、出力の合計。
 *     数え方は蓄電所一覧の検索（projects-list.ts の matchKeyword）と同じ＝リンク先の一覧に出る行の数と同じになる。
 *
 *  3. 出典での照合（2026-12-27）: 記事の出典の URL が、蓄電所の行の出典の URL と同じなら、その蓄電所を先頭に出す。
 *     発表に蓄電所の固有の名前が無く、一覧の名前が説明の形（「岩手県遠野市の系統用蓄電所」など）の行は、名前では当てられない。
 *     同じ発表をもとにした記事と行をつなぐ（名前は発表のままにして、作らない）。同じ出典の行が多いときは、市町村が記事に出てくる行を先にする。
 *
 * React も microCMS も読まない 1 つのファイル。検査: scripts/verify-news-projects.ts（npm run verify:news-projects）。
 */
import { matchKeyword, tokens, sumReliable, reliableCount, toListRow, type ListRow, type ProjectLike } from './projects-list';
import { isBoundaryMatchAt } from './match-boundary';

/** 一覧の名前からかっこを外した「芯」 */
export function projectCoreName(name: string): string {
  return (name || '').replace(/[（(][^）)]*[）)]/g, '').replace(/\s+/g, ' ').trim();
}

const DESCRIPTIVE = /の(?:系統用|低圧|高圧|特別高圧)?(?:蓄電所|蓄電池|蓄電システム|蓄電池設備|BESS)/;
const GENERIC_ONLY = /^(?:系統用|低圧|高圧)?(?:蓄電所|蓄電池|蓄電池設備|蓄電システム)$/;
export const MIN_CORE_LENGTH = 5;

/** 名前の照合に使える芯か（説明の形・短い芯・どこにでもある言葉だけの芯は使わない） */
export function isMatchableCore(core: string): boolean {
  if (!core || core.length < MIN_CORE_LENGTH) return false;
  if (DESCRIPTIVE.test(core)) return false;
  if (GENERIC_ONLY.test(core)) return false;
  return true;
}

const WORD_BEFORE = /[一-龥々ァ-ヶーA-Za-z0-9Ａ-Ｚａ-ｚ０-９]/;

/** text の中で、芯が「別の名前の一部」でなく出てくる最初の位置（無ければ -1） */
export function indexOfCore(text: string, core: string): number {
  if (!text || !core) return -1;
  let from = 0;
  while (true) {
    const idx = text.indexOf(core, from);
    if (idx < 0) return -1;
    const prev = idx > 0 ? text[idx - 1] : '';
    const leftOk = !prev || !WORD_BEFORE.test(prev);
    if (leftOk && isBoundaryMatchAt(text, idx, core, 'digit')) return idx;
    from = idx + 1;
  }
}

const LEGAL = /(株式会社|合同会社|有限会社|合資会社|一般社団法人|一般財団法人|公益社団法人|公益財団法人|（株）|\(株\)|㈱)/g;
/** 会社の名前から法人の形を外す（「オリックス株式会社」→「オリックス」） */
export function operatorShortName(raw: string | null | undefined): string {
  return (raw || '').replace(LEGAL, '').replace(/\s+/g, ' ').trim();
}

export type NewsProjectCard = {
  slug: string;
  name: string;
  place: string;
  outputMw: number | null;
  capacityMwh: number | null;
  status: string;
};

function toCard(p: ProjectLike): NewsProjectCard {
  return {
    slug: p.slug,
    name: p.name,
    place: `${p.prefecture ?? ''}${p.city ?? ''}`,
    outputMw: p.outputMw ?? null,
    capacityMwh: p.capacityMwh ?? null,
    status: (p.status && p.status[0]) || '',
  };
}

/** 短い芯（「松山蓄電所」など、地名＋蓄電所の 6 文字以下）は、名前のほかにもう 1 つ合うものがあるときだけ当てる */
export const SHORT_CORE_LENGTH = 6;
const numText = (v: number | null | undefined): string => (typeof v === 'number' && v > 0 ? String(v) : '');
/** 事業者の欄を、1 社ずつの名前に分ける（「大阪ガス他3社」→「大阪ガス」、「JR九州・住友商事（でんきの駅合同会社）」→「JR九州」「住友商事」「でんきの駅」）。3 文字以上だけ */
export function operatorParts(raw: string | null | undefined): string[] {
  const op = operatorShortName(raw).normalize('NFKC');
  const parts = [op, ...op.replace(/[（(）)]/g, '・').split(/[・、,／/×:：]/)]
    .map((x) => x.replace(/他\s*\d*\s*(?:社|件)?$/, '').trim())
    .filter((x) => x.length >= 3);
  return Array.from(new Set(parts));
}
/** 事業者の名前（1 社でもよい）が記事にあるか */
export function operatorInText(p: ProjectLike, text: string): boolean {
  const t = text.normalize('NFKC');
  return operatorParts(p.operator).some((x) => t.includes(x));
}
/** 名前のほかに合うものがあるか: 事業者の名前（「・」で区切った 1 社でもよい）・市町村・出力か容量の数字（3 文字以上）のどれかが記事にある */
export function isCorroborated(p: ProjectLike, text: string): boolean {
  const t = text.normalize('NFKC');
  if (operatorInText(p, text)) return true;
  const city = (p.city || '').normalize('NFKC').trim();
  if (city.length >= 2 && t.includes(city)) return true;
  for (const n of [numText(p.outputMw), numText(p.capacityMwh)]) {
    if (n.length < 3) continue;
    let from = 0;
    while (true) {
      const idx = t.indexOf(n, from);
      if (idx < 0) break;
      const prev = idx > 0 ? t[idx - 1] : '';
      const next = t[idx + n.length] || '';
      if (!/[0-9.,]/.test(prev) && !/[0-9]/.test(next) && !(next === '.' && /[0-9]/.test(t[idx + n.length + 1] || ''))) return true;
      from = idx + 1;
    }
  }
  return false;
}

/**
 * 出典の URL を比べられる形にそろえる。そろえるのは、http → https・ホストの大文字と小文字・PR TIMES の 2 つのドメイン
 *（prtimes.com → prtimes.jp。2026-12 に記事のページが .com へ移った）・# より後ろ・末尾の / だけ。
 * ? より後ろは落とさない（?id=12 のように、そこでページが決まるサイトがある）。
 * サイトのトップ（パスが空か / だけ）は、どの記事にも当たりうるので、空の文字を返す＝照合に使わない。
 */
export function normalizeSourceUrl(raw: string | null | undefined): string {
  const u = (raw || '').trim().replace(/#.*$/, '');
  const m = /^https?:\/\/([^/?]+)([^?]*)(\?.*)?$/i.exec(u);
  if (!m) return '';
  const host = m[1].toLowerCase().replace(/^prtimes\.com$/, 'prtimes.jp');
  const path = m[2].replace(/\/+$/, '');
  const query = m[3] || '';
  if (!path && !query) return '';
  return `https://${host}${path}${query}`;
}

/**
 * 市町村の名前の、記事での出方。そのままの形と、「○○郡△△町（村）」なら郡を外した「△△町（村）」。
 * 郡を外すのは、残りが 2 文字以上で「町」か「村」で終わるときだけ（「大和郡山市」「小郡市」「蒲郡市」は外さない）。
 */
export function cityForms(city: string | null | undefined): string[] {
  const c = (city || '').normalize('NFKC').trim();
  if (c.length < 2) return [];
  const forms = [c];
  const i = c.indexOf('郡');
  if (i >= 1) {
    const rest = c.slice(i + 1);
    if (rest.length >= 2 && /[町村]$/.test(rest)) forms.push(rest);
  }
  return forms;
}

/**
 * 記事の出典の URL と、出典の URL が同じ蓄電所（limit 件まで）。
 * 並び: 市町村が記事に出てくる行（出てくる順）→ そのほか（一覧の順）。
 */
export function findProjectsBySource(sourceUrl: string | null | undefined, text: string, projects: readonly ProjectLike[], limit: number): ProjectLike[] {
  const key = normalizeSourceUrl(sourceUrl);
  if (!key || limit <= 0) return [];
  const same = projects.filter((p) => normalizeSourceUrl(p.sourceUrl) === key);
  if (same.length === 0) return [];
  const t = (text || '').normalize('NFKC');
  const withPos = same.map((p, order) => {
    // 「○○郡△△町」の行は、記事に「△△町」だけで出てくることがある（2026-12-28）
    const found = cityForms(p.city).map((c) => t.indexOf(c)).filter((i) => i >= 0);
    return { p, order, at: found.length ? Math.min(...found) : Number.MAX_SAFE_INTEGER };
  });
  withPos.sort((x, y) => x.at - y.at || x.order - y.order);
  return withPos.slice(0, limit).map((x) => x.p);
}

/** 記事の文字に名前（芯）が出てくる蓄電所（出てくる順・limit 件まで） */
export function findProjectsByName(text: string, projects: readonly ProjectLike[], limit: number): ProjectLike[] {
  if (!text || limit <= 0) return [];
  const byCore = new Map<string, ProjectLike[]>();
  for (const p of projects) {
    const core = projectCoreName(p.name);
    if (!isMatchableCore(core)) continue;
    const arr = byCore.get(core);
    if (arr) arr.push(p);
    else byCore.set(core, [p]);
  }
  const hits: Array<{ at: number; core: string; p: ProjectLike }> = [];
  for (const [core, list] of byCore) {
    const at = indexOfCore(text, core);
    if (at < 0) continue;
    if (list.length === 1) {
      if (core.length > SHORT_CORE_LENGTH || isCorroborated(list[0], text)) hits.push({ at, core, p: list[0] });
      continue;
    }
    // 同じ芯が 2 つ以上: 事業者の名前も記事に出てくるものが 1 つだけなら、それ
    const narrowed = list.filter((p) => operatorInText(p, text));
    if (narrowed.length === 1) hits.push({ at, core, p: narrowed[0] });
  }
  // 長い芯の中に入っている短い芯は落とす（「紀の川上田井蓄電所」があれば「田井蓄電所」は数えない）
  const kept = hits.filter((h) => !hits.some((o) => o !== h && o.core.length > h.core.length && o.core.includes(h.core) && o.at <= h.at && h.at < o.at + o.core.length));
  kept.sort((a, b) => a.at - b.at || b.core.length - a.core.length);
  const seen = new Set<string>();
  const out: ProjectLike[] = [];
  for (const h of kept) {
    if (seen.has(h.p.slug)) continue;
    seen.add(h.p.slug);
    out.push(h.p);
    if (out.length >= limit) break;
  }
  return out;
}

export type NewsProjectSearch = {
  /** 検索の語（会社の短い名前） */
  q: string;
  /** 蓄電所一覧の検索で出る行の数 */
  count: number;
  /** 出力の合計（MW・0 と空は数えない） */
  mw: number;
  /** 出力が分かっている行の数 */
  mwCount: number;
};

const day0 = () => null;
/** 蓄電所一覧を q で検索したときの件数と出力の合計（数え方は一覧の検索と同じ） */
export function searchProjects(q: string, rows: readonly ListRow[]): NewsProjectSearch {
  const ts = tokens(q);
  const hit = ts.length === 0 ? [] : rows.filter((r) => matchKeyword(r, ts).hit);
  return { q, count: hit.length, mw: sumReliable(hit.map((r) => r.mw)), mwCount: reliableCount(hit.map((r) => r.mw)) };
}

export type NewsProjectSection = { cards: NewsProjectCard[]; searches: NewsProjectSearch[] };

export const MAX_PROJECT_CARDS = 3;
export const MAX_PROJECT_SEARCHES = 2;
const MIN_QUERY_LENGTH = 3;

/**
 * ニュースの詳細ページの「蓄電所一覧で見る」の中身。
 * linkedSlugs＝これまでの「関連プロジェクト」（名前の全部が本文に出てくるもの）。名前で当たったものと合わせて、記事に出てくる順に並べる。
 */
export function buildNewsProjectSection(
  input: {
    title: string;
    lead?: string;
    bodyPlain: string;
    sourceName?: string;
    /** 記事の出典の URL（同じ出典の蓄電所の行を先頭に出す） */
    sourceUrl?: string | null;
    operatorNames?: readonly string[];
    linkedSlugs?: readonly string[];
  },
  projects: readonly ProjectLike[],
): NewsProjectSection {
  if (projects.length === 0) return { cards: [], searches: [] };
  const bySlug = new Map(projects.map((p) => [p.slug, p] as const));
  const text = `${input.title || ''} ${input.lead || ''} ${input.bodyPlain || ''}`;

  // 小さな直し（2026-12-25 夕）: 記事に出てくる順に並べる（題名 → 導入文 → 本文）。
  // それまでは linkedSlugs（これまでの「関連プロジェクト」）を先頭に置いていたので、オリックスの米原湖東蓄電所の記事で、
  // 本文の終わりに名前が出るだけの米沢・由布が先になり、記事の主題の米原湖東が 3 番目になっていた（CC の報告 12/25）。
  // 位置が分からないもの（別の呼び名で当たった linkedSlugs）は後ろ。同じ位置なら、先に見つけた順。
  const found: Array<{ p: ProjectLike; at: number; order: number }> = [];
  const seen = new Set<string>();
  const positionOf = (p: ProjectLike): number => {
    const core = projectCoreName(p.name);
    let at = text.indexOf(p.name);
    if (at < 0 && core) at = text.indexOf(core);
    return at < 0 ? Number.MAX_SAFE_INTEGER : at;
  };
  const note = (p: ProjectLike | undefined) => {
    if (!p || seen.has(p.slug)) return;
    seen.add(p.slug);
    found.push({ p, at: positionOf(p), order: found.length });
  };
  // 出典での照合（2026-12-27）: 記事と同じ発表を出典にしている行は、記事の主題なので先頭（名前が記事に出てこなくてもよい）。
  const bySource = findProjectsBySource(input.sourceUrl, text, projects, MAX_PROJECT_CARDS);
  const sourceSlugs = new Set(bySource.map((p) => p.slug));
  const linked = input.linkedSlugs || [];
  for (const slug of linked) if (!sourceSlugs.has(slug)) note(bySlug.get(slug));
  for (const p of findProjectsByName(text, projects, MAX_PROJECT_CARDS + linked.length + bySource.length)) if (!sourceSlugs.has(p.slug)) note(p);
  found.sort((x, y) => x.at - y.at || x.order - y.order);
  const cards: NewsProjectCard[] = [...bySource, ...found.map((f) => f.p)].slice(0, MAX_PROJECT_CARDS).map((p) => toCard(p));

  const rows = projects.map((p) => toListRow(p, day0));
  const searches: NewsProjectSearch[] = [];
  const usedQ = new Set<string>();
  for (const raw of [input.sourceName || '', ...(input.operatorNames || [])]) {
    if (searches.length >= MAX_PROJECT_SEARCHES) break;
    const q = operatorShortName(raw);
    if (q.length < MIN_QUERY_LENGTH || usedQ.has(q)) continue;
    usedQ.add(q);
    const s = searchProjects(q, rows);
    if (s.count >= 1) searches.push(s);
  }
  return { cards, searches };
}

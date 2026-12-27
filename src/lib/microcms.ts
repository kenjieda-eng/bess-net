// microCMS APIクライアント（patch_v6_fix 完全版）
// 環境変数 MICROCMS_SERVICE_DOMAIN と MICROCMS_API_KEY が必要

import { createClient, type MicroCMSQueries } from 'microcms-js-sdk';
import { MICROCMS_MAX_OFFSET, MICROCMS_PAGE_LIMIT } from './constants';
import { GLOSSARY_301_SOURCE_SLUGS, isGlossaryListExcluded } from './glossary-301';
import { isLvInvestExplainer } from './lv-invest';
import { EXCLUDED_OPERATOR_SLUGS, isHiddenOperator } from './operators-excluded';
import { isExcludedNews } from './news-excluded';
import { isExcludedEvent } from './events-excluded';
import { isExcludedSubsidy } from '../data/subsidies-excluded';
import { isHiddenLink, LINKS_EXCLUDED_SLUGS } from './links-excluded';
import { isExcludedExplainer } from './explainer-excluded';
import { isTopicExcludedNews } from './news-topic-gate';
import { isListExcludedProject } from './projects-excluded';
// Gr10(2026-08-11): 系統区分・設備区分が「都道府県」として入っている社があるため、
// 取得層で都道府県と設備区分に分離する（microCMS は書き換えない）
import { normalizeSubstationPlace, isRealPrefecture } from './grid-prefecture';
import { FROZEN_SUBSTATION_SLUGS } from './substations-frozen';
import type { N1Status } from './n1-status-label';

// 関連newsマップ（generated/related-news-map.json）はここでは import しない（金曜#6 追修便④ ■1・2026-09-13）。
// microcms.ts は prebuild の precompute 各スクリプトが読むため、ここで生成物を import すると、生成物の無い
// 新規クローン（Vercel）では prebuild の1本目から起動できない（MODULE_NOT_FOUND・実測）。
// マップを引く getRelatedNewsForSubstation は related-news-substation.ts（ページだけが読む）に置く。

if (!process.env.MICROCMS_SERVICE_DOMAIN) {
  throw new Error('MICROCMS_SERVICE_DOMAIN is not defined');
}
if (!process.env.MICROCMS_API_KEY) {
  throw new Error('MICROCMS_API_KEY is not defined');
}

export const client = createClient({
  serviceDomain: process.env.MICROCMS_SERVICE_DOMAIN,
  apiKey: process.env.MICROCMS_API_KEY,
});

// ===== offset ページングの並びを一意にする（落とし穴 #124 のページング版・Ck2d・2026-10-03） =====
// 同着のある第一キー（term・name・-eventDate・applicationEnd・-cap_avail_mw 等）のまま offset でページングすると、
// ページの境目でビルドごとに同じレコードが 2 回入り、代わりに 1 件抜ける（2026-09-30 /links の実害・getAllLinks）。
// orders の無い取得も既定順に依存しない。全ページング取得の末尾に一意なキーを置く:
//   - publishedAt は glossary・explainer・subsidies・policy-events・faq・projects・operators・links・substations で
//     全件一意（2026-10-03 全件 GET で重複 0）→ '-publishedAt'
//   - news だけは publishedAt が重複する（1,392 件中 190 行・同時投入）→ createdAt（全件一意）を足して
//     '-publishedAt,-createdAt'。'-publishedAt' だけでは同着 190 組のうち 67 組しか createdAt 順にならなかった（実測）
/** orders の末尾に publishedAt を足す（既に含むならそのまま）。getSubstationList のように呼び出し側が orders を渡す関数用 */
function withPublishedAtTieBreak(orders: string): string {
  return orders.split(',').some((k) => k.trim().replace(/^-/, '') === 'publishedAt') ? orders : `${orders},-publishedAt`;
}

/**
 * 念のための重複除去（キー基準）。並びが一意なら起きないが、起きたときに同じものを 2 回出さず、ビルドのログで気づけるようにする。
 * publishedAt が一意でない API（news）の取得で使う（Ck2d ■1）。
 * ★Ck2g §10（2026-10-06）: 重複除去は「2 回入った」ものを消すだけで、代わりに「1 回も入らなかった」もの（欠落）は見えない
 *   （2026-10-05 のローカルビルドで、重複 10 件の除去と同時に news 10 件がサイトマップから欠けた・Q4A 報告 §5-5）。
 *   最初のページの totalCount を渡すと、除去後の件数と照合して足りなければ WARN を出す（throw しない・ビルドは止めない）。
 */
function dedupeBy<T>(rows: T[], key: (r: T) => string, label: string, totalCount?: number): T[] {
  const seen = new Set<string>();
  const out = rows.filter((r) => {
    const k = key(r);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  if (out.length !== rows.length) {
    console.warn(`[microcms] WARN ${label}: ページングで重複 ${rows.length - out.length} 件を除去（並びの第二キーを確認）`);
  }
  warnIfMissing(label, out.length, totalCount);
  return out;
}

/** 全件取得の結果が totalCount に足りなければ WARN（Ck2g §10・欠落の検出）。totalCount が無ければ何もしない */
function warnIfMissing(label: string, got: number, totalCount?: number): void {
  if (typeof totalCount === 'number' && got < totalCount) {
    console.warn(`[microcms] WARN ${label}: ページングの欠落 ${totalCount - got} 件（totalCount ${totalCount}・取得 ${got}）`);
  }
}

// ===== 解説記事（explainer）の型定義 =====
export type Explainer = {
  id: string;
  title: string;
  slug: string;
  category: string[]; // microCMS multi-select 仕様（配列）
  lead: string;
  body: string;
  ogImage?: { url: string; height: number; width: number };
  sources?: string;
  relatedTerms?: string;
  publishedAt: string;
  updatedAt: string;
  createdAt: string;
  revisedAt: string;
};

export const getExplainerList = async (queries?: MicroCMSQueries) => {
  return await client.getList<Explainer>({ endpoint: 'explainer', queries });
};
export const getExplainerBySlug = async (
  slug: string
): Promise<Explainer | null> => {
  // Ck-1b ■6: 非表示の記事は詳細も出さない（null → page 側 notFound()）
  if (isExcludedExplainer(slug)) return null;
  // rate limit(429) 等で throw→500 にしない。失敗時 null → page 側 notFound()（落とし穴 #98 / P0 監査）
  try {
    const data = await client.getList<Explainer>({
      endpoint: 'explainer',
      queries: { filters: `slug[equals]${slug}`, limit: 1 },
    });
    return data.contents[0] ?? null;
  } catch {
    return null;
  }
};

// ===== 用語集（glossary）の型定義 =====
export type Glossary = {
  id: string;
  term: string;
  slug: string;
  reading?: string;
  english?: string;
  category: string[];          // multipleSelect 配列、12項目から 1-2
  subcategory?: string;        // 依頼AH Phase B 投入、テキスト自由記述 (116 ユニーク)
  mainCategory?: string;       // 依頼AH では空のまま、将来用
  shortDef: string;
  detail?: string;
  relatedTerms?: string;
  publishedAt: string;
  updatedAt: string;
  createdAt: string;
  revisedAt: string;
};

export const getGlossaryList = async (queries?: MicroCMSQueries) => {
  return await client.getList<Glossary>({ endpoint: 'glossary', queries });
};

export const getGlossaryBySlug = async (
  slug: string
): Promise<Glossary | null> => {
  // rate limit(429) 等で throw→500 にしない。失敗時 null（P0 監査、全 getXBySlug を guard 統一）
  try {
    const data = await client.getList<Glossary>({
      endpoint: 'glossary',
      queries: { filters: `slug[equals]${slug}`, limit: 1 },
    });
    return data.contents[0] ?? null;
  } catch {
    return null;
  }
};

export const getAllGlossary = async (): Promise<Glossary[]> => {
  const all: Glossary[] = [];
  const limit = MICROCMS_PAGE_LIMIT;
  for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
    const data = await client.getList<Glossary>({
      endpoint: 'glossary',
      queries: { limit, offset, orders: 'term,-publishedAt' },
    });
    all.push(...data.contents);
    if (data.contents.length < limit) break;
  }
  return all;
};

export const getAllExplainer = async (): Promise<Explainer[]> => {
  const all: Explainer[] = [];
  const limit = MICROCMS_PAGE_LIMIT;
  for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
    const data = await client.getList<Explainer>({
      endpoint: 'explainer',
      queries: { limit, offset, orders: '-publishedAt' },
    });
    all.push(...data.contents);
    if (data.contents.length < limit) break;
  }
  // Ck-1b ■6: 全面改稿までの非表示（DELETE しない・src/lib/explainer-excluded.ts）
  return all.filter((e) => !isExcludedExplainer(e.slug));
};

/**
 * 件数関数（getExplainerDisplayCount・getGlossaryDisplayCount）の取得は 5 分キャッシュ（Ck2g レビュー・鉄則 #2/#4）。
 * トップは revalidate 60 なので、キャッシュが無いと再生成のたびに約 19 リクエスト増える。no-store ではない（#116 の静的→動的の転落は起きない）。
 */
const COUNT_FETCH_INIT = { next: { revalidate: 300 } } as const;

/**
 * 解説記事の「一覧に出る本数」（Ck2g §5・2026-10-06）。/explainer の一覧（src/app/explainer/page.tsx）と同じ集合を数える:
 * getAllExplainer と同じ非表示（isExcludedExplainer）を除き、さらに低圧投資ガイド（isLvInvestExplainer・/lv/invest 専用）を除く。
 * 旧実装（totalCount − 非表示の件数）は 261 で、一覧の 174 と食い違っていた（#121: 同じ意味の値を二か所で算出しない）。
 * 本文は取らない（fields は id・slug・category だけ・約 3 リクエスト）。取れないとき・ページングで欠けたときは null
 * （呼び出し側は件数を出さない・Ck-1a ■2-6）。取得は 5 分キャッシュ（COUNT_FETCH_INIT）＝トップ（revalidate 60）の再生成ごとに数えない。
 */
export const getExplainerDisplayCount = async (): Promise<number | null> => {
  try {
    const seen = new Map<string, Pick<Explainer, 'id' | 'slug' | 'category'>>();
    const limit = MICROCMS_PAGE_LIMIT;
    let totalCount: number | undefined;
    for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
      const data = await client.getList<Explainer>({
        endpoint: 'explainer',
        queries: { limit, offset, orders: '-publishedAt', fields: 'id,slug,category' },
        customRequestInit: COUNT_FETCH_INIT,
      });
      totalCount ??= data.totalCount;
      for (const e of data.contents) seen.set(e.id, e);
      if (data.contents.length < limit) break;
    }
    warnIfMissing('getExplainerDisplayCount', seen.size, totalCount);
    if (typeof totalCount === 'number' && seen.size < totalCount) return null; // 欠けた集合の数は出さない
    const n = [...seen.values()].filter((e) => !isExcludedExplainer(e.slug) && !isLvInvestExplainer(e)).length;
    return n > 0 ? n : null;
  } catch {
    return null;
  }
};

/** 旧名（events・faq が使う）。中身は getExplainerDisplayCount と同じ＝一覧の本数（Ck2g §5） */
export const getExplainerCountSafe = getExplainerDisplayCount;

/**
 * 用語集の「一覧に出る語数」（Ck2g §5・2026-10-06）。/glossary の一覧（src/app/glossary/page.tsx）と同じ集合を数える:
 * 全語から isGlossaryListExcluded（表示除外＋301 の元）を除く。旧実装（totalCount）は 1,535 で一覧の 1,392 と食い違っていた（#121）。
 * fields は slug だけ（約 16 リクエスト）。取れないとき・ページングで欠けたときは null（呼び出し側は件数を出さない）。5 分キャッシュ。
 */
export const getGlossaryDisplayCount = async (): Promise<number | null> => {
  try {
    const slugs = new Set<string>();
    const limit = MICROCMS_PAGE_LIMIT;
    let totalCount: number | undefined;
    for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
      const data = await client.getList<Glossary>({
        endpoint: 'glossary',
        queries: { limit, offset, orders: '-publishedAt', fields: 'slug' },
        customRequestInit: COUNT_FETCH_INIT,
      });
      totalCount ??= data.totalCount;
      for (const g of data.contents) slugs.add(g.slug);
      if (data.contents.length < limit) break;
    }
    warnIfMissing('getGlossaryDisplayCount', slugs.size, totalCount);
    if (typeof totalCount === 'number' && slugs.size < totalCount) return null; // 欠けた集合の数は出さない
    const n = [...slugs].filter((s) => !isGlossaryListExcluded(s)).length;
    return n > 0 ? n : null;
  } catch {
    return null;
  }
};

/**
 * /glossary ハブ一覧専用の Lite 取得（総点検フォローアップC・2026-08-07）。
 * GlossaryBrowser が使用するフィールドのみ fields 指定で取得し、未使用の detail（長文HTML）等を
 * RSC flight payload から排除する（実測: detail 込みで 4.2M chars → 大幅減）。
 * #103（term/english/reading/shortDef の全語初期DOM）は本関数でも全て取得＝不変。
 */
export const getGlossaryHubList = async (): Promise<Glossary[]> => {
  const all: Glossary[] = [];
  const limit = MICROCMS_PAGE_LIMIT;
  for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
    const data = await client.getList<Glossary>({
      endpoint: 'glossary',
      queries: {
        limit, offset, orders: 'term,-publishedAt',
        fields: 'id,term,slug,reading,english,category,subcategory,shortDef',
      },
    });
    all.push(...data.contents);
    if (data.contents.length < limit) break;
  }
  return all;
};

export const getAllGlossarySlugs = async (): Promise<{ slug: string }[]> => {
  const slugs: { slug: string }[] = [];
  const limit = MICROCMS_PAGE_LIMIT;
  for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
    const data = await client.getList<Glossary>({
      endpoint: 'glossary',
      queries: { limit, offset, fields: 'slug', orders: '-publishedAt' },
    });
    slugs.push(...data.contents.map((g) => ({ slug: g.slug })));
    if (data.contents.length < limit) break;
  }
  return slugs;
};

export const getAllExplainerSlugs = async (): Promise<{ slug: string }[]> => {
  const slugs: { slug: string }[] = [];
  const limit = MICROCMS_PAGE_LIMIT;
  for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
    const data = await client.getList<Explainer>({
      endpoint: 'explainer',
      queries: { limit, offset, fields: 'slug', orders: '-publishedAt' },
    });
    slugs.push(...data.contents.map((e) => ({ slug: e.slug })));
    if (data.contents.length < limit) break;
  }
  return slugs.filter((e) => !isExcludedExplainer(e.slug));
};

export const getGlossaryTermSlugMap = async (): Promise<Map<string, string>> => {
  const map = new Map<string, string>();
  const limit = MICROCMS_PAGE_LIMIT;
  for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
    const data = await client.getList<Glossary>({
      endpoint: 'glossary',
      queries: { limit, offset, fields: 'term,slug,english', orders: '-publishedAt' },
    });
    for (const g of data.contents) {
      map.set(g.term, g.slug);
      if (g.english) map.set(g.english.toLowerCase(), g.slug);
    }
    if (data.contents.length < limit) break;
  }
  return map;
};

// ===== 補助金（subsidies） =====
export type Subsidy = {
  id: string;
  name: string;
  slug: string;
  organization: string;
  category: string[];
  status: string[];
  subsidyRate?: string;
  upperLimit?: string;
  targetEntity?: string;
  applicationStart?: string;
  deadline?: string;
  fiscalYear?: string;
  sourceUrl?: string;
  scheme?: string;
  body?: string;
  publishedAt: string;
  updatedAt: string;
  createdAt: string;
  revisedAt: string;
};

export const getSubsidyList = async (queries?: MicroCMSQueries) => {
  return await client.getList<Subsidy>({ endpoint: 'subsidies', queries });
};
export const getAllSubsidies = async (): Promise<Subsidy[]> => {
  const all: Subsidy[] = [];
  const limit = MICROCMS_PAGE_LIMIT;
  for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
    const data = await client.getList<Subsidy>({
      endpoint: 'subsidies',
      queries: { limit, offset, orders: 'applicationEnd,-publishedAt' },
    });
    all.push(...data.contents);
    if (data.contents.length < limit) break;
  }
  // Ck-1a ■1-1: 一次で実在を確認できない制度を外す（DELETE しない・src/data/subsidies-excluded.ts）。
  //   precompute（subsidies.json）・sitemap・件数もこの関数を通るので同時に効く。
  return all.filter((s) => !isExcludedSubsidy(s.slug));
};
export const getSubsidyBySlug = async (slug: string): Promise<Subsidy | null> => {
  // Ck-1a ■1-1: 除外した制度は詳細も出さない（null → page 側 notFound()）
  if (isExcludedSubsidy(slug)) return null;
  // rate limit(429) 等で throw→500 にしない。失敗時 null → page 側 notFound()（P0 監査）
  try {
    const data = await client.getList<Subsidy>({
      endpoint: 'subsidies',
      queries: { filters: `slug[equals]${slug}`, limit: 1 },
    });
    return data.contents[0] ?? null;
  } catch {
    return null;
  }
};
export const getAllSubsidySlugs = async (): Promise<{ slug: string }[]> => {
  const slugs: { slug: string }[] = [];
  const limit = MICROCMS_PAGE_LIMIT;
  for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
    const data = await client.getList<Subsidy>({
      endpoint: 'subsidies',
      queries: { limit, offset, fields: 'slug', orders: '-publishedAt' },
    });
    slugs.push(...data.contents.map((s) => ({ slug: s.slug })));
    if (data.contents.length < limit) break;
  }
  return slugs.filter((s) => !isExcludedSubsidy(s.slug));
};

// ===== 政策・法制度カレンダー（policy-events、依頼AB） =====
export type PolicyEvent = {
  id: string;
  title: string;
  slug: string;
  eventDate: string; // YYYY-MM-DD
  eventType: string[]; // microCMS select は配列で返るため
  issuer: string;
  description: string;
  sourceUrl: string;
  status: string[]; // 予定 / 進行中 / 終了
  category?: string[];
  /**
   * API統合（2026-08-31）で追加した区分。select「政策」／「業界」。
   * ★必須にしていないため、統合前からの既存54件は未設定のまま＝コード側で「未設定＝政策」と扱う。
   */
  kind?: string[];
  // ↓ 業界イベント（旧 industry-events）から統合したフィールド。政策イベント側は未設定
  endDate?: string; // 終了日（複数日開催）。status 導出は endDate ?? eventDate
  venue?: string; // 会場
  location?: string; // 場所（都道府県市区町村）
  registrationDeadline?: string; // 申込締切
  /** 関連トピック（select 複数・選択肢52）。統合の移行先はこのフィールド */
  eventTopics?: string[];
  /**
   * ★未使用。2026-08-31 に単一選択で作られてしまい 4値→1値に silently drop（#106）したため、
   * 複数選択の eventTopics を新設して移行した。削除はせず空のまま放置している
   * （canary の 'BESS' 1件だけ値が残る）。読み書きとも行わないこと。
   */
  relatedTopics?: string[];
  publishedAt: string;
  updatedAt: string;
  createdAt: string;
  revisedAt: string;
};

/** kind の区分値（microCMS select の実値と一致させること） */
export const EVENT_KIND_POLICY = '政策';
export const EVENT_KIND_INDUSTRY = '業界';

/** 業界イベントか（kind に「業界」を含む） */
export function isIndustryKind(ev: Pick<PolicyEvent, 'kind'>): boolean {
  return Array.isArray(ev.kind) && ev.kind.includes(EVENT_KIND_INDUSTRY);
}

/**
 * 政策・法制度カレンダーの全件を取得（依頼AB）
 * - eventDate 降順（最新が先）
 * - schema 未作成の状態でも空配列で graceful return（ページがクラッシュしない設計）
 */
// P1 詳細9ページ＋一覧＋トップ＋sitemap から build 時に呼ばれるため memoize（#93）。
// 失敗時はキャッシュせず空配列（graceful・次回呼び出しで再試行）。
let _policyEventsCache: PolicyEvent[] | null = null;
let _policyEventsPromise: Promise<PolicyEvent[]> | null = null;

/**
 * イベントの表示順（/policy-calendar・/events 共通の SSOT）。
 *   第一キー: eventDate 降順（従来どおり。ここは変えない＝読者に見える本当の変更にしない）
 *   タイブレーク: title（ja ロケール昇順）→ slug 昇順
 *
 * ★2026-08-31 追加（落とし穴 #124）: 従来は microCMS の `orders: '-eventDate'` だけで、
 *   同着日の並びは「参照元 API の登録順」に暗黙依存していた。industry-events から
 *   policy-events へデータを移した瞬間に登録順が変わり、同着日の並びが入れ替わって表面化した
 *   （/events 11箇所・集合と日付は不変）。Gr11 の /grid/search と同じ
 *   「意味のあるキー → 名称 → slug」型に揃え、どの経路から読んでも決定的にする。
 */
export function compareEventsForDisplay(a: PolicyEvent, b: PolicyEvent): number {
  const da = (a.eventDate ?? '').slice(0, 10);
  const db = (b.eventDate ?? '').slice(0, 10);
  if (da !== db) return db.localeCompare(da); // eventDate 降順（新しいものが先）
  const byTitle = (a.title ?? '').localeCompare(b.title ?? '', 'ja');
  if (byTitle !== 0) return byTitle;
  return (a.slug ?? '').localeCompare(b.slug ?? '');
}

/**
 * policy-events の生の全件（kind で絞らない）。統合後の唯一の fetch 経路。
 * ★消費側は必ず getAllPolicyEvents（政策側）か getAllIndustryEvents（業界側）を使う。
 *   両者は同じ 1 回の fetch を共有するため runtime のリクエスト数は増えない（鉄則 #2）。
 *   並びは compareEventsForDisplay で決定的に固定してから返す（両ビューが同じ規則になる）。
 */
const getAllEventsRaw = async (): Promise<PolicyEvent[]> => {
  if (_policyEventsCache) return _policyEventsCache;
  if (_policyEventsPromise) return _policyEventsPromise;
  _policyEventsPromise = (async () => {
    const all: PolicyEvent[] = [];
    const limit = MICROCMS_PAGE_LIMIT;
    try {
      for (let offset = 0; offset < 500; offset += limit) {
        const data = await client.getList<PolicyEvent>({
          endpoint: 'policy-events',
          queries: { limit, offset, orders: '-eventDate,-publishedAt' },
        });
        all.push(...data.contents);
        if (data.contents.length < limit) break;
      }
    } catch {
      // schema 未作成 / 一時的エラーの場合は空配列を返してページを 200 で返す
      _policyEventsPromise = null;
      return [];
    }
    all.sort(compareEventsForDisplay);
    // Ck-1 A4: 一次で実在を確認できないレコードを表示から外す（DELETE しない・src/lib/events-excluded.ts）。
    //   ここ（唯一の fetch 経路）で外すので /events・/policy-calendar・トップ・sitemap に同時に効く。
    const visible = all.filter((ev) => !isExcludedEvent(ev.slug));
    _policyEventsCache = visible;
    return visible;
  })();
  return _policyEventsPromise;
};

/**
 * 政策・法制度カレンダー（/policy-calendar・詳細・トップ・sitemap）で使う全件。
 * API統合（2026-08-31）以降は「kind が未設定 または 政策」に限定する。
 * ★未設定を政策として通すのが要（統合前からの既存54件は kind を持たない＝PATCH していない）。
 */
export const getAllPolicyEvents = async (): Promise<PolicyEvent[]> => {
  const all = await getAllEventsRaw();
  return all.filter((ev) => !isIndustryKind(ev));
};

// ===== 業界用語FAQ（faq、依頼AD） =====
export type Faq = {
  id: string;
  question: string;
  slug: string;
  answer: string;
  category: string[]; // microCMS select は配列で返る
  relatedGlossary?: string; // 改行区切り string
  relatedExplainer?: string; // 改行区切り string
  sourceUrl?: string;
  displayOrder?: number;
  publishedAt: string;
  updatedAt: string;
  createdAt: string;
  revisedAt: string;
};

/**
 * FAQ の全件を取得（依頼AD）
 * - displayOrder 昇順 → publishedAt 降順
 * - schema 未作成 / 一時的エラー時は空配列で graceful return
 */
// /faq の generateMetadata と page 本体の双方から呼ばれるためプロセス内 memoize（#93）。
// 再生成あたり faq 実リクエスト1回を維持（Next の fetch dedupe に暗黙依存しない）。
// 失敗時はキャッシュせず空配列（graceful #100・次回呼び出しで再試行）。
let _faqCache: Faq[] | null = null;
let _faqPromise: Promise<Faq[]> | null = null;

export const getAllFaq = async (): Promise<Faq[]> => {
  if (_faqCache) return _faqCache;
  if (_faqPromise) return _faqPromise;
  _faqPromise = (async () => {
    const all: Faq[] = [];
    const limit = MICROCMS_PAGE_LIMIT;
    try {
      for (let offset = 0; offset < 500; offset += limit) {
        const data = await client.getList<Faq>({
          endpoint: 'faq',
          queries: {
            limit,
            offset,
            orders: 'displayOrder,-publishedAt',
          },
        });
        all.push(...data.contents);
        if (data.contents.length < limit) break;
      }
    } catch {
      _faqPromise = null;
      return [];
    }
    _faqCache = all;
    return all;
  })();
  return _faqPromise;
};

// ===== 業界イベント・展示会カレンダー（依頼AC。2026-08-31 以降の実体は policy-events kind=業界） =====
export type IndustryEvent = {
  id: string;
  title: string;
  slug: string;
  eventDate: string; // YYYY-MM-DD
  endDate?: string;
  venue?: string;
  location?: string;
  eventType?: string[];
  organizer: string;
  description?: string;
  officialUrl?: string;
  registrationDeadline?: string;
  /** 関連トピック。統合後は policy-events.eventTopics から写像（旧 relatedTopics は参照しない） */
  eventTopics?: string[];
  status?: string[];
  publishedAt: string;
  updatedAt: string;
  createdAt: string;
  revisedAt: string;
};

/**
 * 業界イベント・展示会の全件を取得（依頼AC）
 * - eventDate 降順（最新が先。getAllEventsRaw の orders をそのまま引き継ぐ）
 *
 * ★2026-08-31 API統合: 取得元を旧 industry-events から policy-events（kind=業界）へ切替。
 *   /events 側の描画コードを触らずに済むよう、IndustryEvent 形へ写像して返す:
 *     issuer → organizer ／ sourceUrl → officialUrl ／ eventTopics → eventTopics
 *   政策側（getAllPolicyEvents）と同じ 1 回の fetch を共有するため runtime リクエストは増えない。
 *   slug の照合は必ず kind と組で行うこと（この関数を通せば kind=業界 に限定済み）。
 */
export const getAllIndustryEvents = async (): Promise<IndustryEvent[]> => {
  const all = await getAllEventsRaw();
  return all.filter(isIndustryKind).map((ev) => ({
    id: ev.id,
    title: ev.title,
    slug: ev.slug,
    eventDate: ev.eventDate,
    endDate: ev.endDate,
    venue: ev.venue,
    location: ev.location,
    eventType: ev.eventType,
    organizer: ev.issuer, // policy-events では issuer が主催者の受け皿
    description: ev.description,
    officialUrl: ev.sourceUrl, // 同 sourceUrl が公式サイトURLの受け皿
    registrationDeadline: ev.registrationDeadline,
    eventTopics: ev.eventTopics,
    status: ev.status,
    publishedAt: ev.publishedAt,
    updatedAt: ev.updatedAt,
    createdAt: ev.createdAt,
    revisedAt: ev.revisedAt,
  }));
};

// ===== プロジェクト（projects） =====
export type Project = {
  id: string;
  name: string;
  slug: string;
  status: string[];
  outputMw?: number;
  capacityMwh?: number;
  prefecture?: string;
  city?: string;
  operator?: string;
  epc?: string;
  cod?: string;
  marketParticipation?: string[];
  sourceUrl?: string;
  body?: string;
  /**
   * 緯度（依頼AA Phase 4）。住所を Geocoding で変換した値。
   * 「接続変電所候補」セクションの距離マッチングに使用。
   * null/undefined のレコードは matching 対象外（h3 非表示）。
   */
  latitude?: number;
  /** 経度（依頼AA Phase 4）。詳細は latitude を参照。 */
  longitude?: number;
  publishedAt: string;
  updatedAt: string;
  createdAt: string;
  revisedAt: string;
};

/**
 * 緯度経度を持つ project の軽量型（依頼AA Phase 4）
 * /grid/{slug} の「周辺の蓄電所案件」で表示用。
 */
export type ProjectGeoPoint = {
  slug: string;
  name: string;
  prefecture: string | null;
  outputMw: number | null;
  capacityMwh: number | null;
  operator: string | null;
  status: string | null;
  latitude: number;
  longitude: number;
};

const PROJECT_GEO_FIELDS =
  'slug,name,prefecture,outputMw,capacityMwh,operator,status,latitude,longitude';

let _projectGeoCache: ProjectGeoPoint[] | null = null;

/**
 * 緯度経度付き projects を全件取得（モジュールスコープでキャッシュ）
 * - microCMS の fields に latitude/longitude を含めて 100 件ずつページング
 * - latitude/longitude が null/undefined のレコードは除外
 * - 落とし穴 #82: build 時間影響を抑えるためモジュールキャッシュで 1 回のみ fetch
 */
/**
 * 緯度経度付き projects を全件取得する本体（失敗は throw）。
 * 変電所の詳細をビルド時の JSON から読む便（2026-11-04）: precompute-substations が近くの案件を前もって計算するときに使う。
 * ビルドで黙って空にしないため、ここでは握りつぶさない（実行時の getAllProjectsWithCoords は従来どおり縮退する）。
 */
export const fetchProjectsWithCoords = async (out: ProjectGeoPoint[] = []): Promise<ProjectGeoPoint[]> => {
  const limit = MICROCMS_PAGE_LIMIT;
  for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
    const data = await client.getList<Project>({
      endpoint: 'projects',
      queries: {
        limit,
        offset,
        fields: PROJECT_GEO_FIELDS,
        orders: '-publishedAt',
      },
    });
    for (const p of data.contents) {
      if (
        typeof p.latitude !== 'number' ||
        typeof p.longitude !== 'number' ||
        Number.isNaN(p.latitude) ||
        Number.isNaN(p.longitude)
      ) {
        continue;
      }
      out.push({
        slug: p.slug,
        name: p.name,
        prefecture: p.prefecture ?? null,
        outputMw: typeof p.outputMw === 'number' ? p.outputMw : null,
        capacityMwh: typeof p.capacityMwh === 'number' ? p.capacityMwh : null,
        operator: p.operator ?? null,
        status: p.status && p.status.length > 0 ? p.status[0] : null,
        latitude: p.latitude,
        longitude: p.longitude,
      });
    }
    if (data.contents.length < limit) break;
  }
  return out;
};

export const getAllProjectsWithCoords = async (): Promise<
  ProjectGeoPoint[]
> => {
  if (_projectGeoCache) return _projectGeoCache;
  const out: ProjectGeoPoint[] = [];
  try {
    _projectGeoCache = await fetchProjectsWithCoords(out);
  } catch {
    _projectGeoCache = out.length > 0 ? out : []; // 途中まで取れた分は使う（従来どおり）
  }
  return _projectGeoCache;
};

/**
 * 緯度経度付き substations を全件取得（依頼AA Phase 4、モジュールキャッシュ）
 * - 既存 getChubuSubstationsForMap は area='中部' 限定だったが、本関数は area 制約なし
 *   （中部以外も将来緯度経度が追加されたら自動的に拾う）
 * - latitude/longitude が null/undefined のレコードは除外
 */
let _substationGeoAllCache: SubstationGeoPoint[] | null = null;
export const getAllSubstationsWithCoords = async (): Promise<
  SubstationGeoPoint[]
> => {
  if (_substationGeoAllCache) return _substationGeoAllCache;
  const out: SubstationGeoPoint[] = [];
  const limit = MICROCMS_PAGE_LIMIT;
  try {
    for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
      const data = await client.getList<Substation>({
        endpoint: 'substations',
        queries: {
          limit,
          offset,
          fields: SUBSTATION_MAP_FIELDS,
          orders: '-publishedAt',
        },
      });
      for (const s of data.contents) {
        if (
          typeof s.latitude !== 'number' ||
          typeof s.longitude !== 'number' ||
          Number.isNaN(s.latitude) ||
          Number.isNaN(s.longitude)
        ) {
          continue;
        }
        out.push({
          slug: s.slug,
          name: s.name,
          prefecture: s.prefecture ?? null,
          voltage_primary_kv:
            typeof s.voltage_primary_kv === 'number'
              ? s.voltage_primary_kv
              : null,
          voltage_secondary_kv:
            typeof s.voltage_secondary_kv === 'number'
              ? s.voltage_secondary_kv
              : null,
          cap_avail_mw:
            typeof s.cap_avail_mw === 'number' ? s.cap_avail_mw : null,
          n1_eligible: s.n1_eligible === true,
          oc_possibility:
            s.oc_possibility && s.oc_possibility.length > 0
              ? s.oc_possibility[0]
              : null,
          latitude: s.latitude,
          longitude: s.longitude,
        });
      }
      if (data.contents.length < limit) break;
    }
    _substationGeoAllCache = out;
  } catch {
    _substationGeoAllCache = out.length > 0 ? out : [];
  }
  return _substationGeoAllCache;
};

/**
 * 蓄電所一覧に載せている projects の軽い一覧（ニュースのページの直し便・その 2・2026-12-25）。
 * ニュースの詳細ページの「蓄電所一覧で見る」（名前での照合・検索の件数）に使う。本文・緯度経度は取らない。
 * 一覧から外したもの（EXCLUDED・301 元）は入れない（/projects の掲載件数と同じ集合）。
 * プロセスの中で 1 回だけ取る。途中で失敗したら覚えない（空を覚えると、次の描画でも枠が出なくなる）。
 */
export type ProjectLite = Pick<Project, 'slug' | 'name'> & {
  status?: string[] | null;
  prefecture?: string | null;
  city?: string | null;
  outputMw?: number | null;
  capacityMwh?: number | null;
  operator?: string | null;
  epc?: string | null;
  cod?: string | null;
  /** 出典の URL（ニュースの記事と同じ出典の行をつなぐ・2026-12-27） */
  sourceUrl?: string | null;
};
let _projectLiteCache: ProjectLite[] | null = null;
export const getAllProjectsLite = async (): Promise<ProjectLite[]> => {
  if (_projectLiteCache) return _projectLiteCache;
  const out: ProjectLite[] = [];
  try {
    const limit = MICROCMS_PAGE_LIMIT;
    for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
      const data = await client.getList<Project>({
        endpoint: 'projects',
        queries: {
          limit,
          offset,
          orders: '-publishedAt',
          fields: 'slug,name,status,prefecture,city,outputMw,capacityMwh,operator,epc,cod,sourceUrl',
        },
      });
      for (const p of data.contents) {
        if (!p.slug || !p.name || isListExcludedProject(p.slug)) continue;
        out.push({
          slug: p.slug,
          name: p.name,
          status: p.status ?? null,
          prefecture: p.prefecture ?? null,
          city: p.city ?? null,
          outputMw: typeof p.outputMw === 'number' ? p.outputMw : null,
          capacityMwh: typeof p.capacityMwh === 'number' ? p.capacityMwh : null,
          operator: p.operator ?? null,
          epc: p.epc ?? null,
          cod: p.cod ?? null,
          sourceUrl: p.sourceUrl ?? null,
        });
      }
      if (data.contents.length < limit) break;
    }
    _projectLiteCache = out;
    return out;
  } catch {
    return [];
  }
};

export const getProjectList = async (queries?: MicroCMSQueries) => {
  return await client.getList<Project>({ endpoint: 'projects', queries });
};
export const getAllProjects = async (): Promise<Project[]> => {
  const all: Project[] = [];
  const limit = MICROCMS_PAGE_LIMIT;
  for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
    const data = await client.getList<Project>({
      endpoint: 'projects',
      queries: { limit, offset, orders: '-publishedAt' },
    });
    all.push(...data.contents);
    if (data.contents.length < limit) break;
  }
  return all;
};
export const getProjectBySlug = async (slug: string): Promise<Project | null> => {
  // rate limit(429) 等で throw→500 にしない。失敗時 null → page 側 notFound()（P0 監査）
  try {
    const data = await client.getList<Project>({
      endpoint: 'projects',
      queries: { filters: `slug[equals]${slug}`, limit: 1 },
    });
    return data.contents[0] ?? null;
  } catch {
    return null;
  }
};
export const getAllProjectSlugs = async (): Promise<{ slug: string }[]> => {
  const slugs: { slug: string }[] = [];
  const limit = MICROCMS_PAGE_LIMIT;
  for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
    const data = await client.getList<Project>({
      endpoint: 'projects',
      queries: { limit, offset, fields: 'slug', orders: '-publishedAt' },
    });
    slugs.push(...data.contents.map((p) => ({ slug: p.slug })));
    if (data.contents.length < limit) break;
  }
  return slugs;
};

// ===== ニュース（news） =====
export type News = {
  id: string;
  title: string;
  slug: string;
  category: string[]; // 配列形式（'編集部', '連系', '投資' 等）
  lead: string;
  body: string;
  sourceName?: string;
  sourceUrl?: string;
  tags?: string;
  ogImage?: { url: string; height: number; width: number };
  publishedAt: string;
  updatedAt: string;
  createdAt: string;
  revisedAt: string;
};

export const getNewsList = async (queries?: MicroCMSQueries) => {
  return await client.getList<News>({ endpoint: 'news', queries });
};

// 一覧ページ用の軽量フィールド（body は除外して ISR fallback サイズを抑制）
const NEWS_LIST_FIELDS =
  'id,title,slug,category,lead,sourceName,sourceUrl,tags,ogImage,publishedAt,updatedAt,createdAt,revisedAt';

export const getAllNews = async (): Promise<News[]> => {
  const all: News[] = [];
  const limit = MICROCMS_PAGE_LIMIT;
  let totalCount: number | undefined;
  for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
    const data = await client.getList<News>({
      endpoint: 'news',
      queries: {
        limit,
        offset,
        orders: '-publishedAt,-createdAt',
        fields: NEWS_LIST_FIELDS,
      },
    });
    totalCount ??= data.totalCount;
    all.push(...data.contents);
    if (data.contents.length < limit) break;
  }
  return dedupeBy(all, (n) => n.id, 'getAllNews', totalCount);
};

export const getNewsBySlug = async (slug: string): Promise<News | null> => {
  // rate limit(429) 等で throw→500 にしない。失敗時 null → page 側 notFound()（P0 監査）
  try {
    const data = await client.getList<News>({
      endpoint: 'news',
      queries: { filters: `slug[equals]${slug}`, limit: 1 },
    });
    return data.contents[0] ?? null;
  } catch {
    return null;
  }
};

export const getAllNewsSlugs = async (): Promise<{ slug: string }[]> => {
  const slugs: { slug: string }[] = [];
  const limit = MICROCMS_PAGE_LIMIT;
  let totalCount: number | undefined;
  for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
    const data = await client.getList<News>({
      endpoint: 'news',
      queries: { limit, offset, fields: 'slug', orders: '-publishedAt,-createdAt' },
    });
    totalCount ??= data.totalCount;
    slugs.push(...data.contents.map((n) => ({ slug: n.slug })));
    if (data.contents.length < limit) break;
  }
  return dedupeBy(slugs, (n) => n.slug, 'getAllNewsSlugs', totalCount);
};

// =================================================================
// patch_v6_fix : 業界ニュース と 編集部お知らせ の分離関数
// =================================================================

/** 業界ニュースのみ取得（'編集部' カテゴリを除外） → /news で使用 */
export const getIndustryNews = async (): Promise<News[]> => {
  const all = await getAllNews();
  // off-topic PR-import も除外（news-excluded SSOT・非破壊）: /news 一覧・カテゴリ/年ハブ・
  // sitemap・件数集計すべてここ経由。詳細ページは getNewsBySlug 直取得のため残置＝noindex は page 側。
  // P0 主題ゲート（news分析2026-07-18）: 「title または本文」判定は prebuild 事前計算
  // （news-topic-exclusions.json）＝一覧・カテゴリ・年別・トップ・sitemap・generateStaticParams に一貫適用（#109）
  return all.filter(
    (n) =>
      !(n.category && n.category.includes('編集部')) &&
      !isExcludedNews(n.slug) &&
      !isTopicExcludedNews(n.slug)
  );
};

/** お知らせのみ取得（'編集部' カテゴリのみ） → /info で使用 */
export const getSiteInfo = async (): Promise<News[]> => {
  const all = await getAllNews();
  return all.filter(
    (n) => n.category && n.category.includes('編集部')
  );
};

/** お知らせの slug 一覧 → /info/[slug] の generateStaticParams 用 */
export const getSiteInfoSlugs = async (): Promise<{ slug: string }[]> => {
  const all = await getSiteInfo();
  return all.map((n) => ({ slug: n.slug }));
};

/** /news/[slug] の generateStaticParams 用：業界ニュースの slug 一覧 */
export const getIndustryNewsSlugs = async (): Promise<{ slug: string }[]> => {
  const all = await getIndustryNews();
  return all.map((n) => ({ slug: n.slug }));
};

// =================================================================
// patch_v10_operators_frontend : 事業者ナビ（operators）
// 既存の src/lib/microcms.ts の末尾に追記してください
// =================================================================

// ===== 事業者（operators）の型定義 =====
export type Operator = {
  id: string;
  name: string;
  slug: string;
  nameEn?: string;
  category: string[]; // 複数選択（20カテゴリ）
  corporateType?: string;
  websiteUrl?: string;
  prefecture?: string;
  city?: string;
  foundedYear?: number;
  listedMarket?: string;
  ticker?: string;
  description: string;
  products?: string;
  bessRelation: string;
  body?: string;
  sourceUrl?: string;
  /**
   * 略称・短縮形（依頼Z）。本文に出現する truncation 表記を明示登録する。
   * microCMS schema は「テキストエリア（複数行）」方式（江田さん判断）。
   * 1行に1つの alias を記入し、改行（\n）で区切る。
   * 例: "JFEエンジ\nJFE-E"、"東急"、"TMEIC" 等。
   * パース側で split('\n') + trim + length>=2 フィルタ。
   * 値が無い operator では undefined。
   */
  aliases?: string;
  publishedAt: string;
  updatedAt: string;
  createdAt: string;
  revisedAt: string;
};

export const getOperatorList = async (queries?: MicroCMSQueries) => {
  return await client.getList<Operator>({ endpoint: 'operators', queries });
};

/**
 * 事業者総数の安全取得（総点検フォローアップA-1・2026-08-07）。
 * totalCount のみ参照（+1req・#93 の確立パターン）。429等の縮退時は 500 を出さない。
 * 横断ページのリンク文言「（全国N社）」の固定値を撲滅し、増減に自動追従させる。
 * ★Ck-1a ■2-6（2026-09-22）: 取れないときは null を返し、呼び出し側は**件数を出さない**。
 *   以前は固定のフォールバック値（550／544）を返しており、取得に失敗した瞬間に実数と違う数字が出ていた。
 *   /operators・/events・/faq の件数もこの関数に一本化した（#121: 同じ意味の値を二箇所で算出しない）。
 */
export const getOperatorCountSafe = async (): Promise<number | null> => {
  try {
    const r = await getOperatorList({ limit: 1, fields: 'id' });
    // 2026-08-23: 抽出断片（301元・operators-excluded.ts）は一覧に出ないため件数からも差し引く。
    // Ck-1a: 非表示の企業（HIDDEN_OPERATORS）も EXCLUDED_OPERATOR_SLUGS に含まれる。
    // 除外 slug は microCMS に実在する前提（middleware が 301 で吸収し DELETE はしない）。
    const n = r.totalCount - EXCLUDED_OPERATOR_SLUGS.size;
    return n > 0 ? n : null;
  } catch {
    return null;
  }
};

export const getAllOperators = async (): Promise<Operator[]> => {
  const all: Operator[] = [];
  const limit = MICROCMS_PAGE_LIMIT;
  // 403件想定 → 余裕を持って 1000 件まで対応
  for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
    const data = await client.getList<Operator>({
      endpoint: 'operators',
      queries: { limit, offset, orders: 'name,-publishedAt' },
    });
    all.push(...data.contents);
    if (data.contents.length < limit) break;
  }
  // Ck-1a ■1-3: 一次で実在を確認できない企業を外す（DELETE しない・src/lib/operators-excluded.ts の HIDDEN_OPERATORS）。
  //   301 元（抽出断片）は従来どおり各ページ側の isExcludedOperator で外す（ここでは外さない＝既存の集計を変えない）。
  return all.filter((o) => !isHiddenOperator(o.slug));
};

export const getOperatorBySlug = async (
  slug: string
): Promise<Operator | null> => {
  // Ck-1a ■1-3: 非表示の企業は詳細も出さない（null → page 側 notFound()）
  if (isHiddenOperator(slug)) return null;
  // microCMS では PUT で content-id を指定したため id == slug
  // ただし安全のため filters でも検索可能にする
  try {
    const data = await client.get<Operator>({
      endpoint: 'operators',
      contentId: slug,
    });
    return data;
  } catch {
    // フォールバック：filters で検索（rate limit 等で再 throw しないよう guard、429→500回避）
    try {
      const data = await client.getList<Operator>({
        endpoint: 'operators',
        queries: { filters: `slug[equals]${slug}`, limit: 1 },
      });
      return data.contents[0] ?? null;
    } catch {
      return null;
    }
  }
};

export const getAllOperatorSlugs = async (): Promise<{ slug: string }[]> => {
  const slugs: { slug: string }[] = [];
  const limit = MICROCMS_PAGE_LIMIT;
  for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
    const data = await client.getList<Operator>({
      endpoint: 'operators',
      queries: { limit, offset, fields: 'slug', orders: '-publishedAt' },
    });
    slugs.push(...data.contents.map((o) => ({ slug: o.slug })));
    if (data.contents.length < limit) break;
  }
  return slugs.filter((o) => !isHiddenOperator(o.slug));
};

// =================================================================
// patch_v11_cross_links : クロスリンク連携の追加関数
// 既存の src/lib/microcms.ts の末尾に追記してください
// =================================================================

// ===== relatedOperators / relatedTerms 型拡張 =====
// 既存の News 型は src/lib/microcms.ts に定義済み。
// microCMS は depth=1 でレスポンスに参照先データを展開して返す。
export type NewsWithRelations = News & {
  relatedOperators?: Operator[];
  relatedTerms?: Glossary[];
};

// 用語名 → slug の正規化用に軽量な Map を作るヘルパ
export type TermLite = { term: string; slug: string; english?: string };

// 依頼AI 落とし穴対策: build 時に /glossary/[slug] 1,516件 から呼ばれるため、
// module-level memoization で全件 fetch を 1 回に抑える
// (caching なしだと 1,516 × 1,516 = 2.3M items の重複 fetch で worker OOM)
let _glossaryLiteCache: TermLite[] | null = null;
let _glossaryLitePromise: Promise<TermLite[]> | null = null;

export const getGlossaryLiteList = async (): Promise<TermLite[]> => {
  if (_glossaryLiteCache) return _glossaryLiteCache;
  if (_glossaryLitePromise) return _glossaryLitePromise;
  _glossaryLitePromise = (async () => {
    const all: TermLite[] = [];
    const limit = MICROCMS_PAGE_LIMIT;
    for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
      const data = await client.getList<Glossary>({
        endpoint: 'glossary',
        queries: { limit, offset, fields: 'term,slug,english', orders: '-publishedAt' },
      });
      all.push(
        ...data.contents.map((g) => ({
          term: g.term,
          slug: g.slug,
          english: g.english,
        }))
      );
      if (data.contents.length < limit) break;
    }
    _glossaryLiteCache = all;
    return all;
  })();
  return _glossaryLitePromise;
};

// =================================================================
// 用語集 → ニュース・解説 の逆引き
// =================================================================

/**
 * 指定 glossary id を含むニュースを取得（最新順、limit指定可）
 * microCMS filter: relatedTerms[contains]={glossaryId}
 */
export const getNewsByTermId = async (
  glossaryId: string,
  limit = 10
): Promise<News[]> => {
  try {
    const data = await client.getList<News>({
      endpoint: 'news',
      queries: {
        filters: `relatedTerms[contains]${glossaryId}`,
        orders: '-publishedAt',
        limit,
      },
    });
    return data.contents;
  } catch {
    return [];
  }
};

/**
 * 指定用語名を含む解説を取得（CSV文字列の relatedTerms をフィルタ）
 * microCMS filter: relatedTerms[contains]={termName}
 */
export const getExplainersByTermName = async (
  termName: string,
  limit = 5
): Promise<Explainer[]> => {
  try {
    const data = await client.getList<Explainer>({
      endpoint: 'explainer',
      queries: {
        filters: `relatedTerms[contains]${termName}`,
        orders: '-publishedAt',
        limit,
      },
    });
    return data.contents.filter((e) => !isExcludedExplainer(e.slug)); // Ck-1b ■6
  } catch {
    return [];
  }
};

// =================================================================
// 用語 → 事業者・プロジェクト・同類用語 の逆引き (依頼AI)
// =================================================================

/**
 * microCMS filters クエリの「複数フィールド × 複数 term」OR チェインを構築。
 * 落とし穴 #95 (緊急修正): term.term == term.english の場合 (英語 origin 用語、
 * Configuration Management / LFP / BIM 等) で重複 filter が発生し
 * 4倍負荷リクエストとなり microCMS 警告対象になった事象への対処。
 *
 * 防御:
 *   1. dedupe (Set 重複排除)
 *   2. trim + 空文字除外
 *   3. length >= 3 (短語の wildcard マッチ防止、SQL injection 的負荷も抑止)
 *
 * 出力: 例 termNames=["PCS"], fields=["body","description"]
 *       → "body[contains]PCS[or]description[contains]PCS"
 *
 * 出力: 例 termNames=["A","A","",null,"  ","ABC"], fields=["body"]
 *       → "body[contains]ABC"  (A は length<3、null/空/重複は除外)
 */
export const buildContainsFilter = (termNames: (string | undefined | null)[], fields: string[]): string => {
  // Step 1: trim + 空文字除外 + 短語(<3)除外 + dedupe
  const cleaned: string[] = [];
  const seen = new Set<string>();
  for (const raw of termNames) {
    if (!raw) continue;
    const t = raw.trim();
    if (t.length < 3) continue; // 短語除外
    if (seen.has(t)) continue;  // dedupe
    seen.add(t);
    cleaned.push(t);
  }
  if (cleaned.length === 0) return '';
  // Step 2: term × fields の filter 生成
  const parts: string[] = [];
  for (const t of cleaned) {
    for (const f of fields) {
      parts.push(`${f}[contains]${t}`);
    }
  }
  return parts.join('[or]');
};

/**
 * 用語名を本文中に含む事業者を取得 (依頼AI、落とし穴 #95 修正済)
 * - operator は relatedTerms フィールド未保有のため body/description を対象に
 * - termNames は dedupe + 短語除外 で重複 filter を防止
 */
export const getOperatorsByTermName = async (
  termNames: (string | undefined | null)[],
  limit = 5
): Promise<Operator[]> => {
  try {
    const filters = buildContainsFilter(termNames, ['body', 'description']);
    if (!filters) return [];
    const data = await client.getList<Operator>({
      endpoint: 'operators',
      queries: { filters, limit, orders: 'name' },
    });
    return data.contents.filter((o) => !isHiddenOperator(o.slug)); // Ck-1a ■1-3
  } catch {
    return [];
  }
};

/**
 * 用語名を本文中に含むプロジェクトを取得 (依頼AI、落とし穴 #95 修正済)
 */
export const getProjectsByTermName = async (
  termNames: (string | undefined | null)[],
  limit = 5
): Promise<Project[]> => {
  try {
    const filters = buildContainsFilter(termNames, ['body', 'name']);
    if (!filters) return [];
    const data = await client.getList<Project>({
      endpoint: 'projects',
      queries: { filters, limit, orders: '-publishedAt' },
    });
    return data.contents;
  } catch {
    return [];
  }
};

/**
 * 用語名を question に含む FAQ を取得 (依頼BG)
 * - 落とし穴 #95 対策: buildContainsFilter 経由で dedupe + 短語除外
 * - 落とし穴 #97 対策: answer 全文検索は microCMS 504 timeout の原因のため
 *   question のみに絞る (FAQ question は短く specific、関連性十分)
 * - orders は microCMS デフォルト (-publishedAt) を使用、明示指定は load 増の可能性
 * - 1 glossary term につき最大 5 件
 */
export const getFaqsByTerm = async (
  termNames: (string | undefined | null)[],
  limit = 5
): Promise<Faq[]> => {
  try {
    // question only - answer は重い (504 timeout 原因)
    const filters = buildContainsFilter(termNames, ['question']);
    if (!filters) return [];
    const data = await client.getList<Faq>({
      endpoint: 'faq',
      queries: { filters, limit },
    });
    return data.contents;
  } catch {
    return [];
  }
};

/**
 * 同じ subcategory に属する他の glossary 用語を取得 (依頼AI)
 * microCMS filter: subcategory[equals]{subcategory}
 * 指定 slug は除外
 */
export const getGlossaryBySubcategory = async (
  subcategory: string,
  excludeSlug: string,
  limit = 8
): Promise<TermLite[]> => {
  if (!subcategory) return [];
  try {
    const data = await client.getList<Glossary>({
      endpoint: 'glossary',
      queries: {
        filters: `subcategory[equals]${subcategory}`,
        fields: 'id,term,slug,english',
        limit: limit + 1, // 自分を除外する分余裕
        orders: 'term',
      },
    });
    return data.contents
      .filter((g) => g.slug !== excludeSlug)
      .slice(0, limit)
      .map((g) => ({ term: g.term, slug: g.slug, english: g.english }));
  } catch {
    return [];
  }
};

/**
 * 同じ category に属する他の glossary 用語を取得 (依頼AI、_一般 fallback 用)
 * microCMS filter: category[contains]{category}
 */
export const getGlossaryByCategory = async (
  category: string,
  excludeSlug: string,
  limit = 8
): Promise<TermLite[]> => {
  if (!category) return [];
  try {
    const data = await client.getList<Glossary>({
      endpoint: 'glossary',
      queries: {
        filters: `category[contains]${category}`,
        fields: 'id,term,slug,english',
        limit: limit + 1,
        orders: 'term',
      },
    });
    return data.contents
      .filter((g) => g.slug !== excludeSlug)
      .slice(0, limit)
      .map((g) => ({ term: g.term, slug: g.slug, english: g.english }));
  } catch {
    return [];
  }
};

// =================================================================
// 事業者 → ニュース の逆引き
// =================================================================

/**
 * 指定 operator id を含むニュースを取得
 * microCMS filter: relatedOperators[contains]={operatorId}
 */
export const getNewsByOperatorId = async (
  operatorId: string,
  limit = 10
): Promise<News[]> => {
  try {
    const data = await client.getList<News>({
      endpoint: 'news',
      queries: {
        filters: `relatedOperators[contains]${operatorId}`,
        orders: '-publishedAt',
        limit,
      },
    });
    return data.contents;
  } catch {
    return [];
  }
};

// =================================================================
// 事業者 → プロジェクト の逆引き
// =================================================================

/**
 * 指定事業者名（部分一致）でプロジェクトを取得
 * Project.operator は文字列フィールド。完全一致でなく contains で絞る。
 */
export const getProjectsByOperatorName = async (
  operatorName: string,
  limit = 10
): Promise<Project[]> => {
  if (!operatorName) return [];
  try {
    // 株式会社等を除いた短縮名で検索（例:「株式会社レノバ」→「レノバ」）
    const shortName = operatorName
      .replace(/(株式会社|合同会社|有限会社|（株）|\(株\)|ホールディングス)/g, '')
      .trim();
    const searchName = shortName.length >= 3 ? shortName : operatorName;
    const data = await client.getList<Project>({
      endpoint: 'projects',
      queries: {
        filters: `operator[contains]${searchName}`,
        orders: '-publishedAt',
        limit,
      },
    });
    return data.contents;
  } catch {
    return [];
  }
};

// =================================================================
// 詳細ページ用：関連付き News 取得
// =================================================================

/**
 * News をslugで取得（depth=1で relatedOperators/relatedTerms を展開）
 */
export const getNewsBySlugWithRelations = async (
  slug: string
): Promise<NewsWithRelations | null> => {
  try {
    const data = await client.getList<NewsWithRelations>({
      endpoint: 'news',
      queries: {
        filters: `slug[equals]${slug}`,
        depth: 1,
        limit: 1,
      },
    });
    return data.contents[0] ?? null;
  } catch {
    return null;
  }
};

/* =================================================================
   patch_v13_links_page : お役立ちサイトAPI連携の追加関数
   既存の src/lib/microcms.ts の末尾に追記してください
   ================================================================= */

/* 型定義 */
export type LinkSite = {
  id: string;
  slug: string;
  title: string;
  url: string;
  siteNameEn?: string;
  description: string;
  category: string[];
  country?: string[];
  language?: string[];
  importance?: string[];
  accessType?: string[];
  contentTypes?: string[];
  tags?: string;
  iconUrl?: string;
  lastChecked?: string;
  displayOrder?: number;
  relatedTerms?: Glossary[];
  relatedOperators?: Operator[];
  publishedAt?: string;
  updatedAt?: string;
};

export type LinkSiteLite = {
  id: string;
  slug: string;
  title: string;
  url: string;
  description: string;
  category: string[];
  country?: string[];
  importance?: string[];
  contentTypes?: string[];
  tags?: string;
  displayOrder?: number;
};

const LINK_LIST_FIELDS =
  'id,slug,title,url,description,category,country,importance,contentTypes,tags,displayOrder';

export const getAllLinks = async (): Promise<LinkSiteLite[]> => {
  try {
    const all: LinkSiteLite[] = [];
    let offset = 0;
    while (true) {
      const data = await client.getList<LinkSiteLite>({
        endpoint: 'links',
        // ★並びは必ず一意にする（落とし穴 #124 のページング版・2026-09-30 Ck-2 実行便②で実害）。
        //   displayOrder は同着が多い（22 値・最大 13 件）。同着のまま offset でページングすると、ページの境目で
        //   同じレコードが 2 ページに入り、代わりに 1 件が抜ける。② の POST 2 件で境目が同着の中にずれ、
        //   /links に同じカードが 2 枚出て件数が 1 多く表示された（全 200 件・正は 199）。
        //   publishedAt は全件で一意なので第二キーに置く（FAQ の取得と同じ書き方）。
        queries: { fields: LINK_LIST_FIELDS, limit: MICROCMS_PAGE_LIMIT, offset, orders: 'displayOrder,-publishedAt' },
      });
      all.push(...data.contents);
      if (data.contents.length < MICROCMS_PAGE_LIMIT) break;
      offset += MICROCMS_PAGE_LIMIT;
      if (offset >= MICROCMS_MAX_OFFSET) break;
    }
    // 念のための重複除去（id 基準）。並びが一意なら起きないが、起きたときに同じカードを 2 枚出さない。
    const seen = new Set<string>();
    const unique = all.filter((l) => (seen.has(l.id) ? false : (seen.add(l.id), true)));
    // Ck-1a: 宛先を一次で確認できないエントリを外す（DELETE しない・src/lib/links-excluded.ts の HIDDEN_LINKS）
    return unique.filter((l) => !isHiddenLink(l.slug));
  } catch {
    return [];
  }
};

export const getLinkBySlug = async (slug: string): Promise<LinkSite | null> => {
  // Ck-1a: 非表示のエントリは詳細も出さない（null → page 側 notFound()）
  if (isHiddenLink(slug)) return null;
  try {
    const data = await client.getList<LinkSite>({
      endpoint: 'links',
      queries: { filters: `slug[equals]${slug}`, depth: 1, limit: 1 },
    });
    return data.contents[0] ?? null;
  } catch {
    return null;
  }
};

/**
 * /links の掲載件数（一覧と同じ数＝除外リストを差し引いた数）。totalCount のみ参照（+1req）。
 * 取れないときは null を返し、呼び出し側は件数を出さない（Ck-1a ■2-11・焼き込み「210件」の撲滅）。
 * 除外 slug は microCMS に実在する前提（非表示は DELETE しない方針）。
 */
export const getLinkCountSafe = async (): Promise<number | null> => {
  try {
    const r = await client.getList<LinkSiteLite>({ endpoint: 'links', queries: { limit: 1, fields: 'id' } });
    const n = r.totalCount - LINKS_EXCLUDED_SLUGS.size;
    return n > 0 ? n : null;
  } catch {
    return null;
  }
};

export const getAllLinkSlugs = async (): Promise<{ slug: string }[]> => {
  try {
    const links = await getAllLinks();
    return links.map((l) => ({ slug: l.slug }));
  } catch {
    return [];
  }
};

/* =================================================================
   系統空き容量DB (substations) — 現在10社8,225件（東京電力PG含む・2026-06）
   - microCMS フィールドは 20字制限のショートキー (cap_*, op_*, oc_*)
   - select 系は配列 (operator/area/voltage_class/oc_possibility/data_source_format)
   - relation は空配列で初期投入済み
   ================================================================= */

export type Substation = {
  id: string;
  slug: string;
  name: string;
  operator: string[];
  area: string[];
  prefecture?: string;
  city?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  voltage_primary_kv?: number;
  voltage_secondary_kv?: number;
  voltage_class?: string[];
  units?: number;
  capacity_total_mw?: number;
  cap_operational_mw?: number;
  op_constraint?: string;
  forecast_flow_mw?: number;
  cap_avail_mw?: number;
  cap_avail_upper_mw?: number;
  n1_eligible?: boolean;
  /** N1b: 表示区分（静的リスト由来の一覧で付く。runtime の個別ページは n1StatusOf で同じ規則を当てる） */
  n1_status?: N1Status;
  n1_capacity_mw?: number;
  oc_possibility?: string[];
  oc_target_self?: string;
  oc_target_upper?: string;
  external_id?: string;
  non_firm_eligible?: boolean;
  reinforcement_plan?: string;
  conn_cost_typical?: string;
  control_frequency?: number;
  notes?: string;
  source_url: string;
  data_source_format?: string[];
  last_updated?: string;
  fetched_at?: string;
  relatedOperators?: Operator[];
  relatedNews?: News[];
  relatedTerms?: Glossary[];
  relatedSubsidies?: Subsidy[];
  publishedAt: string;
  updatedAt: string;
  createdAt: string;
  revisedAt: string;
};

// forecast_flow_mw: /tracker/grid が関西の算出値の負を 0 と表示するため（小さな直し便・2026-11-07・取得の回数は変わらない）
const SUBSTATION_LIST_FIELDS =
  'id,slug,name,operator,area,prefecture,voltage_primary_kv,voltage_secondary_kv,voltage_class,units,capacity_total_mw,cap_operational_mw,cap_avail_mw,cap_avail_upper_mw,forecast_flow_mw,n1_eligible,n1_capacity_mw,oc_possibility,non_firm_eligible,source_url,last_updated,fetched_at';

type SubstationListOpts = {
  limit?: number;
  offset?: number;
  area?: string;
  operator?: string;
  fields?: string;
  orders?: string;
};

export const getSubstationList = async (
  opts: SubstationListOpts = {}
): Promise<{ contents: Substation[]; totalCount: number }> => {
  const queries: MicroCMSQueries = {
    limit: opts.limit ?? 100,
    offset: opts.offset ?? 0,
    fields: opts.fields ?? SUBSTATION_LIST_FIELDS,
    orders: withPublishedAtTieBreak(opts.orders ?? 'name'),
  };
  const filters: string[] = [];
  if (opts.area) filters.push(`area[contains]${opts.area}`);
  if (opts.operator) filters.push(`operator[contains]${opts.operator}`);
  if (filters.length) queries.filters = filters.join('[and]');
  try {
    const data = await client.getList<Substation>({
      endpoint: 'substations',
      queries,
    });
    return { contents: data.contents, totalCount: data.totalCount ?? 0 };
  } catch {
    return { contents: [], totalCount: 0 };
  }
};

/**
 * 変電所の全件取得（Ck2h §4・2026-10-07）。getSubstationList はページ単位の失敗を握りつぶして空を返すため、
 * 途中のページで失敗すると、そこで打ち切った「部分的な件数」が成功として返っていた。
 * 最初のページの totalCount と照合し、足りなければ WARN（warnIfMissing・Ck2g §10）を出して complete=false を返す。
 * throw はしない（sitemap は部分でも出す＝従来どおり）。照合は凍結除外の「前」で行う
 * （totalCount は凍結を含む microCMS の件数。除外後で比べると凍結の件数ぶん常に足りなく見える）。
 * summary.total（precompute）とは比べない: runtime の取得は Data Cache（#116・#112）の旧い応答で描画されうるので、
 * 取得は成功しているのに「失敗」と誤判定する窓がある。同じ取得の 1 ページ目の totalCount ならふつうは時点がそろう。
 * ただしページごとに Data Cache の再検証は独立しているので、ページ間で時点がずれると取得が成功していても complete=false になりうる
 * （その間は静的集計の表示になるだけ＝誤った数は出ない・最長 revalidate の間）。
 * 1 ページ目の失敗は totalCount 0・件数 0 になり WARN は出ない（呼び出し側の 0 件判定で扱う）。
 */
export const getAllSubstationsChecked = async (
  opts: { area?: string; operator?: string } = {}
): Promise<{ items: Substation[]; complete: boolean }> => {
  const all: Substation[] = [];
  const limit = MICROCMS_PAGE_LIMIT;
  let totalCount: number | undefined;
  // 落とし穴 #48: offset 上限は MICROCMS_MAX_OFFSET（共通定数）で一元管理
  for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
    const page = await getSubstationList({
      limit,
      offset,
      area: opts.area,
      operator: opts.operator,
    });
    totalCount ??= page.totalCount;
    all.push(...page.contents);
    if (page.contents.length < limit) break;
  }
  warnIfMissing('getAllSubstations', all.length, totalCount);
  const complete = !(typeof totalCount === 'number' && all.length < totalCount);
  // 凍結変電所（更新停止・substations-frozen.ts）は一覧・集計から除外する。
  // BM積み残しの是正（2026-08-16）: /grid は除外済みだったがエリア詳細・県ページが未適用で、
  // 東京 1,718（/grid）と 1,719（/grid/tokyo）、静岡 251 と 252 の食い違いが出ていた。
  // 詳細ページ（2026-11-04〜 ビルド時の JSON・grid-detail-static.ts）は凍結も含む＝URL は 200 のまま維持する。
  return { items: all.filter((s) => !FROZEN_SUBSTATION_SLUGS.has(s.slug)), complete };
};

/** 変電所の全件（凍結除外）。ページの集め方は getAllSubstationsChecked の 1 か所だけ（部分失敗は WARN・配列はそのまま返す） */
export const getAllSubstations = async (
  opts: { area?: string; operator?: string } = {}
): Promise<Substation[]> => (await getAllSubstationsChecked(opts)).items;

// 変電所の詳細（/grid/[slug]）は 2026-11-04 からビルド時の JSON（src/lib/grid-detail-static.ts）から読む。
// 実行時の getSubstationBySlug（429 → null → 404 が revalidate つきでキャッシュされた）は外した。

export const getAllSubstationSlugs = async (): Promise<{ slug: string }[]> => {
  const slugs: { slug: string }[] = [];
  const limit = MICROCMS_PAGE_LIMIT;
  // 落とし穴 #48: offset 上限は MICROCMS_MAX_OFFSET（共通定数）で一元管理
  for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
    try {
      const data = await client.getList<Substation>({
        endpoint: 'substations',
        queries: { limit, offset, fields: 'slug', orders: '-publishedAt' },
      });
      slugs.push(...data.contents.map((s) => ({ slug: s.slug })));
      if (data.contents.length < limit) break;
    } catch {
      break;
    }
  }
  return slugs;
};

export const getSubstationsByArea = async (
  area: string,
  limit = 100
): Promise<Substation[]> => {
  const { contents } = await getSubstationList({ area, limit });
  return contents;
};

export const getSubstationsByOperator = async (
  operator: string,
  limit = 100
): Promise<Substation[]> => {
  const { contents } = await getSubstationList({ operator, limit });
  return contents;
};

/** 関連事業者の自動マッチ：operator フィールドにマッチする事業者を上位 N 社 */
/**
 * 送配電事業者の名前を含む事業者（関連事業者のバッジ）。失敗は throw。
 * 変電所の詳細をビルド時の JSON から読む便（2026-11-04）: precompute-substations が事業者ごとに 1 回だけ呼び、結果を JSON に持つ。
 */
export const fetchRelatedOperatorsForSubstation = async (
  operatorName: string,
  limit = 5
): Promise<Operator[]> => {
  if (!operatorName) return [];
  const data = await client.getList<Operator>({
    endpoint: 'operators',
    queries: {
      filters: `name[contains]${operatorName}`,
      limit,
      fields: 'id,slug,name,description,category,prefecture',
    },
  });
  return data.contents.filter((o) => !isHiddenOperator(o.slug)); // Ck-1a ■1-3
};

/* =================================================================
   Phase 4-pre: 中部地方 Leaflet 地図ページ用ライト型
   - 既存 SUBSTATION_LIST_FIELDS は latitude/longitude を含まない（list 派生最小化用）
   - マップ専用の細い fields で list 取得 → 緯度経度 null を除外
   ================================================================= */

export type SubstationGeoPoint = {
  slug: string;
  name: string;
  prefecture: string | null;
  voltage_primary_kv: number | null;
  voltage_secondary_kv: number | null;
  cap_avail_mw: number | null;
  n1_eligible: boolean;
  oc_possibility: string | null;
  latitude: number;
  longitude: number;
};

const SUBSTATION_MAP_FIELDS =
  'slug,name,prefecture,voltage_primary_kv,voltage_secondary_kv,cap_avail_mw,n1_eligible,oc_possibility,latitude,longitude';

/**
 * 中部エリアの緯度経度付き変電所のみを取得（Leaflet マップ用）
 * - area = 中部 で絞り込み（中部電力PG 配下のみ）
 * - latitude/longitude が null/undefined のレコードは除外
 * - 落とし穴 #48: offset cap は 20,000 で安全側
 */
export const getChubuSubstationsForMap = async (): Promise<
  SubstationGeoPoint[]
> => {
  const all: Substation[] = [];
  const limit = MICROCMS_PAGE_LIMIT;
  for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
    try {
      const data = await client.getList<Substation>({
        endpoint: 'substations',
        queries: {
          limit,
          offset,
          fields: SUBSTATION_MAP_FIELDS,
          filters: 'area[contains]中部',
          orders: 'name,-publishedAt',
        },
      });
      all.push(...data.contents);
      if (data.contents.length < limit) break;
    } catch {
      break;
    }
  }
  return all
    .filter(
      (s) =>
        typeof s.latitude === 'number' &&
        typeof s.longitude === 'number' &&
        !Number.isNaN(s.latitude) &&
        !Number.isNaN(s.longitude)
    )
    .map((s) => ({
      slug: s.slug,
      name: s.name,
      prefecture: s.prefecture ?? null,
      voltage_primary_kv:
        typeof s.voltage_primary_kv === 'number' ? s.voltage_primary_kv : null,
      voltage_secondary_kv:
        typeof s.voltage_secondary_kv === 'number'
          ? s.voltage_secondary_kv
          : null,
      cap_avail_mw:
        typeof s.cap_avail_mw === 'number' ? s.cap_avail_mw : null,
      // N1b（2026-10-03）: 中部マップは二値（可／不可）のまま。中部は未算定・公表なしが 0 件（src/data/n1-status.json）で、
      // runtime の地図にまで一覧を引き込む必要がないため。中部に未算定が出たら n1StatusOf を通す（#121）。
      n1_eligible: s.n1_eligible === true,
      oc_possibility:
        s.oc_possibility && s.oc_possibility.length > 0
          ? s.oc_possibility[0]
          : null,
      latitude: s.latitude as number,
      longitude: s.longitude as number,
    }));
};

/* =================================================================
   v24: 変電所名フリーテキスト検索（部分一致 / 名称順序）
   - microCMS の filters[name][contains] を使い 8,200 件超から検索
   - 表示は最大 100 件（UI 性能保護）、空容量大きい順
   ================================================================= */

export type SubstationSearchResult = {
  slug: string;
  name: string;
  operator: string;
  area: string;
  /** Gr10(2026-08-11): 都道府県。確定できない場合は null（推測で埋めない） */
  prefecture: string | null;
  /** Gr10: 原値が都道府県でなかった場合の設備区分（「関西ローカル系」「沖縄本島66kV系・配変」等） */
  facility_class?: string | null;
  voltage_primary_kv: number | null;
  cap_avail_mw: number | null;
  n1_capacity_mw?: number | null; // v25: N-1電制可 のときの容量表示用
  n1_eligible?: boolean;
};

/* =================================================================
   v25: 多角的検索フィルタ
   ================================================================= */
export type SubstationSearchFilters = {
  q?: string;            // 変電所名 部分一致
  area?: string;         // エリア（北海道/東北/...九州/沖縄）
  voltage_min?: string;  // 一次電圧 >= (kV)
  cap_avail_min?: string;// 空容量 >= (MW)
  cap_avail_max?: string;// 空容量 <= (MW)（Gr7 2026-08-09: 自由入力の上限側）
  n1_eligible?: string;  // 'true' のみ受付
  operator?: string;     // 送配電事業者 部分一致
};

const SUBSTATION_SEARCH_FIELDS =
  'slug,name,operator,area,prefecture,voltage_primary_kv,cap_avail_mw,external_id';

const SEARCH_DISPLAY_LIMIT = 100;

/**
 * 変電所名フリーテキスト検索（部分一致）
 * - 落とし穴 #48: MICROCMS_MAX_OFFSET / MICROCMS_PAGE_LIMIT を参照
 */
export const searchSubstationsByName = async (
  query: string
): Promise<SubstationSearchResult[]> => {
  const q = (query || '').trim();
  if (!q) return [];

  const all: SubstationSearchResult[] = [];
  const limit = MICROCMS_PAGE_LIMIT;
  for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
    try {
      const data = await client.getList<Substation>({
        endpoint: 'substations',
        queries: {
          limit,
          offset,
          filters: `name[contains]${q}`,
          fields: SUBSTATION_SEARCH_FIELDS,
          orders: '-cap_avail_mw,-publishedAt',
        },
      });
      for (const c of data.contents) {
        all.push({
          slug: c.slug,
          name: c.name,
          operator: Array.isArray(c.operator) ? c.operator[0] ?? '' : c.operator ?? '',
          area: Array.isArray(c.area) ? c.area[0] ?? '' : c.area ?? '',
          ...(() => {
            const place = normalizeSubstationPlace(
              c.prefecture,
              Array.isArray(c.area) ? c.area[0] : c.area,
              c.external_id
            );
            return { prefecture: place.prefecture, facility_class: place.facilityClass };
          })(),
          voltage_primary_kv:
            typeof c.voltage_primary_kv === 'number' ? c.voltage_primary_kv : null,
          cap_avail_mw:
            typeof c.cap_avail_mw === 'number' ? c.cap_avail_mw : null,
        });
        if (all.length >= SEARCH_DISPLAY_LIMIT) break;
      }
      if (all.length >= SEARCH_DISPLAY_LIMIT) break;
      if (data.contents.length < limit) break;
    } catch {
      break;
    }
  }
  return all;
};

// getRelatedNewsForSubstation（変電所ページの関連ニュース）は related-news-substation.ts にある（追修便④ ■1 で related-cards.ts へ・2026-11-04 に今の場所へ）

/* =================================================================
   v25: 多角的検索（searchSubstationsByFilters）
   - q + area + voltage_min + cap_avail_min + n1_eligible + operator を [and] 結合
   - 表示上限 200 件
   ================================================================= */
const SEARCH_FILTER_FIELDS =
  'slug,name,operator,area,prefecture,voltage_primary_kv,cap_avail_mw,n1_capacity_mw,n1_eligible,external_id';
const SEARCH_FILTER_LIMIT = 200;

/** Gr7(2026-08-09): 件数表示のため totalCount も返す（表示は上限200件のまま） */
export type SubstationSearchResponse = {
  items: SubstationSearchResult[];
  totalCount: number;
  truncated: boolean;
  /**
   * 取得中にエラー（429・一時障害等）が起きたか。
   * ★これを持たずに 0件 を返すと「該当なし」と区別がつかず、
   *   一時的な失敗を「条件に一致するものはありません」と誤って伝えてしまう（2026-08-09 実際に遭遇）。
   */
  failed: boolean;
};

export const searchSubstationsByFilters = async (
  filters: SubstationSearchFilters
): Promise<SubstationSearchResponse> => {
  const conditions: string[] = [];
  const q = (filters.q || '').trim();
  const area = (filters.area || '').trim();
  const voltageMin = (filters.voltage_min || '').trim();
  const capMin = (filters.cap_avail_min || '').trim();
  const capMax = (filters.cap_avail_max || '').trim();
  const n1 = (filters.n1_eligible || '').trim();
  const operator = (filters.operator || '').trim();

  const wantN1 = n1 === 'true';

  if (q) conditions.push(`name[contains]${q}`);
  if (area) conditions.push(`area[contains]${area}`);
  if (voltageMin) {
    const v = Number(voltageMin);
    if (!Number.isNaN(v))
      conditions.push(`voltage_primary_kv[greater_than]${v - 0.001}`);
  }
  // 落とし穴 #61 (v25): n1=true 状況の容量フィールド差異
  // - 通常の変電所:    cap_avail_mw (空容量・当該設備)
  // - N-1電制可 変電所: n1_capacity_mw (N-1電制適用可能量)
  // microCMS のデータ仕様で n1=true 全 535件の cap_avail_mw は NULL のため、
  // 単純に cap_avail_mw[gt]X [and] n1=true は常に 0件 となる（API バグではなくデータ仕様）。
  // → n1=true のときは「空容量」フィルタを n1_capacity_mw にマップ
  if (capMin) {
    const v = Number(capMin);
    if (!Number.isNaN(v)) {
      if (wantN1) {
        conditions.push(`n1_capacity_mw[greater_than]${v - 0.001}`);
      } else {
        conditions.push(`cap_avail_mw[greater_than]${v - 0.001}`);
      }
    }
  }
  // Gr7: 空容量の上限側（自由入力）。min と同じく n1=true のときは n1_capacity_mw に写す
  if (capMax) {
    const v = Number(capMax);
    if (!Number.isNaN(v)) {
      conditions.push(
        wantN1
          ? `n1_capacity_mw[less_than]${v + 0.001}`
          : `cap_avail_mw[less_than]${v + 0.001}`
      );
    }
  }
  if (wantN1) conditions.push(`n1_eligible[equals]true`);
  if (operator) conditions.push(`operator[contains]${operator}`);

  if (conditions.length === 0) return { items: [], totalCount: 0, truncated: false, failed: false };

  const filterStr = conditions.join('[and]');
  const all: SubstationSearchResult[] = [];
  const limit = MICROCMS_PAGE_LIMIT;
  // n1=true のときは n1_capacity_mw 降順、それ以外は cap_avail_mw 降順
  const orderBy = wantN1 ? '-n1_capacity_mw,-publishedAt' : '-cap_avail_mw,-publishedAt';
  let totalCount = 0;
  let failed = false;

  for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
    try {
      const data = await client.getList<Substation>({
        endpoint: 'substations',
        queries: {
          limit,
          offset,
          filters: filterStr,
          fields: SEARCH_FILTER_FIELDS,
          orders: orderBy,
        },
      });
      totalCount = data.totalCount ?? totalCount;
      for (const c of data.contents) {
        all.push({
          slug: c.slug,
          name: c.name,
          operator: Array.isArray(c.operator) ? c.operator[0] ?? '' : c.operator ?? '',
          area: Array.isArray(c.area) ? c.area[0] ?? '' : c.area ?? '',
          ...(() => {
            const place = normalizeSubstationPlace(
              c.prefecture,
              Array.isArray(c.area) ? c.area[0] : c.area,
              c.external_id
            );
            return { prefecture: place.prefecture, facility_class: place.facilityClass };
          })(),
          voltage_primary_kv:
            typeof c.voltage_primary_kv === 'number' ? c.voltage_primary_kv : null,
          cap_avail_mw:
            typeof c.cap_avail_mw === 'number' ? c.cap_avail_mw : null,
          n1_capacity_mw:
            typeof c.n1_capacity_mw === 'number' ? c.n1_capacity_mw : null,
          n1_eligible: c.n1_eligible === true,
        });
        if (all.length >= SEARCH_FILTER_LIMIT) break;
      }
      if (all.length >= SEARCH_FILTER_LIMIT) break;
      if (data.contents.length < limit) break;
    } catch {
      failed = true;
      break;
    }
  }
  return { items: all, totalCount, truncated: totalCount > all.length, failed };
};

/* =================================================================
   v25: 都道府県ディレクトリ用ヘルパー
   - 単一の inventory 取得で prefecture リスト + 件数集計を導出（API 節約）
   ================================================================= */
type SubstationInventoryRow = {
  slug: string;
  name?: string;
  operator?: string[];
  area?: string[];
  prefecture?: string;
  voltage_primary_kv?: number;
  cap_avail_mw?: number;
  n1_eligible?: boolean;
  external_id?: string;
};

// external_id: 関西の府県の導出に使う（関西の府県の割り当て便・2026-11-07）
const INVENTORY_FIELDS =
  'slug,name,operator,area,prefecture,voltage_primary_kv,cap_avail_mw,n1_eligible,external_id';

let _inventoryCache: SubstationInventoryRow[] | null = null;

const fetchSubstationInventory = async (): Promise<SubstationInventoryRow[]> => {
  if (_inventoryCache) return _inventoryCache;
  const all: SubstationInventoryRow[] = [];
  const limit = MICROCMS_PAGE_LIMIT;
  for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
    try {
      const data = await client.getList<SubstationInventoryRow>({
        endpoint: 'substations',
        queries: { limit, offset, fields: INVENTORY_FIELDS, orders: '-publishedAt' },
      });
      all.push(...data.contents);
      if (data.contents.length < limit) break;
    } catch {
      break;
    }
  }
  _inventoryCache = all;
  return all;
};

/** distinct な都道府県名を 50音順で返す */
export const getAvailablePrefectures = async (): Promise<string[]> => {
  const inv = await fetchSubstationInventory();
  const set = new Set<string>();
  for (const r of inv) {
    // Gr10: 設備区分（関西ローカル系・沖縄本島66kV系 等）は都道府県として扱わない
    const place = normalizeSubstationPlace(
      r.prefecture,
      Array.isArray((r as { area?: string[] | string }).area)
        ? ((r as { area?: string[] }).area as string[])[0]
        : ((r as { area?: string }).area as string | undefined),
      r.external_id
    );
    if (place.prefecture) set.add(place.prefecture);
  }
  return Array.from(set).sort();
};

/** 都道府県 → 件数 マップ */
export const getPrefectureCountMap = async (): Promise<Record<string, number>> => {
  const inv = await fetchSubstationInventory();
  const result: Record<string, number> = {};
  for (const r of inv) {
    const place = normalizeSubstationPlace(
      r.prefecture,
      Array.isArray((r as { area?: string[] | string }).area)
        ? ((r as { area?: string[] }).area as string[])[0]
        : ((r as { area?: string }).area as string | undefined),
      r.external_id
    );
    if (!place.prefecture) continue;
    result[place.prefecture] = (result[place.prefecture] || 0) + 1;
  }
  return result;
};

/** エリア (slug) → 件数 マップ */
export const getAreaCountMap = async (): Promise<Record<string, number>> => {
  const inv = await fetchSubstationInventory();
  const AREA_JP_TO_SLUG: Record<string, string> = {
    北海道: 'hokkaido',
    東北: 'tohoku',
    中部: 'chubu',
    北陸: 'hokuriku',
    関西: 'kansai',
    中国: 'chugoku',
    四国: 'shikoku',
    九州: 'kyushu',
    沖縄: 'okinawa',
  };
  const result: Record<string, number> = {};
  for (const r of inv) {
    const ja = Array.isArray(r.area) ? r.area[0] : r.area;
    if (!ja) continue;
    const slug = AREA_JP_TO_SLUG[ja];
    if (!slug) continue;
    result[slug] = (result[slug] || 0) + 1;
  }
  return result;
};

/* =================================================================
   依頼W Phase 1: 自動リンク用ターゲット集約
   - operators (name) + projects (name) + glossary (term) を一括取得
   - モジュールスコープでキャッシュ（同一プロセス内でのみ再利用）
   - operators 481, projects 269, glossary 1,516 想定（合計 ~2,266 entries）
   ================================================================= */
export type LinkifyTarget = {
  text: string;
  url: string;
  type: 'operator' | 'project' | 'glossary';
  /**
   * 主名フラグ（依頼Z）。operator の正式 name はこれが true。
   * suffix-strip / parenAlias / aliases[] の派生候補は false（または未設定）。
   */
  isPrimary?: boolean;
  /**
   * aliases[] 由来フラグ（依頼Z）。明示登録された略称を示す。
   * 同 type の他候補と衝突したとき suffix-strip 由来の派生より優先される。
   */
  isAlias?: boolean;
};

let _linkableCache: LinkifyTarget[] | null = null;

/** 自動リンク化対象を全件取得（page 1 回／プロセス内 1 回キャッシュ）
 *  依頼W.5: 同 name の重複（projects 269件中 57+ 重複, glossary 同義 slug 等）を console.warn で報告
 */
export const getLinkableTargets = async (): Promise<LinkifyTarget[]> => {
  if (_linkableCache) return _linkableCache;
  const out: LinkifyTarget[] = [];

  // 重複検知用 (text -> [url, ...])
  const operatorByName = new Map<string, string[]>();
  const projectByName = new Map<string, string[]>();
  const glossaryByName = new Map<string, string[]>();

  // operators (slug, name, aliases) — 依頼Z で aliases を取得
  // 重複 alias 検知用 (alias text -> [slug, ...])
  const aliasByText = new Map<string, string[]>();
  try {
    const limit = MICROCMS_PAGE_LIMIT;
    for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
      const data = await client.getList<Operator>({
        endpoint: 'operators',
        queries: { limit, offset, fields: 'slug,name,aliases', orders: '-publishedAt' },
      });
      for (const o of data.contents) {
        const name = (o.name || '').trim();
        if (!o.slug || !name || name.length < 3) continue;
        // Ck-1a ■1-3: 非表示の企業（詳細 404）へ本文から自動リンクしない
        // 2026-12-03（_QUEUE.md 158 行）: 301 元（OPERATORS_301）にも自動リンク・関連事業者のバッジを向けない（EXCLUDED_OPERATOR_SLUGS＝301 元＋非表示）。
        //   orix-eco の統合で、正の renewable-energy-management と同じ社名になり、案件のページに同じ名前のバッジが 2 つ並んで片方が 301 元に向いていた。
        //   8/23 の e-flow-unyo・noval-holdings へのリンク（4 ページ・1 ページ）も同じ穴だった（operators-excluded.ts の「突合でも除外」と同じ考え）。
        if (EXCLUDED_OPERATOR_SLUGS.has(o.slug)) continue;
        const url = `/operators/${o.slug}`;

        // (a) 主名 — isPrimary: true
        out.push({ text: name, url, type: 'operator', isPrimary: true });
        const arr = operatorByName.get(name) ?? [];
        arr.push(url);
        operatorByName.set(name, arr);

        // (b) 依頼W.6: コード側で完結する軽量派生 alias（isAlias: false）
        //   1) 「（TMEIC）」のような英字略称
        const parenAlias = name.match(/[（(]([A-Za-z][A-Za-z0-9.&-]{1,15})[）)]/);
        if (parenAlias) {
          out.push({ text: parenAlias[1], url, type: 'operator' });
        }
        //   2) 法人形態接尾を除去 → 「JFEエンジニアリング株式会社」→「JFEエンジニアリング」
        const stripped = name
          .replace(
            /(株式会社|合同会社|有限会社|一般社団法人|公益社団法人|一般財団法人|公益財団法人|（株）|\(株\))/g,
            ''
          )
          .replace(/^\s+|\s+$/g, '');
        if (stripped && stripped !== name && stripped.length >= 4) {
          out.push({ text: stripped, url, type: 'operator' });
        }

        // (c) 依頼Z: microCMS で明示登録された aliases — isAlias: true
        // schema は「テキストエリア（複数行）」方式。改行（\n / \r\n）で split し、
        // 各行を trim → 空・1字・主名一致・重複を除外。
        // 同 alias を複数 operator が持つと曖昧マッチ復活の元になるため、
        // 重複検知して console.warn する（落とし穴 #77）。
        const aliasArray = (o.aliases ?? '')
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter((s) => s.length >= 2);
        const seenAliases = new Set<string>();
        for (const alias of aliasArray) {
          if (alias === name) continue;
          if (seenAliases.has(alias)) continue;
          seenAliases.add(alias);
          out.push({
            text: alias,
            url,
            type: 'operator',
            isAlias: true,
          });
          const aArr = aliasByText.get(alias) ?? [];
          aArr.push(o.slug);
          aliasByText.set(alias, aArr);
        }
      }
      if (data.contents.length < limit) break;
    }
  } catch {
    /* fall through */
  }
  // alias 重複の警告（依頼Z 落とし穴 #77）
  for (const [alias, slugs] of aliasByText) {
    if (slugs.length > 1) {
      // eslint-disable-next-line no-console
      console.warn(
        `[getLinkableTargets] alias "${alias}" registered to multiple operators: ${slugs.join(', ')}`
      );
    }
  }

  // projects (slug, name)
  try {
    const limit = MICROCMS_PAGE_LIMIT;
    for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
      const data = await client.getList<Project>({
        endpoint: 'projects',
        queries: { limit, offset, fields: 'slug,name', orders: '-publishedAt' },
      });
      for (const p of data.contents) {
        const name = (p.name || '').trim();
        if (!p.slug || !name || name.length < 4) continue;
        // 2026-11-21 projects の合計を正す便: 一覧から外したもの（EXCLUDED＝検索エンジン非掲載・301 元＝統合先へ転送）は
        // 自動リンク・関連カードの宛先にしない（一覧・sitemap・近隣カードと同じ判定 isListExcludedProject）。
        // 301 元の名前を統合先へ張り替えないのは、関連カードが同じ slug の最長の名前を出すため（PR 題名の名前が出てしまう）。
        if (isListExcludedProject(p.slug)) continue;
        const url = `/projects/${p.slug}`;
        out.push({ text: name, url, type: 'project' });
        const arr = projectByName.get(name) ?? [];
        arr.push(url);
        projectByName.set(name, arr);
      }
      if (data.contents.length < limit) break;
    }
  } catch {
    /* fall through */
  }

  // glossary (slug, term, english)
  try {
    const lite = await getGlossaryLiteList();
    for (const g of lite) {
      const term = (g.term || '').trim();
      if (!g.slug || !term || term.length < 3) continue;
      // stage-2A: 301元slug（重複/旧entry）は本文オートリンクのターゲットにしない
      // → 同名は canonical のみ残り、autolink/relatedTerms の 301-hop を撲滅（落とし穴#102）。
      if (GLOSSARY_301_SOURCE_SLUGS.has(g.slug)) continue;
      const url = `/glossary/${g.slug}`;
      out.push({ text: term, url, type: 'glossary' });
      const arr = glossaryByName.get(term) ?? [];
      arr.push(url);
      glossaryByName.set(term, arr);
      const eng = (g.english || '').trim();
      if (eng && eng.length >= 3) {
        out.push({ text: eng, url, type: 'glossary' });
        const earr = glossaryByName.get(eng) ?? [];
        earr.push(url);
        glossaryByName.set(eng, earr);
      }
    }
  } catch {
    /* fall through */
  }

  // 依頼W.5: 重複 name 警告ログ
  let dupOp = 0,
    dupPj = 0,
    dupGl = 0;
  for (const [name, urls] of operatorByName) {
    if (urls.length >= 2) {
      dupOp++;
      console.warn(`[linkify] operators 重複 name: "${name}" -> ${urls.slice(0, 5).join(', ')}${urls.length > 5 ? ` ...+${urls.length - 5}` : ''}`);
    }
  }
  for (const [name, urls] of projectByName) {
    if (urls.length >= 2) {
      dupPj++;
      console.warn(`[linkify] projects 重複 name: "${name}" (${urls.length}件) -> ${urls.slice(0, 3).join(', ')}${urls.length > 3 ? ` ...+${urls.length - 3}` : ''}`);
    }
  }
  for (const [name, urls] of glossaryByName) {
    if (urls.length >= 2) {
      dupGl++;
      console.warn(`[linkify] glossary 重複 name: "${name}" -> ${urls.slice(0, 5).join(', ')}${urls.length > 5 ? ` ...+${urls.length - 5}` : ''}`);
    }
  }
  if (dupOp + dupPj + dupGl > 0) {
    console.warn(
      `[linkify] 重複 name 集計: operators=${dupOp}, projects=${dupPj}, glossary=${dupGl} (依頼W.5 §4-3)`
    );
  }

  _linkableCache = out;
  return out;
};

/** 指定都道府県の変電所一覧（空容量大きい順） */
export const getSubstationsByPrefecture = async (
  prefecture: string
): Promise<SubstationSearchResult[]> => {
  if (!prefecture) return [];
  // Gr10: microCMS 側に「沖縄県」という値は存在せず、6つの設備区分に分かれている。
  // 供給区域が沖縄県のみである定義に基づき、エリアで引き当てる（microCMS は書き換えない）。
  const filterExpr =
    prefecture === '沖縄県'
      ? `area[contains]沖縄`
      : `prefecture[equals]${prefecture}`;
  const all: SubstationSearchResult[] = [];
  const limit = MICROCMS_PAGE_LIMIT;
  for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
    try {
      const data = await client.getList<Substation>({
        endpoint: 'substations',
        queries: {
          limit,
          offset,
          filters: filterExpr,
          fields: SEARCH_FILTER_FIELDS,
          orders: '-cap_avail_mw,-publishedAt',
        },
      });
      for (const c of data.contents) {
        all.push({
          slug: c.slug,
          name: c.name,
          operator: Array.isArray(c.operator) ? c.operator[0] ?? '' : c.operator ?? '',
          area: Array.isArray(c.area) ? c.area[0] ?? '' : c.area ?? '',
          ...(() => {
            const place = normalizeSubstationPlace(
              c.prefecture,
              Array.isArray(c.area) ? c.area[0] : c.area,
              c.external_id
            );
            return { prefecture: place.prefecture, facility_class: place.facilityClass };
          })(),
          voltage_primary_kv:
            typeof c.voltage_primary_kv === 'number' ? c.voltage_primary_kv : null,
          cap_avail_mw:
            typeof c.cap_avail_mw === 'number' ? c.cap_avail_mw : null,
          n1_eligible: c.n1_eligible === true,
        });
      }
      if (data.contents.length < limit) break;
    } catch {
      break;
    }
  }
  // 凍結変電所は県ページの一覧・件数からも除外（BM積み残しの是正・2026-08-16）
  return all.filter((s) => !FROZEN_SUBSTATION_SLUGS.has(s.slug));
};

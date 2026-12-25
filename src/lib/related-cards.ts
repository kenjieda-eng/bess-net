/**
 * related-cards.ts (依頼Y Phase 3)
 *
 * 各エンティティページの本文下に表示する「関連エンティティ」を抽出するヘルパー。
 *
 * - 既存 getLinkableTargets() の operators/projects target を流用してマッチング
 *   （NG_TERMS / 最小文字数 / 株式会社 等の suffix-strip alias がそのまま効く）
 * - 関連 explainer は別途キャッシュ
 * - 関連 news は build 時事前計算マップ（generated/related-news-map.json）から読込
 *   （2026-06-30・鉄則#98：旧 searchRelatedNews の microCMS `q` 全文検索を撤去）
 *
 * 戻り値はカード表示用に最小限のフィールドのみ。
 */

import {
  client,
  getLinkableTargets,
  getAllProjectsWithCoords,
  getAllSubstationsWithCoords,
  type LinkifyTarget,
  type Explainer,
  type SubstationGeoPoint,
} from './microcms';
import { findWithinRadius } from './geo-distance';
import { nearbyProjectsFrom, type NearbyProject } from './nearby-projects';
import { isExcludedExplainer } from './explainer-excluded';
import relatedNewsMap from './generated/related-news-map.json';
import { indexOfBounded } from './match-boundary';
import { buildRelatedIndex, pickNewsRelatedExplainers, type RelatedIndex } from './news-related-explainers';

/* ----------------------------- フィルタ条件 ----------------------------- */
// 依頼W.5/W.6 の linkify と同じ NG_TERMS / 最小文字数を使う（同期維持）
const NG_TERMS = new Set<string>([
  '蓄電所',
  '蓄電池',
  '系統用蓄電池',
  '系統用蓄電所',
  '系統蓄電所',
  '次世代蓄電池',
  '日本蓄電池',
  'BESS',
  'PCS',
  'MW',
  'MWh',
  'kW',
  'kWh',
  'リース',
  'リユース',
  '需給調整市場',
  '容量市場',
  '低圧系統用蓄電池',
  '系統用蓄電',
  'プロジェクト',
  '系統用',
  '低圧',
  '太陽光',
  '再エネ',
  '電力',
  '受電',
  '発電',
]);
const MIN_LEN = { operator: 4, project: 5, glossary: 5 } as const;

/**
 * Step 3 のキーワード抽出から除外する汎用語・サイト共通語（依頼Y.7）
 *
 * 理由：これらは大半の explainer / project / news に頻出するため、
 * 単一ヒットでマッチさせると関連性のない結果を量産する。
 * NG_TERMS（linkify 用）と重複する語もあるが、Step 3 の意味文脈に特化した
 * 別セットとして維持する（依頼Y.7 §4-5「linkify NG_TERMS との共通化はやらない」）。
 */
const NG_KEYWORDS_FOR_STEP3 = new Set<string>([
  // 業界汎用語
  '蓄電所',
  '蓄電池',
  '系統用蓄電池',
  '系統用蓄電所',
  '系統蓄電池',
  '系統蓄電所',
  '大規模系統用蓄電池',
  'BESS',
  'PCS',
  'MWh',
  'MW',
  'kW',
  'kWh',
  'リース',
  'リユース',
  '需給調整',
  '需給調整市場',
  '容量市場',

  // サイト共通語（蓄電所ネットのほぼ全ページに出現）
  '蓄電所ネット',
  '事業者ナビ',
  '用語集',
  'お知らせ',

  // 汎用ビジネス語（多くの explainer タイトルに頻出する曖昧語）
  'メーカー',
  'サービス',
  'システム',
  'グループ',
  'エネルギー',
  'プロジェクト',
  '蓄電池メーカー',
  '製品メーカー',
  '総合電機メーカー',
  '都市ガス事業者',
  '世界最大',
  '西日本最大',

  // operator profile テンプレート語（依頼Y.7 後の検証で発見、subsidies-guide 等の
  // 汎用 explainer のリード末尾「公式サイトでご確認ください」等とブリッジになる）
  '公式サイト',
  '企業公式サイト',
  '会社概要',
  '本社所在地',
  '法人形態',
  '取扱製品',
  '上場市場',
  '株式会社',
  '英文社名',
  '蓄電所事業',
  'プロジェクト概要',
  '企業元リリース',
]);

/* ----------------------------- 出力型 ----------------------------- */

export type RelatedOperator = {
  slug: string;
  name: string;
  description?: string;
};

export type RelatedProject = {
  slug: string;
  name: string;
  prefecture?: string;
  status?: string;
  outputMw?: number | null;
  capacityMwh?: number | null;
};

// 関連 news の 1 件の形は related-news-substation.ts の 1 か所で定義する
import type { RelatedNewsItem } from './related-news-substation';
export type { RelatedNewsItem };

/** build 時事前計算した関連newsマップ（"project:<slug>" / "pref:<base>" → NewsRef[]）。runtime q を排除（鉄則#98） */
const RELATED_NEWS_MAP = relatedNewsMap as Record<string, RelatedNewsItem[]>;

// 関連ニュース（変電所ページ用）は related-news-substation.ts へ移した（変電所の詳細をビルド時の JSON から読む便・2026-11-04）。
// /grid/[slug] が microCMS のクライアントを読み込まないようにするため（このファイルは microcms.ts を import している）。

export type RelatedExplainerItem = {
  id: string;
  slug: string;
  title: string;
  lead?: string;
  category?: string[];
};

/* ----------------------------- explainer キャッシュ ----------------------------- */
type LiteExplainer = {
  id: string;
  slug: string;
  title: string;
  lead?: string;
  category?: string[];
  publishedAt?: string;
};
let _explainerCache: LiteExplainer[] | null = null;
/** 解説の軽い一覧（非表示を除く）。/faq の関連解説の名前にも使う（2026-12-24） */
export async function getAllExplainerLite(): Promise<LiteExplainer[]> {
  if (_explainerCache) return _explainerCache;
  // microCMS API は 1リクエストあたり最大 100 件のため、
  // 100 件超のときはオフセットでページング取得する。
  const out: LiteExplainer[] = [];
  try {
    for (let offset = 0; offset < 500; offset += 100) {
      const data = await client.getList<Explainer>({
        endpoint: 'explainer',
        queries: {
          limit: 100,
          offset,
          orders: '-publishedAt',
          fields: 'id,slug,title,lead,category,publishedAt',
        },
      });
      for (const e of data.contents) {
        // 是正便 10-13: 非表示の解説（src/lib/explainer-excluded.ts）は関連カード・JSON-LD の mentions にも出さない
        //（この取得は getAllExplainer を通らない独自の取得で、除外が抜けていた。2026-10-14 のビルドで integrated-market-2026 が
        //  news・政策・案件の詳細 4 ページ（html・rsc の 8 ファイル）の関連解説と JSON-LD の mentions に出ていた。
        //  Ck-2 R16 の 2 件はキーワードが当たらず 0 件だったが、同じ経路で出うる）
        if (isExcludedExplainer(e.slug)) continue;
        out.push({
          id: e.id,
          slug: e.slug,
          title: e.title,
          lead: (e as Explainer).lead,
          category: e.category,
          publishedAt: e.publishedAt,
        });
      }
      if (data.contents.length < 100) break;
    }
    _explainerCache = out;
  } catch {
    _explainerCache = out.length > 0 ? out : [];
  }
  return _explainerCache;
}

/* ----------------------------- project キャッシュ ----------------------------- */
type LiteProject = {
  id: string;
  slug: string;
  name: string;
  publishedAt?: string;
};
let _projectCache: LiteProject[] | null = null;
async function getAllProjectsLite(): Promise<LiteProject[]> {
  if (_projectCache) return _projectCache;
  try {
    const data = await client.getList<{
      id: string;
      slug: string;
      name: string;
      publishedAt: string;
    }>({
      endpoint: 'projects',
      queries: {
        limit: 50,
        orders: '-publishedAt',
        fields: 'id,slug,name,publishedAt',
      },
    });
    _projectCache = data.contents.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      publishedAt: p.publishedAt,
    }));
  } catch {
    _projectCache = [];
  }
  return _projectCache;
}

/* ----------------------------- 抽出ロジック ----------------------------- */

/** body HTML を plaintext 化（タグ除去 + 連続空白を1つに） */
export function htmlToPlain(html: string): string {
  if (!html) return '';
  const noScript = html
    .replace(/<script[^>]*>.*?<\/script>/gis, '')
    .replace(/<style[^>]*>.*?<\/style>/gis, '');
  const noTag = noScript.replace(/<[^>]+>/g, ' ');
  return noTag.replace(/\s+/g, ' ').trim();
}

/**
 * baseText (= title + body plaintext) 中で言及される operators を抽出。
 * - 自身 slug は除外
 * - 同 slug は1件のみ（最も長い text alias で表示）
 * - NG_TERMS / 最小文字数フィルタ
 * - 長い text 優先で limit 件まで採用
 */
async function findRelatedByLinkable(
  baseText: string,
  type: 'operator' | 'project',
  excludeSlug: string,
  limit: number
): Promise<Array<{ slug: string; name: string }>> {
  if (!baseText || limit <= 0) return [];
  const allTargets = (await getLinkableTargets()).filter(
    (t) => t.type === type
  );

  // slug → 表示用 name (最長のもの = 正式名)
  const slugToBestName = new Map<string, string>();
  for (const t of allTargets) {
    const slug = t.url.split('/').pop() || '';
    if (!slug) continue;
    const cur = slugToBestName.get(slug);
    if (!cur || t.text.length > cur.length) {
      slugToBestName.set(slug, t.text);
    }
  }

  // 長い text 優先（部分マッチ防止）
  const sorted = [...allTargets].sort((a, b) => b.text.length - a.text.length);

  const seen = new Set<string>();
  const matches: Array<{ slug: string; name: string }> = [];
  const minLen = MIN_LEN[type];

  for (const t of sorted) {
    if (matches.length >= limit) break;
    if (NG_TERMS.has(t.text)) continue;
    if (t.text.length < minLen) continue;
    const slug = t.url.split('/').pop() || '';
    if (!slug || slug === excludeSlug || seen.has(slug)) continue;
    // ニュースのページの直し便（2026-12-25）: 数字で終わる（始まる）名前は、すぐ後ろ（前）が数字なら当てない
    //（本文の「ハニカム11合同会社」から、別の会社「ハニカム1合同会社」が「本文で言及された事業者」と JSON-LD の mentions に出ていた）
    if (indexOfBounded(baseText, t.text, 0, 'digit') < 0) continue;
    matches.push({
      slug,
      name: slugToBestName.get(slug) || t.text,
    });
    seen.add(slug);
  }
  return matches;
}

/**
 * explainer タイトルから「コア概念キーワード」を抽出（依頼Y.5）
 * 例: 「系統用蓄電池とは」→「系統用蓄電池」
 *     「リチウムイオン電池の仕組み」→「リチウムイオン電池」
 * 末尾の説明的接尾語と、bess-net 内で多用される「── サブタイトル」も除去。
 */
function extractCoreKeyword(title: string): string {
  // 「Topic ── サブ説明」パターンの prefix のみ残す
  const beforeSep = title.split(/[─━—]{2,}|[─━—]\s|\s[─━—]/u)[0].trim();
  const stripped = beforeSep
    .replace(
      /(とは何か|とは何|とは|の概要|の解説|の仕組み|の基礎|入門|まとめ|の比較|の選び方|について|ガイド|入門編)$/u,
      ''
    )
    .replace(/[\s　]+/g, '')
    .trim();
  return stripped;
}

/**
 * baseText を助詞・記号で予分割する（依頼Y.8）
 *
 * 落とし穴 #76: greedy regex で「経済産業省の補助金」が一語抽出されると、
 * explainer 側の「経産省・補助金」表記と substring 一致しない。
 * 助詞・句読点・括弧で予分割することで個別キーワードに分解する。
 *
 * 分割対象（保守的に選定、落とし穴 #79）:
 *  - 句読点・括弧: 、。・，．「」『』（）()[]｜|/
 *  - 助詞: の/を/に/と/より/まで/から/および
 *
 * 分割しない:
 *  - 地名後置語 (都/区/市/町/村): 地名複合語を保つ
 *  - ハイフン (-): 社名 (e.g. JFE-E) で使われる
 *  - カタカナ長音 (ー): 「メガパック」等の中に出現
 */
function splitForKeywordExtraction(text: string): string[] {
  if (!text) return [];
  const normalized = text
    .replace(/[、。・，．「」『』（）()\[\]｜|/]/g, ' ')
    .replace(/(の|を|に|と|より|まで|から|および)/g, ' ');
  return normalized.split(/\s+/).filter((s) => s.length > 0);
}

/**
 * baseText から検索用キーワード候補を抽出（依頼Y.5 / Y.7 / Y.8）
 * - 助詞・記号で予分割（依頼Y.8、落とし穴 #76 解決）
 * - 各セグメント内で 漢字+カタカナ もしくは ASCII 連続を抽出
 *   （依頼Y.8 で最大長 18 → 12 字に短縮。助詞分割で十分な単語が取れるため）
 *   （ひらがなは regex から除外。分割後のセグメント内で hiragana 跨ぎを防ぐ）
 * - NG_TERMS / NG_KEYWORDS_FOR_STEP3 を除外
 * - 重複排除、長い順
 */
function extractKeywordsFromText(text: string, max = 30): string[] {
  if (!text) return [];
  const segments = splitForKeywordExtraction(text);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const seg of segments) {
    const tokens = seg.match(/[一-龥ァ-ヶー]{4,12}/gu) || [];
    const ascii = seg.match(/[A-Za-z][A-Za-z0-9.&-]{3,11}/g) || [];
    for (const t of [...tokens, ...ascii]) {
      if (NG_TERMS.has(t)) continue;
      if (NG_KEYWORDS_FOR_STEP3.has(t)) continue;
      if (seen.has(t)) continue;
      seen.add(t);
      out.push(t);
      if (out.length >= max) {
        return out.sort((a, b) => b.length - a.length);
      }
    }
  }
  return out.sort((a, b) => b.length - a.length);
}

/**
 * baseText 中で言及される explainer を抽出（依頼Y.5 改）
 * 1) 完全タイトル一致を優先
 * 2) コアキーワード（── 前 + 接尾語除去後）で再マッチ
 * 3) baseText からキーワード抽出 → 各 explainer の title+lead に逆方向で含むか
 *    （依頼Y.5 仕様：projects のキーワード（容量/事業形態/技術）から explainer 抽出）
 */
async function findRelatedExplainers(
  baseText: string,
  excludeSlug: string,
  limit: number
): Promise<RelatedExplainerItem[]> {
  if (!baseText || limit <= 0) return [];
  const all = await getAllExplainerLite();
  const matches: RelatedExplainerItem[] = [];
  const seen = new Set<string>();

  // Step 1: 完全タイトル一致
  const sortedByTitleLen = [...all].sort(
    (a, b) => b.title.length - a.title.length
  );
  for (const e of sortedByTitleLen) {
    if (matches.length >= limit) break;
    if (e.slug === excludeSlug || seen.has(e.slug)) continue;
    if (!e.title || e.title.length < 4) continue;
    if (baseText.indexOf(e.title) < 0) continue;
    matches.push(e);
    seen.add(e.slug);
  }

  // Step 2: コアキーワード一致
  if (matches.length < limit) {
    const candidates = all
      .map((e) => ({ e, core: extractCoreKeyword(e.title) }))
      .filter(
        ({ e, core }) =>
          core.length >= 4 && e.slug !== excludeSlug && !seen.has(e.slug)
      )
      .sort((a, b) => b.core.length - a.core.length);

    for (const { e, core } of candidates) {
      if (matches.length >= limit) break;
      if (baseText.indexOf(core) < 0) continue;
      matches.push(e);
      seen.add(e.slug);
    }
  }

  // Step 3: 逆方向マッチ — baseText の長尺キーワードを explainer の title+lead で検索
  if (matches.length < limit) {
    const keywords = extractKeywordsFromText(baseText, 30);
    if (keywords.length > 0) {
      for (const e of all) {
        if (matches.length >= limit) break;
        if (e.slug === excludeSlug || seen.has(e.slug)) continue;
        const haystack = `${e.title} ${e.lead || ''}`;
        // 長いキーワードから順に試す。1つでも haystack に含まれれば採用
        let hit = false;
        for (const kw of keywords) {
          if (haystack.indexOf(kw) >= 0) {
            hit = true;
            break;
          }
        }
        if (hit) {
          matches.push(e);
          seen.add(e.slug);
        }
      }
    }
  }

  // 依頼Y.6: deterministic fallback (Step 4) は削除。
  // 「最新 N件で機械的に埋める」と無関係コンテンツが UX ノイズになるため、
  // 真にマッチした explainer が 0 件のときは空配列を返し、JSX 側で h3 ごと非表示にする。

  return matches;
}

/* ----------------------------- ニュースの関連解説（2026-12-25） ----------------------------- */
let _newsRelatedIndex: RelatedIndex | null = null;
/** ニュースの関連解説の下ごしらえ（解説の一覧＋用語集の用語）。プロセスの中で 1 回作る。どちらかが空なら覚えない */
async function getNewsRelatedIndex(): Promise<RelatedIndex> {
  if (_newsRelatedIndex) return _newsRelatedIndex;
  const [all, targets] = await Promise.all([getAllExplainerLite(), getLinkableTargets()]);
  const terms = targets.filter((t) => t.type === 'glossary').map((t) => t.text);
  const index = buildRelatedIndex(all, terms);
  if (all.length > 0 && terms.length > 0) _newsRelatedIndex = index;
  return index;
}

/**
 * ニュースの「関連解説」（選び方は news-related-explainers.ts）。
 * 題名とタグの決まり → 用語での照合 → 都道府県 → category の既定、の順。用語集が取れなくても、決まり・都道府県・既定は効く。
 */
async function findNewsRelatedExplainers(
  ctx: { title: string; lead?: string; tags?: string; category?: string; bodyPlain: string },
  limit: number
): Promise<RelatedExplainerItem[]> {
  if (limit <= 0) return [];
  const index = await getNewsRelatedIndex();
  return pickNewsRelatedExplainers(index, {
    title: ctx.title,
    tags: ctx.tags,
    bodyPlain: `${ctx.lead || ''} ${ctx.bodyPlain}`,
    category: ctx.category,
    limit,
  }).map((p) => ({
    id: p.explainer.id,
    slug: p.explainer.slug,
    title: p.explainer.title,
    lead: p.explainer.lead,
    category: p.explainer.category,
  }));
}

/**
 * 関連 projects の q-search フォールバック（旧 searchRelatedProjects・依頼Y.5）は撤去（2026-06-30）。
 * 旧実装は news/explainer 詳細のレンダリング毎に、linkable 0 件時に projects へ
 * q 全文検索（?q=記事タイトル&limit=10&fields=id,slug,name）を発行していた。
 * microCMS から本番トラフィックの照会を受けたため、鉄則#98（重い検索を避けメモリ内照合に統一）に従い廃止。
 * 関連 projects は findRelatedByLinkable（本文中固有名のメモリ内照合）のみとし、0 件なら非表示にする
 * （低精度の q 全文検索結果を出さない＝関連カードの品質維持）。
 */

/**
 * 関連 news は build 時事前計算（generated/related-news-map.json）に統一（2026-06-30・鉄則#98）。
 * 旧 searchRelatedNews（news へ q 全文検索）は撤去。getRelatedEntities が RELATED_NEWS_MAP を参照する。
 */

/* ----------------------------- 公開 API ----------------------------- */

export type GetRelatedOptions = {
  baseSlug: string;
  baseType: 'operator' | 'project' | 'news' | 'explainer';
  /** body の HTML（タグ除去前） */
  baseBodyHtml?: string;
  /** title。これも検索対象に含める */
  baseTitle?: string;
  /** 自身の name（operator の場合の検索クエリに使う等） */
  baseName?: string;
  /**
   * ニュースの詳細ページだけが渡す（2026-12-25）。渡されたら、関連解説は news-related-explainers.ts の選び方で選ぶ
   *（題名とタグの決まり → 用語集の用語での照合 → 都道府県 → category の既定）。ほかのページの選び方は変えない。
   */
  newsContext?: { lead?: string; tags?: string; category?: string };
  wantTypes: Array<'operator' | 'project' | 'news' | 'explainer'>;
  limit?: {
    operator?: number;
    project?: number;
    news?: number;
    explainer?: number;
  };
};

export type RelatedEntities = {
  operators: Array<{ slug: string; name: string }>;
  projects: Array<{ slug: string; name: string }>;
  news: RelatedNewsItem[];
  explainers: RelatedExplainerItem[];
};

export async function getRelatedEntities(
  opts: GetRelatedOptions
): Promise<RelatedEntities> {
  const baseText =
    (opts.baseTitle || '') +
    ' ' +
    (opts.baseName || '') +
    ' ' +
    htmlToPlain(opts.baseBodyHtml || '');

  const want = new Set(opts.wantTypes);
  const lim = {
    operator: opts.limit?.operator ?? 5,
    project: opts.limit?.project ?? 5,
    news: opts.limit?.news ?? 5,
    explainer: opts.limit?.explainer ?? 3,
  };

  // 並列実行
  const opsP = want.has('operator')
    ? findRelatedByLinkable(
        baseText,
        'operator',
        opts.baseType === 'operator' ? opts.baseSlug : '',
        lim.operator
      )
    : Promise.resolve([] as Array<{ slug: string; name: string }>);

  // 関連 projects は linkable（本文中固有名のメモリ内照合）のみ。
  // 依頼Y.5 の q-search フォールバックは撤去（2026-06-30・鉄則#98）：
  // 0 件時に projects へ q 全文検索を発行していたのを廃止し、0 件なら非表示にする。
  const pjsP = want.has('project')
    ? findRelatedByLinkable(
        baseText,
        'project',
        opts.baseType === 'project' ? opts.baseSlug : '',
        lim.project
      )
    : Promise.resolve([] as Array<{ slug: string; name: string }>);

  // 関連 news は build 時事前計算マップから読込（鉄則#98・2026-06-30）。
  // 旧 searchRelatedNews（news への q 全文検索）は撤去。キーは "<baseType>:<baseSlug>"。
  // 現状 wantTypes に 'news' を持つのは projects/[slug] のみ（"project:<slug>" を参照）。
  const newsP: Promise<RelatedNewsItem[]> = Promise.resolve(
    want.has('news')
      ? (RELATED_NEWS_MAP[`${opts.baseType}:${opts.baseSlug}`] ?? []).slice(0, lim.news)
      : [],
  );

  const expP = !want.has('explainer')
    ? Promise.resolve([] as RelatedExplainerItem[])
    : opts.baseType === 'news' && opts.newsContext
      ? findNewsRelatedExplainers(
          {
            title: opts.baseTitle || '',
            lead: opts.newsContext.lead,
            tags: opts.newsContext.tags,
            category: opts.newsContext.category,
            bodyPlain: htmlToPlain(opts.baseBodyHtml || ''),
          },
          lim.explainer
        )
      : findRelatedExplainers(
          baseText,
          opts.baseType === 'explainer' ? opts.baseSlug : '',
          lim.explainer
        );

  const [operators, projects, news, explainers] = await Promise.all([
    opsP,
    pjsP,
    newsP,
    expP,
  ]);

  return { operators, projects, news, explainers };
}

/* =================================================================
   依頼AA Phase 4: 緯度経度マッチング
   - getNearbyProjects(): substation (origin) の半径内 projects を返す
   - getNearbySubstations(): project (origin) の半径内 substations を返す
   - どちらも origin の lat/lng が不明な場合は早期 return で空配列
     （JSX 側で {nearby.length > 0 && ...} 条件で h3 非表示にする想定）
   - 候補リストはモジュールキャッシュ (microcms.ts) で 1 回のみ fetch
   ================================================================= */

/** 緯度経度付き project + 距離（km）。選び方は nearby-projects.ts の nearbyProjectsFrom 1 か所（ビルド時の precompute と共有） */
export type { NearbyProject } from './nearby-projects';

/** 緯度経度付き substation + 距離（km） */
export type NearbySubstation = SubstationGeoPoint & { distanceKm: number };

/**
 * 与えられた緯度経度から半径内の projects を距離昇順で返す（依頼AA）
 *
 * @param origin lat/lng（substation の緯度経度を想定）
 * @param opts.radiusKm 半径 (km、デフォルト 10)
 * @param opts.limit 最大件数 (デフォルト 5)
 * @param opts.excludeSlug 除外する project slug（自身ページ用）
 */
export async function getNearbyProjects(opts: {
  origin: { latitude: number | null | undefined; longitude: number | null | undefined };
  radiusKm?: number;
  limit?: number;
  excludeSlug?: string;
}): Promise<NearbyProject[]> {
  const { origin, ...rest } = opts;
  // 早期 return（候補の取得もしない）: origin に緯度経度がない場合は空配列
  if (typeof origin.latitude !== 'number' || typeof origin.longitude !== 'number') return [];
  return nearbyProjectsFrom(await getAllProjectsWithCoords(), origin, rest);
}

/**
 * 与えられた緯度経度から半径内の substations を距離昇順で返す（依頼AA）
 *
 * @param origin lat/lng（project の緯度経度を想定）
 * @param opts.radiusKm 半径 (km、デフォルト 10)
 * @param opts.limit 最大件数 (デフォルト 5)
 * @param opts.excludeSlug 除外する substation slug（自身ページ用）
 */
export async function getNearbySubstations(opts: {
  origin: { latitude: number | null | undefined; longitude: number | null | undefined };
  radiusKm?: number;
  limit?: number;
  excludeSlug?: string;
}): Promise<NearbySubstation[]> {
  const { origin, radiusKm = 10, limit = 5, excludeSlug } = opts;
  if (
    typeof origin.latitude !== 'number' ||
    typeof origin.longitude !== 'number' ||
    Number.isNaN(origin.latitude) ||
    Number.isNaN(origin.longitude)
  ) {
    return [];
  }
  const candidates = await getAllSubstationsWithCoords();
  const aliased = candidates
    .filter((c) => c.slug !== excludeSlug)
    .map((c) => ({ ...c, lat: c.latitude, lng: c.longitude }));
  const matches = findWithinRadius(
    { lat: origin.latitude, lng: origin.longitude },
    aliased,
    radiusKm,
    limit
  );
  return matches.map(({ lat: _lat, lng: _lng, distanceKm, ...rest }) => ({
    ...(rest as SubstationGeoPoint),
    distanceKm,
  }));
}

/**
 * JSON-LD `mentions` 配列を構築（SEO 構造化データ用）
 */
export function buildMentions(
  related: RelatedEntities
): Array<Record<string, unknown>> {
  const base = 'https://bess-net.jp';
  const mentions: Array<Record<string, unknown>> = [];
  for (const o of related.operators) {
    mentions.push({
      '@type': 'Organization',
      name: o.name,
      url: `${base}/operators/${o.slug}`,
    });
  }
  for (const p of related.projects) {
    mentions.push({
      '@type': 'CreativeWork',
      name: p.name,
      url: `${base}/projects/${p.slug}`,
    });
  }
  for (const e of related.explainers) {
    mentions.push({
      '@type': 'Article',
      name: e.title,
      url: `${base}/explainer/${e.slug}`,
    });
  }
  for (const n of related.news) {
    mentions.push({
      '@type': 'NewsArticle',
      name: n.title,
      url: `${base}/news/${n.slug}`,
    });
  }
  return mentions;
}

#!/usr/bin/env tsx
/**
 * scripts/precompute-operators-detail.ts
 *
 * /operators/[slug] の「事業者本体＋関連リレーション＋自動リンク済本文」を build 時に
 * 事前計算して JSON 化。ページは本 JSON のみを読み、runtime microCMS を 0 にする。
 * （P0 監査の rate-limit hygiene ＋ P3 厚み ＋ P4 送配電→/grid 相互リンク）
 *
 * 鉄則 #2/#3 / 落とし穴 #93/#98 準拠。helper(linkifyHTML/getLinkableTargets)を再利用。
 * microCMS は build 時に各 endpoint 1 回ずつ bulk のみ（per-operator の q 検索はしない）。
 *
 * 出力: src/lib/generated/operators-detail-index.json（slug キー）
 * 実行: prebuild。手動は MICROCMS_API_KEY=... MICROCMS_SERVICE_DOMAIN=bess-net npx tsx scripts/precompute-operators-detail.ts
 */
import * as fs from 'node:fs';
// Op1/Op2(2026-08-08): 事業者名の突合は精度優先の共有ロジックに一本化（誤掲載防止）
// 2026-08-09: 構造化フィールド（事業者欄・sourceName）はマスタ完全一致で解決し、本文向け厳格ルールと和を取る
import {
  mentionsOperator,
  projectOperatorMatches,
  strictAliasProjectMatch,
  buildEntityIndex,
  resolveStructuredEntities,
  findStructuredFalseNegatives,
  normalizeEntityName,
} from '../src/lib/operator-match';
import { LIST_EXCLUDED_PROJECT_SLUGS } from '../src/lib/projects-excluded';
// 表示対象外のニュース（off-topic PR / 主題ゲート）は関連に含めない＝404リンクを作らない（2026-08-08 実測42件）
import { isExcludedNews } from '../src/lib/news-excluded';
import { isTopicExcludedNews } from '../src/lib/news-topic-gate';
// Op8/Op9(2026-08-09): 関連解説はカテゴリ・ルーティング、関与案件は役割ラベル必須で抽出
import {
  explainerSlugsForOperator,
  OPERATOR_EXPLAINER_LIMIT,
} from '../src/lib/operator-explainer-routing';
import { involvementRolesFor, fieldText, type InvolvementRole } from '../src/lib/project-involvement';
import * as path from 'node:path';
import {
  client,
  getAllOperators,
  getAllProjects,
  getAllExplainer,
  getAllGlossary,
  getLinkableTargets,
} from '../src/lib/microcms';
import { MICROCMS_PAGE_LIMIT, MICROCMS_MAX_OFFSET } from '../src/lib/constants';
import { isExcludedOperator } from '../src/lib/operators-excluded';
import { linkifyHTML } from '../src/lib/linkify';

// 送配電事業者 slug → /grid エリア（P4 相互リンク、10社）
const GRID_AREA_BY_OPERATOR_SLUG: Record<string, { area: string; areaJp: string }> = {
  'tepco-pg':       { area: 'tokyo',    areaJp: '東京' },
  'chuden-pg':      { area: 'chubu',    areaJp: '中部' },
  'kepco-tdgc':     { area: 'kansai',   areaJp: '関西' },
  'tohoku-epco-nw': { area: 'tohoku',   areaJp: '東北' },
  'hepco-network':  { area: 'hokkaido', areaJp: '北海道' },
  'energia-nw':     { area: 'chugoku',  areaJp: '中国' },
  'yonden-nw':      { area: 'shikoku',  areaJp: '四国' },
  'kyuden-pg':      { area: 'kyushu',   areaJp: '九州' },
  'rikuden-tdgc':   { area: 'hokuriku', areaJp: '北陸' },
  'okiden':         { area: 'okinawa',  areaJp: '沖縄' },
};

// 出力型
type NewsRef = { id: string; slug: string; title: string; publishedAt: string; category: string[] };
type ProjectRef = { id: string; slug: string; name: string; prefecture?: string; outputMw?: number; capacityMwh?: number };
type ExplainerRef = { id: string; slug: string; title: string; lead?: string };
type OperatorLite = { id: string; slug: string; name: string; description?: string };
// Op9: 関与案件（保有ではない）。役割ラベルを必ず伴う。
// ownerUnknown（2026-11-29・_QUEUE.md 147 行）: 案件の事業者の欄（projects.operator）が空＝一次に持ち主の記載が無い案件。
//   ページの「◯◯が関与する案件（保有以外）」の文を書き分け、行に「持ち主は未記載」の札を付けるために使う（判定は変えない）。
//   空の判定は project-involvement.ts の fieldText と同じ（11/22 の裁定の「事業者の欄が空」と同じ）。
type InvolvedProjectRef = ProjectRef & { roles: InvolvementRole[]; ownerUnknown: boolean };

type OperatorDetailEntry = {
  operator: Record<string, any>;   // page が描画する素フィールド
  bodyHtml: string;                // linkify 済本文
  relatedNews: NewsRef[];
  relatedProjects: ProjectRef[];
  involvedProjects: InvolvedProjectRef[];
  relatedExplainers: ExplainerRef[];
  sameCategoryOperators: OperatorLite[];
  gridArea: { area: string; areaJp: string } | null;
};

// news を relatedOperators（operator 関連）込みで取得（getAllNews は relatedOperators 非含）
// ※ sourceName を出力に載せ忘れると発信元突合が無言で死ぬ（2026-08-09 実測: 常に undefined だった）
async function fetchAllNewsWithOperators(): Promise<
  (NewsRef & { relatedOperatorIds: string[]; sourceName: string })[]
> {
  const out: (NewsRef & { relatedOperatorIds: string[]; sourceName: string })[] = [];
  const limit = MICROCMS_PAGE_LIMIT;
  for (let offset = 0; offset < MICROCMS_MAX_OFFSET; offset += limit) {
    const data = await client.getList<any>({
      endpoint: 'news',
      queries: { limit, offset, fields: 'id,title,slug,category,publishedAt,relatedOperators,sourceName', depth: 0, orders: '-publishedAt' },
    });
    for (const n of data.contents) {
      const rel = Array.isArray(n.relatedOperators) ? n.relatedOperators : [];
      const ids = rel.map((r: any) => (typeof r === 'string' ? r : r?.id)).filter(Boolean);
      out.push({ id: n.id, slug: n.slug, title: n.title, publishedAt: n.publishedAt ?? '', category: n.category ?? [], relatedOperatorIds: ids, sourceName: n.sourceName ?? '' });
    }
    if (data.contents.length < limit) break;
  }
  return out;
}

async function main(): Promise<void> {
  console.log('[precompute-operators-detail] microCMS bulk 取得...');
  const t0 = Date.now();
  const [operatorsRaw, projects, explainers, glossary, news, linkable] = await Promise.all([
    getAllOperators(),
    getAllProjects(),
    getAllExplainer(),
    getAllGlossary(),
    fetchAllNewsWithOperators(),
    getLinkableTargets(),
  ]);
  // 2026-08-23: 社名抽出の断片（301元）を master から除外。除外しないと同一案件が断片と正の
  // 両方に計上され重複計上になる（実測: kepco-eflow-aso-chikugo）。非破壊＝microCMS は削除しない。
  const operators = operatorsRaw.filter((o: { slug: string }) => !isExcludedOperator(o.slug));
  if (operators.length !== operatorsRaw.length) {
    const dropped = operatorsRaw.filter((o: { slug: string }) => isExcludedOperator(o.slug)).map((o: { slug: string; name: string }) => `${o.name}(${o.slug})`);
    console.log(`  ★抽出断片を除外: ${operatorsRaw.length} → ${operators.length}（${dropped.join(' / ')}）`);
  }
  console.log(`  operators=${operators.length} projects=${projects.length} explainer=${explainers.length} glossary=${glossary.length} news=${news.length} linkable=${linkable.length} (${Date.now() - t0}ms)`);

  // operator 本文 linkify 用 target（依頼W.6: glossary + operator のみ）
  const operatorScopedTargets = linkable.filter((t: any) => t.type === 'glossary' || t.type === 'operator');

  // news を operatorId で逆引き（-publishedAt 済み）
  const newsByOpId = new Map<string, NewsRef[]>();
  for (const n of news) {
    for (const oid of n.relatedOperatorIds) {
      const arr = newsByOpId.get(oid) ?? [];
      arr.push({ id: n.id, slug: n.slug, title: n.title, publishedAt: n.publishedAt, category: n.category });
      newsByOpId.set(oid, arr);
    }
  }

  console.log('[precompute-operators-detail] メモリ内リレーション計算...');
  const t1 = Date.now();
  const index: Record<string, OperatorDetailEntry> = {};
  const gridMatched: string[] = [];

  // ---- 構造化フィールドの事前解決（2026-08-09 偽陰性是正） --------------------
  // 事業者欄 / sourceName は「事業者名そのもの」が入る欄。本文向けの厳格ルール
  // （法人格つき完全形 or コア名4字以上）だけでは 3字以下の略称を落とし、
  // 実測で 株式会社レノバ=0件（実在6件）／丸紅株式会社=0件（実在2件）となっていた。
  // マスタとの完全一致で解決し（前方一致は東急⊂東急不動産 等 35組の誤マッチ余地があるため不採用）、
  // 既存のテキスト突合と **和集合** を取って既存の紐付けを一切落とさない。
  const entityIndex = buildEntityIndex(operators.map((o) => o.name));
  const projectsVisible = projects.filter((p) => !LIST_EXCLUDED_PROJECT_SLUGS.has(p.slug));
  const structProjectsByOp = new Map<string, Set<string>>(); // operator.name → project slug
  for (const p of projectsVisible) {
    for (const name of resolveStructuredEntities(p.operator ?? '', entityIndex)) {
      const set = structProjectsByOp.get(name) ?? new Set<string>();
      set.add(p.slug);
      structProjectsByOp.set(name, set);
    }
  }
  // ---- aliases（2026-08-21・A-1差分便 §2）----
  // §2-1 news 突合へは展開する（ユウ裁定・承認済み）: 言及の検出であり誤検出の影響は関連記事の増減にとどまる。
  // §2-2 保有案件（projects の事業者欄）への展開は保留＝ドライランのみ（誰が保有しているかは事業判断に直結）。
  const aliasListOf = (op: { aliases?: string }) =>
    String(op.aliases || '').split(/[\n、,/]/).map((s) => s.trim()).filter(Boolean);
  const aliasesByName = new Map<string, string[]>(operators.map((o) => [o.name, aliasListOf(o as { aliases?: string })]));
  // news 用の構造化索引: 正式名＋aliases を正規化キーに（projects 用 entityIndex には混ぜない）
  const newsEntityIndex = new Map<string, string[]>(entityIndex);
  for (const o of operators) {
    for (const a of aliasesByName.get(o.name) ?? []) {
      const k = normalizeEntityName(a);
      if (k.length < 2) continue;
      const arr = newsEntityIndex.get(k) ?? [];
      if (!arr.includes(o.name)) arr.push(o.name);
      newsEntityIndex.set(k, arr);
    }
  }
  // §2-2 ドライラン用: projects 構造化索引に aliases を足した版（適用はしない・差分の計測のみ）
  const projectsEntityIndexAlias = new Map<string, string[]>(entityIndex);
  for (const o of operators) {
    for (const a of aliasesByName.get(o.name) ?? []) {
      const k = normalizeEntityName(a);
      if (k.length < 2) continue;
      const arr = projectsEntityIndexAlias.get(k) ?? [];
      if (!arr.includes(o.name)) arr.push(o.name);
      projectsEntityIndexAlias.set(k, arr);
    }
  }
  const structProjectsByOpAlias = new Map<string, Set<string>>();
  for (const p of projectsVisible) {
    for (const name of resolveStructuredEntities(p.operator ?? '', projectsEntityIndexAlias)) {
      const set = structProjectsByOpAlias.get(name) ?? new Set<string>();
      set.add(p.slug);
      structProjectsByOpAlias.set(name, set);
    }
  }
  const newsAliasAdded = new Map<string, string[]>();       // op.name → alias 経由でのみ増えた news slug
  const projectsAliasDryRun: Array<{ slug: string; name: string; before: number; after: number;
    added: Array<{ project: string; reason: string }> }> = [];

  const structNewsByOp = new Map<string, Set<string>>(); // operator.name → news slug
  for (const n of news) {
    // §2-1: sourceName の構造化解決は aliases 込みの索引で（差分計測のため alias なし解決も取る）
    const withAlias = resolveStructuredEntities(n.sourceName, newsEntityIndex);
    const without = new Set(resolveStructuredEntities(n.sourceName, entityIndex));
    for (const name of withAlias) {
      const set = structNewsByOp.get(name) ?? new Set<string>();
      set.add(n.slug);
      structNewsByOp.set(name, set);
      if (!without.has(name)) {
        const arr = newsAliasAdded.get(name) ?? [];
        arr.push(n.slug);
        newsAliasAdded.set(name, arr);
      }
    }
  }
  const newsBySlug = new Map(news.map((n) => [n.slug, n]));
  console.log(`  構造化解決: projects=${structProjectsByOp.size}社 news(sourceName)=${structNewsByOp.size}社`);

  // 回帰検査は「表示上位10件」ではなく突合の**全件**で判定する（10件超の社を偽陰性と誤検出しないため）
  const allMatchedProjects = new Map<string, Set<string>>();
  const allMatchedNews = new Map<string, Set<string>>();
  // Op4(2026-08-12): 関与件数の全件カウント（表示は10件でsliceするため別持ち）
  const involvedCountByOp = new Map<string, number>();

  // Op8: 解説の slug 索引＋ルーティング先の実在検証（欠けたら警告＝リンク切れを作らない）
  const explainerBySlug = new Map(explainers.map((e) => [e.slug, e]));
  const routedAll = new Set<string>();
  for (const op of operators) for (const s of explainerSlugsForOperator(op.category)) routedAll.add(s);
  const missingRoutes = [...routedAll].filter((s) => !explainerBySlug.has(s));
  console.log(`  Op8 ルーティング先: ${routedAll.size}本 / 実在しない slug: ${missingRoutes.length}${missingRoutes.length ? ' ⚠ ' + missingRoutes.join(', ') : ''}`);
  const explainerEmpty: string[] = [];

  for (const op of operators) {
    const cat0 = (op.category && op.category[0]) || '';

    // Op2(2026-08-08) relatedNews: ①microCMSリレーション（手動・最優先） ∪ ②タイトル一致 ∪ ③発信元(sourceName)一致。
    // 本文のみの一致は「登壇者として言及」等が混じり根拠が弱いため不採用（2026-08-08 実測: 本文のみ1,348件は玉石混交）。
    const newsSeen = new Set<string>();
    const relatedNews: NewsRef[] = [];
    // /news 一覧と同じ除外（isExcludedNews / isTopicExcludedNews）を適用。
    // 詳細ページが 404 になる記事を関連として出さないため（誤掲載＝信頼毀損の防止）。
    const visible = (slug: string) => !isExcludedNews(slug) && !isTopicExcludedNews(slug);
    for (const n of newsByOpId.get(op.id) ?? []) {
      if (newsSeen.has(n.slug) || !visible(n.slug)) continue;
      newsSeen.add(n.slug);
      relatedNews.push(n);
    }
    // ④ 発信元(sourceName)の構造化解決（「A株式会社／B株式会社」等の連名も分割して拾う）
    for (const slug of structNewsByOp.get(op.name) ?? []) {
      const n = newsBySlug.get(slug);
      if (!n || newsSeen.has(slug) || !visible(slug)) continue;
      newsSeen.add(slug);
      relatedNews.push({ id: n.id, slug: n.slug, title: n.title, publishedAt: n.publishedAt, category: n.category });
    }
    // §2-1(2026-08-21): title/sourceName の言及は正式名＋aliases で判定（語境界・長さガードは既存規則のまま）
    const nameVariants = [op.name, ...(aliasesByName.get(op.name) ?? [])];
    for (const n of news) {
      if (newsSeen.has(n.slug) || !visible(n.slug)) continue;
      const src = (n as unknown as { sourceName?: string }).sourceName ?? '';
      const byOfficial = mentionsOperator(n.title ?? '', op.name) || mentionsOperator(src, op.name);
      const byAny = byOfficial || nameVariants.some((v) => mentionsOperator(n.title ?? '', v) || mentionsOperator(src, v));
      if (!byAny) continue;
      if (!byOfficial) {
        const arr = newsAliasAdded.get(op.name) ?? [];
        arr.push(n.slug);
        newsAliasAdded.set(op.name, arr);
      }
      newsSeen.add(n.slug);
      relatedNews.push({ id: n.id, slug: n.slug, title: n.title, publishedAt: n.publishedAt, category: n.category });
    }
    relatedNews.sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));
    const relatedNewsTop = relatedNews.slice(0, 10);
    allMatchedNews.set(op.name, new Set(relatedNews.map((n) => n.slug)));

    // Op1(2026-08-08) relatedProjects: 語境界＋法人格つきの厳格突合（素の部分一致は暴発するため不採用）
    //  ∪ 事業者欄のマスタ完全一致（2026-08-09 偽陰性是正）。
    // 一覧除外（非プロジェクト・301元）は掲載対象から外す＝404/301 になるリンクを作らない。
    const structProjects = structProjectsByOp.get(op.name) ?? new Set<string>();
    const matchedProjects = [...projectsVisible.filter(
      (p) => structProjects.has(p.slug) || projectOperatorMatches(p.operator ?? '', op.name)
    )];
    allMatchedProjects.set(op.name, new Set(matchedProjects.map((p) => p.slug)));

    // §1(2026-08-23・ユウ裁定) 保有案件に aliases を**適用**する。
    // ★必須条件: 保有は事業判断（EPC一覧・Top50 の並び順の根拠）に直結するため、
    //   関与判定（Op9 の mentionsOperator）より 1段厳しい判定を通す。
    //     - 構造化欄: resolveStructuredEntities による**マスタ完全一致**（前方一致を採らない）
    //     - 言及判定: strictAliasProjectMatch（法人格つき完全形のみ。素の alias 単独一致は不採用）
    //   登録済み alias 21件は全て法人格を含まないため、実質は構造化完全一致のみが効く。
    {
      const als = aliasesByName.get(op.name) ?? [];
      if (als.length > 0) {
        const before = new Set(matchedProjects.map((p) => p.slug));
        const structAlias = structProjectsByOpAlias.get(op.name) ?? new Set<string>();
        const added: Array<{ project: string; reason: string }> = [];
        for (const p of projectsVisible) {
          if (before.has(p.slug)) continue;
          const hitAlias = als.find((a) => strictAliasProjectMatch(p.operator ?? '', a));
          if (structAlias.has(p.slug)) added.push({ project: p.slug, reason: `事業者欄の構造化解決（alias・マスタ完全一致）: ${p.operator ?? ''}` });
          else if (hitAlias) added.push({ project: p.slug, reason: `事業者欄の言及（alias「${hitAlias}」・法人格つき完全形）: ${p.operator ?? ''}` });
        }
        if (added.length > 0) {
          projectsAliasDryRun.push({ slug: op.slug, name: op.name, before: before.size, after: before.size + added.length, added });
          // ★適用: 増えた案件を保有案件に加える
          const addedSlugs = new Set(added.map((a) => a.project));
          for (const p of projectsVisible) if (addedSlugs.has(p.slug)) matchedProjects.push(p);
          allMatchedProjects.set(op.name, new Set(matchedProjects.map((p) => p.slug)));
        }
      }
    }
    const relatedProjects: ProjectRef[] = matchedProjects
      .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
      .slice(0, 10)
      .map((p) => ({ id: p.id, slug: p.slug, name: p.name, prefecture: p.prefecture, outputMw: p.outputMw, capacityMwh: p.capacityMwh }));

    // Op9(2026-08-09) involvedProjects: 保有ではない「関与」案件。
    // 役割語と社名が同一文にあるものだけを採用し、役割ラベルを必ず伴う。
    // 保有側（relatedProjects）に既に出ている案件は重複させない。
    const ownedSlugs = allMatchedProjects.get(op.name) ?? new Set<string>();
    // Op9追補(2026-08-20): 関与判定は aliases も試す（登録名の括弧注記は coreName で
    // 落ちるため、「TMEIC製」「CATL製」等の別名表記が正式名では届かない。実測:
    // NC銚子市春日町の本文「蓄電池システムはTMEIC製（電池セルはCATL製）」が不検出だった）。
    // ★適用は関与（Op9）のみ。保有案件・news突合への alias 展開は掲載件数が変わるため
    //   別途裁定（語境界・長さガードは operator-match の既存規則をそのまま通る）。
    const aliasVariants = [
      op.name,
      ...String((op as { aliases?: string }).aliases || '')
        .split(/[\n、,/]/)
        .map((s) => s.trim())
        .filter(Boolean),
    ];
    // 2026-11-22: 案件の EPC の欄も使う（欄が結び付く会社に「EPC・施工」・欄に値がある案件では本文からの EPC を欄の会社だけに残す）。
    //   欄の突合は保有の判定と同じ索引（正式名＋別名の完全一致）。判定は project-involvement.ts の involvementRolesFor。
    const involvedAll = projectsVisible
      .map((p) => ({
        p,
        roles: involvementRolesFor(
          { name: p.name, body: (p as any).body, epc: p.epc, operator: p.operator },
          op.name,
          aliasVariants,
          projectsEntityIndexAlias,
          ownedSlugs.has(p.slug)
        ),
      }))
      .filter((x) => x.roles.length > 0);
    involvedCountByOp.set(op.name, involvedAll.length);
    const involvedProjects: InvolvedProjectRef[] = involvedAll
      .sort((a, b) => (b.p.publishedAt ?? '').localeCompare(a.p.publishedAt ?? ''))
      .slice(0, 10)
      .map(({ p, roles }) => ({
        id: p.id, slug: p.slug, name: p.name, prefecture: p.prefecture,
        outputMw: p.outputMw, capacityMwh: p.capacityMwh, roles,
        ownerUnknown: fieldText(p.operator) === '',
      }));

    // Op8(2026-08-09) relatedExplainers: カテゴリ・ルーティング（全社に必ず付く）。
    // 本文一致（従来条件）は「加点」として先頭に寄せるだけで、必須条件にはしない。
    // ※従来はタイトル完全一致を必須にしていたため 544社すべて 0件だった。
    const haystack = `${op.name} ${op.description ?? ''} ${op.body ?? ''}`;
    const bonusSlugs = explainers
      .filter((e) => e.title && e.title.length >= 6 && haystack.includes(e.title) && e.slug !== op.slug)
      .sort((a, b) => b.title.length - a.title.length)
      .map((e) => e.slug);
    const routedSlugs = explainerSlugsForOperator(op.category);
    const explainerOrder: string[] = [];
    for (const s of [...bonusSlugs, ...routedSlugs]) {
      if (!explainerOrder.includes(s) && s !== op.slug) explainerOrder.push(s);
    }
    const relatedExplainers: ExplainerRef[] = explainerOrder
      .map((s) => explainerBySlug.get(s))
      .filter((e): e is NonNullable<typeof e> => Boolean(e))
      .slice(0, OPERATOR_EXPLAINER_LIMIT)
      .map((e) => ({ id: e.id, slug: e.slug, title: e.title, lead: (e as any).lead }));
    if (relatedExplainers.length === 0) explainerEmpty.push(op.slug);

    // sameCategoryOperators: 同カテゴリ top 6（自分除外）
    const sameCategoryOperators: OperatorLite[] = cat0
      ? operators
          .filter((o) => o.slug !== op.slug && (o.category ?? []).includes(cat0))
          .slice(0, 6)
          .map((o) => ({ id: o.id, slug: o.slug, name: o.name, description: o.description }))
      : [];

    // bodyHtml: 自動リンク（既存 helper を再利用）
    const bodyHtml = op.body
      ? linkifyHTML(op.body, operatorScopedTargets as any, { firstOnly: true, selfUrl: `/operators/${op.slug}` })
      : '';

    const gridArea = GRID_AREA_BY_OPERATOR_SLUG[op.slug] ?? null;
    if (gridArea) gridMatched.push(`${op.slug}→${gridArea.area}`);

    index[op.slug] = {
      operator: {
        id: op.id, name: op.name, slug: op.slug, nameEn: op.nameEn, category: op.category ?? [],
        corporateType: op.corporateType, prefecture: op.prefecture, city: op.city, foundedYear: op.foundedYear,
        listedMarket: op.listedMarket, ticker: op.ticker, description: op.description, products: op.products,
        bessRelation: op.bessRelation, websiteUrl: op.websiteUrl, sourceUrl: op.sourceUrl,
        publishedAt: op.publishedAt, revisedAt: op.revisedAt, // 日付表示便（2026-10-25）: 詳細の「公開日・更新日」
      },
      bodyHtml,
      relatedNews: relatedNewsTop,
      relatedProjects,
      involvedProjects,
      relatedExplainers,
      sameCategoryOperators,
      gridArea,
    };
  }
  console.log(`  → ${Object.keys(index).length} entries (${Date.now() - t1}ms)`);

  // §2(2026-08-21) aliases 展開の計測レポート（news・projects とも適用済み。projects は 2026-08-23 に厳格判定で適用）
  {
    const newsRows = [...newsAliasAdded.entries()].map(([name, slugs]) => ({
      name, slug: operators.find((o) => o.name === name)?.slug ?? '', added: [...new Set(slugs)],
    })).filter((r) => r.added.length > 0).sort((a, b) => b.added.length - a.added.length);
    const newsAddedTotal = newsRows.reduce((n, r) => n + r.added.length, 0);
    const report = {
      generated_on: new Date().toISOString().slice(0, 10),
      news_alias_applied: { operators_gained: newsRows.length, news_added: newsAddedTotal, rows: newsRows },
      projects_alias_applied: { operators_affected: projectsAliasDryRun.length,
        projects_added: projectsAliasDryRun.reduce((n, r) => n + r.added.length, 0), rows: projectsAliasDryRun,
        note: '2026-08-23 適用済（ユウ裁定・厳格判定つき）。構造化欄はマスタ完全一致、言及判定は strictAliasProjectMatch（法人格つき完全形のみ）' },
    };
    const repDir = path.join(process.cwd(), 'scripts', 'experimental', 'operators');
    fs.mkdirSync(repDir, { recursive: true });
    fs.writeFileSync(path.join(repDir, 'alias-expansion-report.json'), JSON.stringify(report, null, 1));
    console.log(`  §2-1 news aliases 適用: ${newsRows.length}社 / +${newsAddedTotal}本`);
    console.log(`  §1 projects aliases 適用（厳格判定）: ${projectsAliasDryRun.length}社 / +${report.projects_alias_applied.projects_added}件（適用済）`);
  }

  // Op3(2026-08-20): 同カテゴリの他事業者を「掲載案件数降順 → 五十音・最大5社」に。
  // ★必ずループ後の第2パスで行う: allMatchedProjects はループ内で逐次 set されるため、
  //   ループ中に参照すると後続社の件数が 0 扱いになり並びが実行順に依存する。
  for (const op of operators) {
    const cat0 = (op.category && op.category[0]) || '';
    index[op.slug].sameCategoryOperators = cat0
      ? operators
          .filter((o) => o.slug !== op.slug && (o.category ?? []).includes(cat0))
          .sort(
            (a, b) =>
              (allMatchedProjects.get(b.name)?.size ?? 0) -
                (allMatchedProjects.get(a.name)?.size ?? 0) ||
              a.name.localeCompare(b.name, 'ja')
          )
          .slice(0, 5)
          .map((o) => ({ id: o.id, slug: o.slug, name: o.name, description: o.description }))
      : [];
  }

  const outDir = path.join(process.cwd(), 'src', 'lib', 'generated');
  fs.mkdirSync(outDir, { recursive: true });

  // Op4①②(2026-08-12): カテゴリ別一覧ページ用の軽量索引。
  // ★件数は表示上位10件（relatedProjects/involvedProjects のslice後）ではなく**突合の全件**を数える
  //   （日本蓄電池は32件・表示は10件のため、sliceを数えると過少になる）。
  const categoryIndex = operators.map((op) => {
    const entry = index[op.slug];
    return {
      slug: op.slug,
      name: op.name,
      category: op.category ?? [],
      // Op4④(2026-08-20): 都道府県別一覧の生成元。原値をそのまま持つ
      //（「海外」「情報非公開」等の非県値も入る＝ページ生成側で実在47都道府県のみに絞る）
      prefecture: op.prefecture ?? null,
      projects: allMatchedProjects.get(op.name)?.size ?? 0,
      involved: involvedCountByOp.get(op.name) ?? 0,
    };
  });
  fs.writeFileSync(
    path.join(outDir, 'operators-category-index.json'),
    JSON.stringify(categoryIndex)
  );
  console.log(`  カテゴリ索引: ${categoryIndex.length}社 → operators-category-index.json`);

  const outPath = path.join(outDir, 'operators-detail-index.json');
  const json = JSON.stringify(index);
  fs.writeFileSync(outPath, json);
  const sizeMB = (Buffer.byteLength(json, 'utf8') / 1024 / 1024).toFixed(2);

  // ---- 回帰検査用の監査データを書き出す（2026-08-09） -------------------------
  // 「詳細ページで 0件表示になる社なのに、構造化フィールドに社名が現れる」組を機械抽出する。
  // 検査本体は scripts/verify-operator-matching.ts（本 JSON を読むだけ＝microCMS 不要）。
  const operatorNames = operators.map((o) => o.name);
  const fnProjects = findStructuredFalseNegatives(
    operatorNames,
    projectsVisible.map((p) => ({ key: p.slug, value: p.operator ?? '' })),
    entityIndex,
    allMatchedProjects
  );
  const fnNews = findStructuredFalseNegatives(
    operatorNames,
    news
      .filter((n) => !isExcludedNews(n.slug) && !isTopicExcludedNews(n.slug))
      .map((n) => ({ key: n.slug, value: n.sourceName })),
    entityIndex,
    allMatchedNews
  );
  // 暴発の常時監視（本文向け厳格ルールが短い社名で暴れていないか）
  const overreach: Record<string, { title: number; project: number }> = {};
  for (const name of ['ポート株式会社', 'パス株式会社', '株式会社テス', '東急株式会社']) {
    if (!operatorNames.includes(name)) continue;
    overreach[name] = {
      title: news.filter((n) => mentionsOperator(n.title ?? '', name)).length,
      project: projectsVisible.filter((p) => projectOperatorMatches(p.operator ?? '', name)).length,
    };
  }
  const auditPath = path.join(outDir, 'operators-match-audit.json');
  fs.writeFileSync(
    auditPath,
    JSON.stringify(
      {
        totals: {
          operators: operators.length,
          projectsVisible: projectsVisible.length,
          newsTotal: news.length,
          projectLinks: Object.values(index).reduce((a, e) => a + e.relatedProjects.length, 0),
          newsLinks: Object.values(index).reduce((a, e) => a + e.relatedNews.length, 0),
        },
        falseNegativeProjects: fnProjects,
        falseNegativeNews: fnNews,
        overreach,
      },
      null,
      2
    )
  );
  console.log(`  監査: ${auditPath} 偽陰性 projects=${fnProjects.length} news=${fnNews.length}`);
  if (fnProjects.length || fnNews.length) {
    for (const r of [...fnProjects, ...fnNews]) console.log(`    ★要確認 ${r.operator} ⇢ ${r.key}「${r.value}」`);
  }

  const withNews = Object.values(index).filter((e) => e.relatedNews.length > 0).length;
  const withProj = Object.values(index).filter((e) => e.relatedProjects.length > 0).length;
  const withExp = Object.values(index).filter((e) => e.relatedExplainers.length > 0).length;
  const withInv = Object.values(index).filter((e) => e.involvedProjects.length > 0).length;
  const invLinks = Object.values(index).reduce((a, e) => a + e.involvedProjects.length, 0);
  const roleCount: Record<string, number> = {};
  for (const e of Object.values(index)) {
    for (const p of e.involvedProjects) for (const r of p.roles) roleCount[r] = (roleCount[r] ?? 0) + 1;
  }
  console.log(`  Op8 関連解説: ${withExp}社（0件社=${explainerEmpty.length}）`);
  console.log(`  Op9 関与案件: ${withInv}社 / ${invLinks}件 役割内訳=${JSON.stringify(roleCount)}`);
  console.log(`[precompute-operators-detail] 書き出し完了: ${outPath} (${sizeMB} MB)`);
  console.log(`  entries=${Object.keys(index).length}`);
  console.log(`  関連あり: news=${withNews} project=${withProj} explainer=${withExp}`);
  console.log(`  送配電→/grid マップ適用: ${gridMatched.length}社 [${gridMatched.join(', ')}]`);
  // マップに定義したが operator が存在しない slug を警告
  const missing = Object.keys(GRID_AREA_BY_OPERATOR_SLUG).filter((s) => !index[s]);
  if (missing.length) console.log(`  ⚠ 未存在 operator slug（要確認）: ${missing.join(', ')}`);
}

main().catch((err) => {
  console.error('[precompute-operators-detail] ERROR:', err);
  process.exit(1);
});

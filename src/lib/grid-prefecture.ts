/**
 * src/lib/grid-prefecture.ts — Gr10（2026-08-11）
 *
 * ★是正する不具合:
 *  substations.prefecture に、都道府県ではない「系統区分・設備区分」が入っている社がある。
 *  実測（2026-08-11）:
 *    関西電力送配電 … 1,575件すべて「関西ローカル系」／ 基幹系 49件は prefecture が null
 *    沖縄電力       … 151件すべて「沖縄本島66kV系・配変」等の6区分（府県の記載なし）
 *    他8社          … 正しく都道府県が入っている
 *  この原値がそのまま「都道府県」として4か所に露出していた
 *  （/grid/prefecture の一覧・県ページの title・エリアページの都道府県別表・検索結果の行）。
 *
 * ★方針: microCMS は書き換えない。precompute と表示層の正規化だけで是正する。
 *  原値は捨てず「設備区分（facilityClass）」として保持し、表示先を都道府県から移すだけ。
 *
 * ★府県を推測で振らないこと:
 *  - 沖縄電力の供給区域は**沖縄県のみ**（定義）なので、沖縄エリア151件は沖縄県としてよい。
 *  - 関西電力送配電の供給区域は2府4県＋福井・岐阜・三重の一部にまたがり、公表データに府県の記載がない。
 *    → 2026-11-07（関西の府県の割り当て便）から、同社の公表図から機械で作った対応表（src/data/kansai-prefecture-map.json・
 *      src/lib/kansai-prefecture.ts）で決まるものだけ府県を出す。決まらないもの（2 府県以上の図に出る・図に無い・
 *      基幹系統の大半など）は府県なしのまま。「関西ローカル系」の旧 URL はエリアページへ 301 のまま。
 *  - 九州電力送配電の県は、最初の取込で当サイトが推定したもの（2026-11-18 九州の県の直し便から）。
 *    → 同社「供給余力マップ（系統用変電所）」で確かめた 105 件は一次の県（違っていた 4 件はここで直る）。
 *      名前が別の県の地名に当たる 70 件は県を出さない（確認中）。そのほかは収録の県を「当サイトの推定」として出す。
 *      対応表 src/data/kyushu-prefecture-map.json・src/lib/kyushu-prefecture.ts。
 */
import { kansaiPrefectureOf, type KansaiPrefectureBasis } from './kansai-prefecture';
import { kyushuPrefectureOf } from './kyushu-prefecture';
// アクセス議論 §11 案 C（2026-12-05）: 基幹系統で、一次で場所が確かめられたものの県
import { kikanLocationOf, type KikanLocationSource } from './kikan-location';

/** 実在する47都道府県 */
export const REAL_PREFECTURES: ReadonlySet<string> = new Set([
  '北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県',
  '茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県',
  '新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県',
  '静岡県', '愛知県', '三重県', '滋賀県', '京都府', '大阪府', '兵庫県',
  '奈良県', '和歌山県', '鳥取県', '島根県', '岡山県', '広島県', '山口県',
  '徳島県', '香川県', '愛媛県', '高知県', '福岡県', '佐賀県', '長崎県',
  '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県',
]);

export function isRealPrefecture(value: string | null | undefined): boolean {
  return !!value && REAL_PREFECTURES.has(value.trim());
}

/**
 * 府県の記載も設備区分の記載も無いレコードに与える設備区分（案B・2026-08-17）。
 * 各社の公表ファイルの語彙に合わせて「基幹系統」とする。
 *
 * ★microCMS には書き戻さない（案A不採用）。prefecture へ系統区分を書くのは
 *   Gr10「系統区分を都道府県として扱っていた不具合を是正」に逆行するため、
 *   専用列である facilityClass 側に持たせる（関西1,575・沖縄151と同じ扱い）。
 *
 * ★導出条件は「prefecture が確定しない かつ 原値が無い」ことのみ。
 *   - slug（-kikan-）に依存させない: 命名が揃っていない社（中部 cb-*）を取りこぼす
 *   - 電圧階級に依存させない: 東京の275kV系など実在の県を持つ設備を誤分類する
 *   - 原値がある関西「関西ローカル系」等は原値のまま（上書きしない）
 */
export const KIKAN_FACILITY_CLASS = '基幹系統';

export type NormalizedPlace = {
  /** 都道府県（確定できないときは null。**推測で埋めない**） */
  prefecture: string | null;
  /** 原値のうち都道府県でなかったもの＝設備区分（「関西ローカル系」「沖縄本島66kV系・配変」等） */
  facilityClass: string | null;
  /** 府県を公表データの外の資料から決めたときの根拠（関西の対応表の「図」「住所」）。原値が府県・沖縄の定義なら付かない */
  prefectureBasis?: KansaiPrefectureBasis;
  /**
   * 九州だけ（2026-11-18）: 'verified'＝供給余力マップで確かめた県／'estimated'＝収録の県（当サイトの推定）／
   * 'pending'＝県を出さない（確認中・prefecture は null）
   */
  kyushuPrefectureStatus?: 'verified' | 'estimated' | 'pending';
  /**
   * 基幹系統の県を一次（src/data/kikan-location-map.json）で決めたとき（2026-12-05・案 C）: 詳細の「都道府県」の欄に添える一言と、
   * 出典（所在地の言葉がある一次は place に入る）。原値が府県・沖縄の定義・関西の対応表・九州の対応表なら付かない
   */
  prefectureNote?: string;
  prefectureSource?: KikanLocationSource & { place: string };
};

/**
 * 変電所レコードの「府県らしき原値」と「エリア」から、都道府県と設備区分を分離する。
 * 原値が実在の都道府県ならそのまま。そうでなければ設備区分として退避する。
 * externalId: 関西のレコードは公表データに府県が無いので、external_id で対応表（kansai-prefecture.ts）を引く。
 *   ★生のレコード（microCMS の原値）に 1 回だけ掛ける（#119）。正規化済みのレコードに掛け直すと、府県はそのまま返るが
 *     設備区分は null になる（呼び出し側は保存済みの facility_class を正とする）。
 */
export function normalizeSubstationPlace(
  rawPrefecture: string | null | undefined,
  area: string | null | undefined,
  externalId?: string | null
): NormalizedPlace {
  const raw = (rawPrefecture ?? '').trim();
  const ar = (area ?? '').trim();

  // 九州（2026-11-18）: 収録の県は推定。供給余力マップで確かめたものは一次の県、確認中は県を出さない。
  //   ★正規化済みの値に掛け直されたとき（externalId なし・確認中は prefecture が null）も確認中のまま返す
  //     （下の「府県も設備区分も無い＝基幹系統」に落とさない。九州は全件に収録の県がある）。
  if (ar === '九州') {
    const k = kyushuPrefectureOf(externalId);
    if (k?.status === 'verified') return { prefecture: k.prefecture, facilityClass: null, kyushuPrefectureStatus: 'verified' };
    if (k?.status === 'pending' || !isRealPrefecture(raw)) return { prefecture: null, facilityClass: null, kyushuPrefectureStatus: 'pending' };
    return { prefecture: raw, facilityClass: null, kyushuPrefectureStatus: 'estimated' };
  }

  if (isRealPrefecture(raw)) return { prefecture: raw, facilityClass: null };

  // 沖縄電力の供給区域は沖縄県のみ（定義であって推測ではない）
  if (ar === '沖縄') return { prefecture: '沖縄県', facilityClass: raw || null };

  // 関西: 公表図で府県が決まるものだけ（対応表に無ければ下の府県なしへ）。設備区分（関西ローカル系・基幹系統）は残す
  if (ar === '関西') {
    const k = kansaiPrefectureOf(externalId);
    if (k) return { prefecture: k.prefecture, facilityClass: raw || KIKAN_FACILITY_CLASS, prefectureBasis: k.basis };
  }

  // 関西ローカル系など、府県は確定できないが原値のある設備区分（原値を優先・上書きしない）
  if (raw) return { prefecture: null, facilityClass: raw };

  // 基幹系統のうち、一次（送配電事業者・自治体などの公表資料）で場所が確かめられたもの（アクセス議論 §11 案 C・2026-12-05）。
  //   関西の対応表に無い関西の基幹系統（西京都）もここで引く。九州は上で返るので、ここには来ない
  const kl = kikanLocationOf(externalId);
  if (kl) return { prefecture: kl.p, facilityClass: KIKAN_FACILITY_CLASS, prefectureNote: kl.label, prefectureSource: { ...kl.src, place: kl.place } };

  // 府県も設備区分も記載が無いもの ＝ 各社の基幹系統ファイル由来（2026-08-17 実測 222件・7社）
  return { prefecture: null, facilityClass: KIKAN_FACILITY_CLASS };
}

/* ------------------------------------------------------------------ *
 * 旧URL → 新URL の 301（削除はしない・既存方針）
 * ------------------------------------------------------------------ */

/** 沖縄の6設備区分 → 沖縄県ページ／関西ローカル系 → 関西エリアページ */
export const GRID_PREFECTURE_301: Record<string, string> = {
  '/grid/prefecture/沖縄本島66kV系・配変': '/grid/prefecture/沖縄県',
  '/grid/prefecture/沖縄本島66kV系・変電所': '/grid/prefecture/沖縄県',
  '/grid/prefecture/沖縄本島22kV系・配変': '/grid/prefecture/沖縄県',
  '/grid/prefecture/沖縄本島22kV系・変電所': '/grid/prefecture/沖縄県',
  '/grid/prefecture/沖縄離島・配変': '/grid/prefecture/沖縄県',
  '/grid/prefecture/沖縄離島・変電所': '/grid/prefecture/沖縄県',
  // 関西は単一府県に割り当てられないため、エリアページ（上位互換）へ
  '/grid/prefecture/関西ローカル系': '/grid/kansai',
};

/* ------------------------------------------------------------------ *
 * 検索の救済（実際に起こる検索を行き止まりにしない）
 * ------------------------------------------------------------------ */

/** 関西電力送配電の供給区域にあたる府県（公表データに府県の記載がない） */
export const KANSAI_PREFECTURES: ReadonlySet<string> = new Set([
  '大阪府', '京都府', '兵庫県', '奈良県', '和歌山県', '滋賀県',
]);

/** /grid/kansai の注記（2026-11-07 から府県を一部表示。所在地を確かめたとは書かない） */
export const KANSAI_PREFECTURE_NOTE =
  '関西電力送配電の公表データ（空容量一覧）には変電所の府県の記載がありません。府県は、同社「マッピング（154kV未満）」の府県別の図で変電所の No. が 1 つの府県の図にだけ出るものと、「供給可能エリアマップ」の住所で決まるものだけを表示しています。2 府県以上の図に出るもの、図に見当たらないもの、基幹系統の大半などは府県なしで、エリア全体の一覧に載っています。';

/**
 * 検索の area パラメータを、実際に絞り込める値へ寄せる。
 * 例: 大阪府 → 関西（府県の記載が無いのでエリア全体）／沖縄県 → 沖縄
 */
export function rescueAreaParam(
  value: string
): { area: string; note: string } | null {
  const v = (value ?? '').trim();
  if (KANSAI_PREFECTURES.has(v)) {
    return {
      area: '関西',
      note: `「${v}」はエリアではなく府県です。関西電力送配電の公表データには変電所の府県の記載がなく、府県は公表図で決まる変電所にだけ付けているため、ここでは${v}を含む関西エリア全体を表示します（府県で絞るときは「都道府県」の欄で選んでください）。`,
    };
  }
  if (v === '沖縄県') {
    return { area: '沖縄', note: '沖縄県の変電所は沖縄エリアとして収録しています。' };
  }
  return null;
}

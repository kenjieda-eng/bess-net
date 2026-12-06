/**
 * src/lib/kikan-location.ts — 基幹系統の変電所の県（表示用・アクセス議論 §11 案 C・2026-12-05）
 *
 * 各社の基幹系統のファイルには府県が無い（normalizeSubstationPlace の「府県も設備区分も記載が無いもの」）。
 * そのうち、一次（送配電事業者・自治体などの公表資料）で場所が確かめられたものだけを src/data/kikan-location-map.json に書き、
 * external_id で引く。
 *
 * ★microCMS の prefecture は書き換えない（L-EIC-028）。表示の県は normalizeSubstationPlace の 1 か所でだけ使う（#119）。
 * ★引くのは external_id（NFKC・前後の空白を除く＝関西の対応表と同じ引き方）。
 * ★ブラウザの部品（'use client'）から import しない（対応表をブラウザに送らない）。
 */
import MAP from '../data/kikan-location-map.json';

export type KikanLocationSource = { title: string; publisher: string; date: string; url: string; quote: string };
export type KikanLocation = {
  /** 当サイトの一覧の名前（検査で行の名前と比べる） */
  name: string;
  /** 都道府県 */
  p: string;
  /** 一次の所在地の言葉（県ごとの図に名前が出るだけのものは空） */
  place: string;
  /** 詳細の「都道府県」の欄に添える根拠の一言（括弧の中身） */
  label: string;
  src: KikanLocationSource;
};

const ENTRIES = (MAP as unknown as { entries: Record<string, KikanLocation> }).entries;

export function kikanLocationOf(externalId: string | null | undefined): KikanLocation | null {
  if (!externalId) return null;
  return ENTRIES[externalId.normalize('NFKC').trim()] ?? null;
}

/** 表の全件（検査用） */
export function kikanLocationEntries(): Record<string, KikanLocation> {
  return ENTRIES;
}

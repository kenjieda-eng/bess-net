'use client';

/**
 * src/components/SubstationNameSearch.tsx — 県のページの「変電所名で探す」（2026-12 アクセス議論 §11 案 A）
 *
 * 変電所の名前で検索して県のページに着いた人が、すぐ自分の変電所の詳細ページへ進めるようにする。
 * データは持たない: 同じページの一覧（サーバーで全件を出した ul#{listId}）の li[data-name] を読む＝ページの重さはほぼ変わらない。
 * 一覧そのものは変えない（並び・件数・リンクはそのまま・隠さない）。JS が無いときは入力欄が動かないだけで、一覧は全部見える。
 * 当て方は src/lib/substation-name-filter.ts（検査: scripts/verify-substation-name-filter.ts）。
 * GA4: 1 ページ 1 回だけ grid_pref_name_search（入力した文字は送らない）と grid_pref_name_click（何番目か）。
 */

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { normalizeSubstationQuery, substationNameMatches } from '@/lib/substation-name-filter';

type Hit = { id: string; name: string; href: string; meta: string };
type Props = { listId: string; prefecture: string };

/** 入力欄の下に出す数の上限（ほかは下の一覧で見られる） */
const MAX_SHOWN = 30;

function gtagEvent(name: string, params: Record<string, unknown>): void {
  try {
    const w = window as { gtag?: (...a: unknown[]) => void };
    if (w.gtag) w.gtag('event', name, params);
  } catch {
    // 計測が失敗しても表示は続ける
  }
}

export default function SubstationNameSearch({ listId, prefecture }: Props) {
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[]>([]);
  const [count, setCount] = useState(0);
  const sent = useRef({ search: false, click: false });
  const key = normalizeSubstationQuery(q);

  useEffect(() => {
    if (!normalizeSubstationQuery(q)) {
      setHits([]);
      setCount(0);
      return;
    }
    const ul = document.getElementById(listId);
    if (!ul) return;
    const found: Hit[] = [];
    ul.querySelectorAll<HTMLLIElement>('li[data-name]').forEach((li) => {
      const name = li.dataset.name ?? '';
      if (!substationNameMatches(name, q)) return;
      found.push({
        id: li.id,
        name,
        href: li.querySelector('a')?.getAttribute('href') ?? '',
        meta: li.querySelector('.grid-search-meta')?.textContent ?? '',
      });
    });
    setCount(found.length);
    setHits(found.slice(0, MAX_SHOWN));
  }, [q, listId]);

  return (
    <div className="grid-name-search no-print" role="search">
      <label htmlFor={`${listId}-q`} className="grid-name-search-label">
        変電所名で探す
      </label>
      <input
        id={`${listId}-q`}
        type="search"
        className="grid-name-search-input"
        value={q}
        placeholder="名前の一部を入力"
        autoComplete="off"
        enterKeyHint="search"
        onChange={(e) => {
          setQ(e.target.value);
          if (!sent.current.search && e.target.value.trim()) {
            sent.current.search = true;
            gtagEvent('grid_pref_name_search', { prefecture });
          }
        }}
      />
      <div className="grid-name-search-result" aria-live="polite">
        {key ? (
          <>
            {count === 0 ? (
              <p>{prefecture}の一覧には「{q.trim()}」を含む変電所がありません。</p>
            ) : (
              <>
                <p>
                  {count}件{count > hits.length ? `（上から${hits.length}件。ほかは下の一覧）` : ''}
                </p>
                <ul className="grid-name-search-hits">
                  {hits.map((h, i) => (
                    <li key={h.id || h.href}>
                      <Link
                        href={h.href}
                        onClick={() => {
                          if (sent.current.click) return;
                          sent.current.click = true;
                          gtagEvent('grid_pref_name_click', { prefecture, rank: i + 1 });
                        }}
                      >
                        {h.name}
                      </Link>
                      <span className="grid-answer-meta">{h.meta}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p>
              <Link href={`/grid/search?q=${encodeURIComponent(key)}`}>全国の変電所から「{key}」を探す →</Link>
            </p>
          </>
        ) : null}
      </div>
    </div>
  );
}

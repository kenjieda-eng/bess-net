#!/usr/bin/env tsx
/** scripts/verify-substation-name-filter.ts — 「変電所名で探す」の当て方の確かめ（ネットに出ない・数秒） */
import { normalizeSubstationQuery, substationNameMatches } from '../src/lib/substation-name-filter';

const cases: Array<[string, string, boolean]> = [
  ['黒瀬変電所', '黒瀬', true],
  ['黒瀬変電所', '黒瀬変電所', true],
  ['仙台', '仙台変電所', true],
  ['中仙台', '仙台', true],
  ['仙台', '中仙台', false],
  ['有明南', '有明　南', true],
  ['有明南', ' 有明南 ', true],
  ['ＡＢＣ変電所', 'abc', true],
  ['芸南配電塔', '芸南', true],
  ['黒瀬変電所', '', true],
  ['黒瀬変電所', '変電所', true],
  ['西仙台', '東仙台', false],
  ['名称非公開の変電所（中国電力ネットワーク・No.3）', '名称非公開', true],
];
let ng = 0;
for (const [name, q, want] of cases) {
  const got = substationNameMatches(name, q);
  if (got !== want) {
    ng++;
    console.error(`NG: name=${name} q=${q} want=${want} got=${got}`);
  }
}
if (normalizeSubstationQuery(' 黒瀬　変電所 ') !== '黒瀬') { ng++; console.error('NG: normalize'); }
if (ng) { console.error(`[substation-name-filter] NG ${ng}`); process.exit(1); }
console.log(`[substation-name-filter] ok ${cases.length + 1}`);

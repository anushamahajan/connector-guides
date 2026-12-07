import test from 'node:test';
import assert from 'node:assert/strict';
import { sentences, harvest, classify } from '../lib/extract.js';
import { scoreAll, PRESETS } from '../lib/score.js';
import { encode, decode } from '../lib/token.js';
import fs from 'node:fs';

test('extract helpers export functions', () => { assert.equal(typeof sentences, 'function'); assert.equal(typeof harvest, 'function'); assert.equal(typeof classify, 'function'); });
test('token round trip', () => { const g = { name: 'X', n: [1, 2, 'é'] }; assert.deepEqual(decode(encode(g)), g); assert.equal(decode('garbage'), null); });
test('scores: higher confidence wins a tie', () => {
  const o = { T: 1, E: 1, R: .1, C: .5, U: .5, K: .1 };
  const r = scoreAll([{ ...o, name: 'a', conf: .5 }, { ...o, name: 'b', conf: .9 }], PRESETS.fastest.w);
  assert.equal(r[0].name, 'b');
});
test('every guide has sources and an unverified list', () => {
  for (const f of fs.readdirSync('data/guides')) { const g = JSON.parse(fs.readFileSync('data/guides/' + f)); assert.ok(g.sources.length, f); assert.ok(g.unverified.length, f); }
});

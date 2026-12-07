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
import { glossParts, termsIn } from '../lib/glossary.js';
import { detectCategory, alternativesFor, knownCategory } from '../lib/category.js';
import { allGuides, normalize, cardOf } from '../lib/guides.js';
import { rowOf } from '../lib/compare.js';
import { soWhat } from '../lib/soWhat.js';
test('glossary marks each term once', () => { const p = glossParts('Unlisted apps skip review. A workspace owner installs a workspace app.'); assert.equal(p.filter(x => x.term && x.term.toLowerCase() === 'workspace').length, 1); assert.ok(termsIn('OAuth and a redirect URL').length >= 2); });
test('alternatives never include the app itself', () => { const c = knownCategory('Slack'); assert.ok(c); assert.ok(!alternativesFor(c, 'Slack').includes('Slack')); assert.ok(alternativesFor(c, 'Slack').length >= 2); assert.equal(detectCategory('a fruit'), null); });
test('cards, rows and so-what for every guide', () => {
  for (const raw of allGuides()) { const g = normalize(raw); const c = cardOf(g); assert.ok(c.category); const r = rowOf(g); assert.ok(r.cells.setup && r.cells.best); assert.ok(soWhat(g).length > 20); assert.ok(g.checked_at || g.generated_at, g.slug); if (c.priority != null) assert.ok(c.priority >= 0 && c.priority <= 100); }
});
test('hand-checked guides carry auth, faq and peers', () => { for (const s of ['slack', 'github', 'notion', 'gmail', 'linkedin']) { const g = normalize(JSON.parse(fs.readFileSync(`data/guides/${s}.json`))); assert.ok(g.auth && g.faq.length && g.peers.length && g.about && g.setup_kind, s); } });

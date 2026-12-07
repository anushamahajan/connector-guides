import fs from 'node:fs';
import path from 'node:path';
const dir = path.join(process.cwd(), 'data', 'guides');
export function allGuides() {
  return fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))
    .sort((a, b) => (a.tier === b.tier ? 0 : a.tier === 'A' ? -1 : 1) || a.name.localeCompare(b.name));
}
export function getGuide(slug) {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const f = path.join(dir, slug + '.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
}
// One shape for the page, whether the guide was hand-checked or generated.
export function normalize(g) {
  const steps = Array.isArray(g.steps) ? g.steps : g.steps ? g.steps.items.map(t => ({ text: t, source: g.steps.url })) : [];
  return {
    ...g, steps, tier: g.tier || (g.metrics && g.metrics.tier) || 'B',
    requirements: g.requirements || [],
    blockers: g.blockers || [],
    tested: (g.tested || []).map(t => typeof t === 'string' ? { what: t, result: '', date: (g.generated_at || '').slice(0, 10) } : t),
    unverified: g.unverified || [],
    evidence: g.evidence || [],
    sources: g.sources || [],
    headline: g.headline || g.summary || '',
    time_and_effort: g.time_and_effort || {},
  };
}

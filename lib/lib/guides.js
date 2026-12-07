import fs from 'node:fs';
import path from 'node:path';
import { kpisForHandChecked } from './kpis.js';
import { domainOf } from './domain.js';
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
const META = { slack: ['Team chat', 'OAuth 2.0'], github: ['Code hosting', 'OAuth 2.0'], notion: ['Docs and notes', 'OAuth 2.0'], gmail: ['Email', 'OAuth 2.0'], linkedin: ['Social network', 'OAuth 2.0'] };
const mid = a => (a ? Math.round((a[0] + a[1]) / 2) : null);
// Flat numbers used by library filters, sorting and the comparison table.
const DEMAND = { slack: 5, github: 5, gmail: 5, notion: 4, linkedin: 3, zoom: 4, linear: 3, airtable: 3 }; // my estimate of how often teams ask for it; not measured
export function cardOf(g) {
  const m = g.metrics || {};
  const wait = m.T ? m.T[1] : m.approval ? m.approval.p50 : null; // hand-checked guides may have no published wait (null)
  const level = g.difficulty?.level || 0;
  const demand = DEMAND[g.slug] ?? 3;
  const pain = level ? 0.6 * ((level - 1) / 4) + 0.4 * Math.min(wait ?? 14, 30) / 30 : null;
  const priority = pain == null ? null : Math.round(100 * (0.5 * (demand / 5) + 0.5 * (1 - pain)));
  return {
    demand, demand_known: g.slug in DEMAND, priority,
    domain: domainOf(g), slug: g.slug, name: g.name, tier: g.tier, headline: g.headline, category: g.category || 'Other', auth_type: g.auth_type || 'Unknown',
    level: g.difficulty?.level || 0, label: g.difficulty?.label || 'Unclear', review: m.review ?? null, free: m.free ?? null,
    setup: mid(m.setup_min), wait, effort: m.E ?? m.effort_h ?? null, agent: m.agent ?? null,
  };
}
export function normalize(g) {
  const steps = Array.isArray(g.steps) ? g.steps : g.steps ? (g.steps.items || [g.steps]).map(t => typeof t === 'string' ? { text: t, source: g.steps.url } : t) : [];
  const tier = g.tier || (g.metrics && g.metrics.tier) || 'B';
  return {
    ...g, steps, tier,
    category: g.category || (META[g.slug] || [])[0] || 'Other', auth_type: g.auth_type || (META[g.slug] || [])[1] || 'Unknown',
    checked_at: g.generated_at ? g.generated_at.slice(0, 10) : g.checked_at || '',
    peers: g.peers || [], about: g.about || '', setup_kind: g.setup_kind || '', verdict_why: g.verdict_why || (g.difficulty?.reasons || []).slice(0, 2).join(' '),
    kpis: g.kpis || kpisForHandChecked(g) || [],
    requirements: g.requirements || [], blockers: g.blockers || [],
    tested: (g.tested || []).map(t => typeof t === 'string' ? { what: t, result: '', date: (g.generated_at || '').slice(0, 10) } : t),
    unverified: g.unverified || [], evidence: g.evidence || [], sources: g.sources || [],
    headline: g.headline || g.summary || '', time_and_effort: g.time_and_effort || {},
    faq: g.faq || [], tools: g.tools || [], triggers: g.triggers || [], community: g.community || [],
  };
}

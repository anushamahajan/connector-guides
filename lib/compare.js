import { cardOf } from './guides.js';
import { fmtDays } from './kpis.js';
const fmtH = h => (h == null ? 'Unknown' : h < 1 ? `${Math.round(h * 60)} min` : `${h} h`);
const fmtM = m => (m == null ? 'Unknown' : m < 60 ? `${m} min` : `${Math.round(m / 6) / 10} h`);
// One row of the comparison table for a normalized guide.
export function rowOf(g, token) {
  const c = cardOf(g);
  const best = g.metrics?.approval_sub ? g.metrics.approval_sub : c.review === false || c.wait === 0
    ? 'Live the same day: no review stands in the way.'
    : c.review === true && c.wait != null ? `Live after a review, typically ${fmtDays(c.wait)}.` : c.review === true ? 'Needs a review. The wait was not published.' : 'Unclear: too little documentation was read.';
  return {
    slug: c.tier === 'A' ? c.slug : null, name: c.name, token: token || null, tier: c.tier,
    cells: {
      setup: fmtM(c.setup), wait: c.wait == null ? 'Not found' : c.wait === 0 ? 'None' : fmtDays(c.wait), cost: c.free === true ? 'Free' : c.free === false ? 'May cost' : 'Unknown',
      best, difficulty: c.level ? `${c.level} of 5 (${c.label})` : 'Unclear', review: c.review === true ? 'Yes' : c.review === false ? 'No' : 'Unclear', effort: fmtH(c.effort), agent: c.agent != null ? `${Math.round(c.agent * 100)}%` : 'n/a',
    },
    nums: { setup: c.setup, wait: c.wait, cost: c.free === true ? 0 : c.free === false ? 1 : null, difficulty: c.level || null, effort: c.effort, agent: c.agent != null ? -c.agent : null },
  };
}

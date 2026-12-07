// Pull citable sentences out of fetched pages and classify difficulty with
// transparent rules. Nothing here is "knowledge": every output carries the URL
// it came from, and anything without a source is labelled unverified.

export const CATEGORIES = {
  review: /\b(functional and security review|full functional|app review|review process|verification|verified|marketplace|submit (your|the) app|approval|approved|must be approved|security (review|assessment)|listing)\b/i,
  gate: /\b(partner program|partners? only|by invitation|invite[- ]only|request access(?! tokens?)|apply for access|contact (sales|us) (to|for) (get|request|enable|access)|not available to all|waitlist|restricted access|limited access)\b/i,
  heavy: /\b(security assessment|penetration test|pen test|CASA|annual(ly)? (re-?verification|assessment))\b/i,
  time: /(?=.*\b(review|approv|verif|assess|submi|listing|process|respon))(?=.*\b\d+\s*(?:[-\u2013]|to)?\s*\d*\s*(?:business\s+|working\s+)?(?:days?|weeks?|months?)\b)/i,
  requirements: /\b(privacy policy|terms of service|redirect (uri|url)s?|callback url|domain (ownership|verification)|demo video|screencast|logo|support (email|page|url)|homepage|app name|justify|justification|use case)\b/i,
  limits: /\b(test users?|up to \d+|minimum of \d+|unverified app|development mode|rate limit|quota|\d+ (active )?(workspaces|installs|users|apps))\b/i,
  selfserve: /\b(create (an|a|your) (oauth )?(app|application|integration)|register (an|a|your) (oauth )?(app|application)|new (oauth )?application|developer (portal|console|dashboard)|client id|client secret)\b/i,
};

export function sentences(text) {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\|[^\n]*\|/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`>#]+/g, ' ')
    .split(/(?<=[.!?])\s+|\n+/)
    .map(s => s.replace(/\s+/g, ' ').trim())
    .filter(s => s.length >= 40 && s.length <= 320);
}

export function harvest(pages) {
  const buckets = Object.fromEntries(Object.keys(CATEGORIES).map(k => [k, []]));
  const seen = new Set();
  for (const p of pages) {
    for (const s of sentences(p.text)) {
      if (!/\b(oauth|app|apps|application|scope|scopes|api|integration|developer|submit|review|token)\b/i.test(s) || /^https?:\/\/\S+$/.test(s)) continue;
      const key = s.toLowerCase().slice(0, 80);
      if (seen.has(key)) continue;
      for (const [cat, re] of Object.entries(CATEGORIES)) {
        if (re.test(s)) {
          const hits = (s.match(new RegExp(re.source, 'gi')) || []).length;
          buckets[cat].push({ text: s, url: p.url, score: hits + (cat === 'time' && /review|approv|verif/i.test(s) ? 2 : 0) });
        }
      }
      seen.add(key);
    }
  }
  for (const k of Object.keys(buckets)) {
    buckets[k] = buckets[k].sort((a, b) => b.score - a.score).slice(0, k === 'selfserve' ? 3 : 5);
  }
  return buckets;
}

const LEVELS = {
  1: ['Instant', 'Self-serve: create the app and use it, no review.'],
  2: ['Easy', 'Self-serve setup. Review, if any, is optional or light.'],
  3: ['Moderate', 'A review stands between you and real users.'],
  4: ['Hard', 'Weeks of review and/or a security assessment.'],
  5: ['Gated', 'Access is granted by the provider (partner program, invitation or sales).'],
};

// Rule-based difficulty. Returns the level plus the reasons, so a reader can
// disagree with the call instead of trusting it.
export function classify(b, nPages = 99) {
  if (nPages < 3) return { level: 0, label: 'Unclear', meaning: 'Too few documentation pages were readable to rate this. Read the sources by hand.', reasons: [`Only ${nPages} documentation page(s) could be read automatically.`] };
  const reasons = [];
  let score = 1;
  if (b.review.length) { score += 1; reasons.push('Docs mention review, verification or approval.'); }
  if (b.review.some(r => /(prior to|before)\b.{0,50}\b(publi|list|launch)|(functional|security|full)\b.{0,30}review|must (be )?(reviewed|approved)/i.test(r.text))) { score += 1; reasons.push('Docs say a review happens before publishing or listing.'); }
  if (b.time.some(t => /review|approv|verif/i.test(t.text) && /weeks?|months?/i.test(t.text))) { score += 1; reasons.push('Docs give review times in weeks or months.'); }
  if (b.review.some(r => /(prior to|before)\b.{0,50}\b(publi|list|launch)|(functional|security|full)\b.{0,30}review|must (be )?(reviewed|approved)|verification|approval/i.test(r.text)) && !b.time.length) { score += 1; reasons.push('A review exists but the docs I read give no review time, so I assume a real wait.'); }
  if (b.heavy.length) { score += 1; reasons.push('Docs mention a security assessment, audit or annual re-verification.'); }
  if (b.gate.length) { score += 1; reasons.push('Docs mention a partner program, request-access flow or invitation.'); }
  if (!b.review.length && !b.gate.length && !b.heavy.length) reasons.push('No review, partner or assessment language found in the pages read. That is absence of evidence, not proof of none.');
  const level = Math.min(5, score);
  return { level, label: LEVELS[level][0], meaning: LEVELS[level][1], reasons };
}

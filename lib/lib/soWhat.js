// A one-paragraph "so what" for someone building a connector product. Rule-based, from the guide's own numbers.
export function soWhat(g) {
  const m = g.metrics || {}; const name = g.name;
  const wait = m.T ? m.T[1] : m.approval ? m.approval.p50 : null;
  const slow = m.T ? m.T[2] : m.approval ? m.approval.p90 : null;
  const w = d => (d < 1 ? 'same day' : d < 14 ? `${d} days` : `${Math.round(d / 7)} weeks`);
  if (m.review == null) return `I could not read enough of ${name}'s docs to judge this. Treat it as unknown and read the sources by hand before you plan around it.`;
  const parts = [];
  parts.push(m.review ? `If you build a connector for ${name}, plan for a review. ${wait != null ? `The typical wait is about ${w(wait)}${slow && slow > wait ? ` and can reach ${w(slow)}` : ''}.` : 'The docs give no wait time, so ask early.'}` : `${name} can be connected without a review for ordinary use, so you can ship quickly.`);
  parts.push(m.review ? `Start the application before the build is finished, because the wait is outside your control.` : `The main cost is your own setup time, about ${m.E ?? m.effort_h ?? 'a few'} hours.`);
  if (!m.review && (g.difficulty?.level || 0) >= 3) parts.push(`Getting listed in ${name}'s public app store is a separate review with its own wait, so plan for it if your customers need the listing.`);
  if (m.assessment) parts.push('Expect a paid or time-consuming security assessment on top.');
  if (m.free === false) parts.push('A fee may apply.');
  const a = m.agent; if (a != null) parts.push(`An agent can do roughly ${Math.round(a * 100)}% of the steps. The rest (signing in, copying secrets, submitting) need a person.`);
  return parts.join(' ');
}

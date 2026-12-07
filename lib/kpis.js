// Turns a guide's numbers into the KPI cards. Every card says what it is, the value, why, and its basis.
export const BASIS = {
  docs: { label: 'Official docs', cls: 'b-docs' },
  community: { label: 'Community reports', cls: 'b-comm' },
  estimate: { label: 'My estimate', cls: 'b-est' },
  none: { label: 'Not found', cls: 'b-none' },
  test: { label: 'Live test', cls: 'b-test' },
};
const fmtMin = m => (m < 60 ? `${m} min` : `${Math.round(m / 6) / 10} h`);
export const fmtDays = d => (d < 1 ? 'same day' : d < 14 ? `${d} day${d === 1 ? '' : 's'}` : d < 60 ? `${Math.round(d / 7)} weeks` : `${Math.round(d / 30)} months`);

export function buildKpis(m) {
  const [a, b] = m.setup_min || [];
  const setup = m.setup_min ? (a === b ? fmtMin(a) : b < 60 ? `${a}\u2013${b} min` : `${fmtMin(a)}\u2013${fmtMin(b)}`) : null;
  const ap = m.approval; // {p10,p50,p90,basis,why} | null
  const conf = m.confidence;
  return [
    { id: 'setup', label: 'Setup time', value: setup || 'Unknown', sub: 'Your time to create the app and OAuth flow', tone: 'blue', basis: 'estimate', why: m.setup_why || 'Estimated from the number of setup steps found. No real app was created to time it.' },
    { id: 'wait', label: 'Approval wait', value: ap ? (ap.p90 === 0 ? 'None' : `${fmtDays(ap.p50)} typical`) : 'Not found', sub: m.approval_sub || (ap ? (ap.p90 ? `up to ${fmtDays(ap.p90)} in the slow case` : 'No review before real users') : 'No review time in sources read'), tone: ap ? (ap.p90 > 14 ? 'red' : ap.p90 > 3 ? 'amber' : 'green') : 'grey', basis: ap ? ap.basis : 'none', why: ap?.why || m.approval_why || 'Searched the provider docs and community posts and found no review time.' },
    { id: 'effort', label: 'Your total effort', value: m.effort_h != null ? (m.effort_h < 1 ? `${Math.round(m.effort_h * 60)} min` : `${m.effort_h} h`) : 'Unknown', sub: 'Hands-on time incl. policy pages, forms and review prep', tone: m.effort_h > 6 ? 'red' : m.effort_h > 1.5 ? 'amber' : 'green', basis: 'estimate', why: m.effort_why || 'Sum of the tasks found. See How it works for the formula.' },
    { id: 'diff', label: 'Difficulty', value: `${m.level ? m.level + ' of 5' : 'Unclear'}`, sub: m.level_label || '', tone: m.level >= 4 ? 'red' : m.level === 3 ? 'amber' : m.level ? 'green' : 'grey', basis: 'estimate', why: 'Rule-based score from what the docs say about review, gating and assessments.' },
    { id: 'review', label: 'Review needed', value: m.review === true ? 'Yes' : m.review === false ? 'No' : 'Unclear', sub: m.review_sub || '', tone: m.review === true ? 'amber' : m.review === false ? 'green' : 'grey', basis: m.review === null ? 'none' : 'docs', why: m.review_why || '' },
    { id: 'cost', label: 'Cost', value: m.free === true ? 'Free' : m.free === false ? 'May cost' : 'Unknown', sub: m.cost_sub || '', tone: m.free === true ? 'green' : m.free === false ? 'amber' : 'grey', basis: m.free == null ? 'none' : 'docs', why: m.cost_why || '' },
    { id: 'agent', label: 'Agent can do', value: m.agent != null ? `${Math.round(m.agent * 100)}%` : 'n/a', sub: 'Share of the setup tasks an agent can handle', tone: 'violet', basis: 'estimate', why: 'Counted from the task list below: which tasks an agent can do and which need you (sign-in, submit, pay).' },
    { id: 'conf', label: 'Confidence', value: conf?.label || 'Low', sub: conf?.sub || '', tone: conf?.label === 'High' ? 'green' : conf?.label === 'Medium' ? 'amber' : 'red', basis: 'estimate', why: conf?.why || 'Based on how many official pages and community reports were found.' },
  ];
}

export function kpisForHandChecked(g) {
  const m = g.metrics;
  if (!m) return null;
  const T = m.T;
  return buildKpis({
    setup_min: m.setup_min, effort_h: m.E, level: g.difficulty.level, level_label: g.difficulty.label,
    approval_sub: m.approval_sub, approval_why: m.approval_why,
    approval: !T ? null : { p10: T[0], p50: T[1], p90: T[2], basis: 'estimate', why: (g.time_and_effort.approval || '') + ' The typical and slow-case numbers are my estimates.' },
    review: m.review, review_sub: m.review ? (m.assessment ? 'plus a security assessment' : 'before wide use') : 'for the self-serve route',
    review_why: g.time_and_effort.approval || '',
    free: m.free, cost_sub: m.free ? 'No fee found in the docs' : 'A paid assessment or fee may apply',
    agent: m.agent,
    confidence: { label: 'Medium', sub: 'Read by hand against docs', why: g.difficulty.confidence },
  });
}

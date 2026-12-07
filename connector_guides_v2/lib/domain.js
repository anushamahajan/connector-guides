// The provider site used for its logo. A few hand-checked guides point at a docs page, so they are fixed here.
const DOMAIN_FIX = { gmail: 'mail.google.com', linear: 'linear.app', zoom: 'zoom.us', notion: 'notion.so', linkedin: 'linkedin.com' };
export const domainOf = g => { if (DOMAIN_FIX[g.slug]) return DOMAIN_FIX[g.slug]; try { return new URL(g.website).hostname.replace(/^www\./, ''); } catch { return null; } };

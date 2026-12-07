// Live web lookups the generator uses. Keyless by default (Wikipedia/Wikidata, Stack Exchange,
// Hacker News, GitHub). If BRAVE_API_KEY or TAVILY_API_KEY is set, a real web search is added.
import { getText, registrable } from './http.js';

const J = async (url, opts = {}) => {
  for (let i = 0; i < 3; i++) { // two retries: public APIs rate-limit now and then
    const r = await getText(url, { timeoutMs: 9000, accept: 'application/json' });
    if (r.ok) { try { return JSON.parse(r.raw); } catch { return null; } }
    await new Promise(res => setTimeout(res, 900 * (i + 1)));
  }
  return null;
};
export async function wikiSummary(title) {
  const j = await J(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`);
  return j?.extract ? { text: j.extract, url: j.content_urls?.desktop?.page } : null;
}

// Name -> official website, via Wikipedia + Wikidata (property P856).
const siteCache = new Map();
export async function resolveOfficialSite(name) {
  if (siteCache.has(name)) return siteCache.get(name);
  const r = await resolveOfficialSite0(name); if (r) siteCache.set(name, r); return r;
}
async function resolveOfficialSite0(name) {
  const hits = [];
  for (const q of [`${name} software company`, name]) { // plain names are often ambiguous, so try a company-flavoured query first
    const s = await J(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=3&format=json&origin=*`);
    for (const h of s?.query?.search || []) if (!hits.some(x => x.title === h.title)) hits.push(h);
  }
  for (const hit of hits) {
    const p = await J(`https://en.wikipedia.org/w/api.php?action=query&prop=pageprops&titles=${encodeURIComponent(hit.title)}&ppprop=wikibase_item&format=json&origin=*`);
    const qid = Object.values(p?.query?.pages || {})[0]?.pageprops?.wikibase_item;
    if (!qid) continue;
    const w = await J(`https://www.wikidata.org/wiki/Special:EntityData/${qid}.json`);
    const url = w?.entities?.[qid]?.claims?.P856?.[0]?.mainsnak?.datavalue?.value;
    if (url) return { title: hit.title, url, domain: registrable(new URL(url).hostname), via: `https://en.wikipedia.org/wiki/${encodeURIComponent(hit.title.replace(/ /g, '_'))}` };
  }
  return null;
}

// Optional real web search.
export async function searchWeb(query, n = 8) {
  if (process.env.BRAVE_API_KEY) {
    const r = await fetch(`https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=${n}`, { headers: { 'X-Subscription-Token': process.env.BRAVE_API_KEY, accept: 'application/json' } }).catch(() => null);
    if (r?.ok) { const j = await r.json(); return (j.web?.results || []).map(x => ({ url: x.url, title: x.title, snippet: x.description })); }
  }
  if (process.env.TAVILY_API_KEY) {
    const r = await fetch('https://api.tavily.com/search', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.TAVILY_API_KEY}` }, body: JSON.stringify({ query, max_results: n }) }).catch(() => null);
    if (r?.ok) { const j = await r.json(); return (j.results || []).map(x => ({ url: x.url, title: x.title, snippet: x.content })); }
  }
  return null; // no search key set
}

const strip = h => (h || '').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// Community reports. Each item: {where, title, url, text?}
export async function stackOverflow(name) {
  const q = encodeURIComponent(`${name} oauth app verification review approval`);
  const j = await J(`https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance&q=${q}&site=stackoverflow&pagesize=12&filter=default`);
  const first = name.toLowerCase().split(/\s+/)[0];
  return (j?.items || []).filter(i => i.title.toLowerCase().includes(first) || (i.tags || []).some(t => t.includes(first)))
    .slice(0, 5).map(i => ({ where: 'Stack Overflow', title: strip(i.title), url: i.link, answered: i.is_answered, score: i.score, date: new Date(i.creation_date * 1000).toISOString().slice(0, 10) }));
}
export async function hackerNews(name) {
  const j = await J(`https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(name + ' oauth app review')}&tags=comment&hitsPerPage=15`);
  const re = /\b(review|approv|verif|reject|weeks?|days?|months?|wait|denied)\b/i;
  const first = name.toLowerCase().split(/\s+/)[0];
  const out = [];
  for (const h of j?.hits || []) {
    const t = strip(h.comment_text || '');
    if (!t.toLowerCase().includes(first) || !/oauth|app/i.test(t)) continue;
    const sent = t.split(/(?<=[.!?])\s+/).find(s => re.test(s) && s.length > 40 && s.length < 300);
    if (sent) out.push({ where: 'Hacker News', title: sent, url: `https://news.ycombinator.com/item?id=${h.objectID}`, date: (h.created_at || '').slice(0, 10) });
  }
  return out.slice(0, 3);
}
export async function githubIssues(name) {
  const j = await J(`https://api.github.com/search/issues?q=${encodeURIComponent(`${name} oauth app review approval in:title,body`)}&per_page=6&sort=reactions`);
  const first = name.toLowerCase().split(/\s+/)[0];
  return (j?.items || []).filter(i => i.title.toLowerCase().includes(first) && /oauth|review|verif|approv|scope/i.test(i.title)).slice(0, 3)
    .map(i => ({ where: 'GitHub issues', title: strip(i.title), url: i.html_url, date: (i.created_at || '').slice(0, 10) }));
}
export async function community(name) {
  const [a, b, c] = await Promise.all([stackOverflow(name).catch(() => []), hackerNews(name).catch(() => []), githubIssues(name).catch(() => [])]);
  return [...a, ...b, ...c];
}

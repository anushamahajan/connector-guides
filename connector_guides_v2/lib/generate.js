import { getText, htmlToText, extractLinks, registrable } from './http.js';
import { harvest, classify } from './extract.js';
import { probeAuthorize } from './probe.js';
import { llmRefine } from './llm.js';
import { sentences } from './extract.js';

const INTEREST = /oauth|auth|review|verif|marketplace|partner|approval|register|publish|distribut|app-?directory|getting-?started|developer|security/i;
const slugify = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function parseInput(input) {
  const s = input.trim();
  const m = s.match(/^(?:https?:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,})(?:[/:?#]|$)/i);
  if (m && /\./.test(s) && !/\s/.test(s)) return { name: registrable(m[1]).split('.')[0], domain: registrable(m[1].toLowerCase()), givenDomain: true };
  return { name: s, domain: null, givenDomain: false };
}

import { resolveOfficialSite, searchWeb, community, wikiSummary } from './web.js';
import { detectCategory, knownCategory, alternativesFor } from './category.js';
import { authDetails, toolsAndTriggers, faqFrom } from './enrich.js';
import { buildKpis } from './kpis.js';

const NUM = '(\\d+)\\s*(?:-|\u2013|to)?\\s*(\\d+)?\\s*(?:business\\s+|working\\s+)?(days?|weeks?|months?)';
function durationsDays(text) {
  const out = [];
  for (const m of text.matchAll(new RegExp(NUM, 'gi'))) {
    const a = +m[1], b = m[2] ? +m[2] : a, u = m[3].toLowerCase();
    const k = u.startsWith('day') ? 1 : u.startsWith('week') ? 7 : 30;
    const biz = /business|working/i.test(m[0]) && k === 1 ? 1.4 : 1;
    if (b < 1000) out.push({ lo: Math.round(a * k * biz), hi: Math.round(b * k * biz) });
  }
  return out;
}

function productWords(name, domain) {
  const brand = (domain || '').split('.')[0].toLowerCase();
  const toks = name.toLowerCase().split(/\s+/).filter(Boolean);
  const rest = toks.filter(t => t !== brand);
  return { brand, product: rest.length ? rest.join('-') : toks.join('-'), all: toks };
}

export async function generate(input, { onProgress = () => {}, domain: hintDomain, docsUrls = [] } = {}) {
  const started = Date.now();
  const log = (stage, msg) => onProgress({ stage, msg, t: Math.round((Date.now() - started) / 100) / 10 });
  const inp = parseInput(input);
  if (hintDomain && !inp.domain) inp.domain = hintDomain;
  const name = inp.givenDomain ? inp.name.charAt(0).toUpperCase() + inp.name.slice(1) : inp.name.trim();

  // 1. Who is this app, and where do its developer docs live?
  let site = null;
  if (!inp.domain) {
    log('resolve', `Looking up "${name}" on Wikipedia and Wikidata to find the official website`);
    site = await resolveOfficialSite(name);
    log('resolve', site ? `Official site: ${site.url} (via ${site.via})` : 'Not found on Wikipedia. Trying domain guesses');
  }
  let domain = inp.domain || site?.domain || null;
  if (!domain) {
    const s = slugify(name).replace(/-/g, '');
    for (const d of [`${s}.com`, `${s}.app`, `${s}.io`, `${s}.dev`, `get${s}.com`, `${s}.so`, `${s}.co`]) {
      const r = await getText(`https://${d}/`, { timeoutMs: 6000 });
      if (r.ok && htmlToText(r.raw).toLowerCase().includes(name.toLowerCase())) { domain = d; break; }
    }
  }
  if (!domain) return { error: 'Could not find the app website. Submit its URL instead of a name.', name };
  let altDomain = null;
  const home = await getText(`https://${domain}/`, { timeoutMs: 8000 });
  if (home.ok) { try { const d2 = registrable(new URL(home.finalUrl).hostname); if (d2 !== domain) { log('resolve', `${domain} redirects to ${d2}`); altDomain = domain; domain = d2; } } catch {} }
  log('resolve', `Using ${domain} as the provider site`);
  const sum = site ? await wikiSummary(site.title) : (await resolveOfficialSite(name).then(x => x && wikiSummary(x.title)).catch(() => null));
  const { brand, product } = productWords(name, domain);

  // 2. Official docs, community reports and (if a key is set) web search, all at once.
  log('research', 'Reading the provider developer docs and searching community sources in parallel');
  const communityP = community(name);
  const familyP = product !== brand && name.toLowerCase().includes(brand) ? community(brand) : Promise.resolve([]);
  const searchP = searchWeb(`${name} OAuth app review verification process developer`, 8);

  const slug0 = slugify(name).replace(/-/g, '');
  const sib = ['us', 'io', 'co', 'app', 'net'].map(t => `${slug0}.${t}`); // the docs are sometimes on a sibling domain, e.g. zoom.com vs zoom.us
  const allowed = new Set([domain, altDomain, `${slug0}.dev`, `${slug0}.com`, ...sib].filter(Boolean));
  const docsLike = u => { try { const h = new URL(u); return /^(docs|developers?|api|apidocs|support|help)\./.test(h.hostname) || /\/(docs|developers?|api|oauth|marketplace|partners?|apps?|app-directory|workspace|identity|support|help)(\/|$|-)/i.test(h.pathname) || /\.dev$/.test(registrable(h.hostname)); } catch { return false; } };
  const dev = [`developers.${domain}`, `developer.${domain}`, `docs.${domain}`, `api.${domain}`, domain];
  const prodPaths = product !== brand ? [product, `workspace/${product}`, `docs/${product}`, `${product}/api`, `${product}/docs`] : [];
  const seeds = [
    ...(altDomain ? [`https://developers.${altDomain}/`, `https://docs.${altDomain}/`, `https://developers.${altDomain}/llms.txt`] : []),
    ...dev.map(h => `https://${h}/`),
    ...dev.flatMap(h => prodPaths.map(p => `https://${h}/${p}`)),
    `https://${domain}/developers`, `https://${domain}/docs`, `https://${domain}/api`, `https://${domain}/developers/oauth`,
    ...sib.flatMap(d => [`https://developers.${d}/`, `https://docs.${d}/`]),
    `https://${slug0}.dev/`, `https://docs.${slug0}.dev/`, `https://developers.${slug0}.com/`,
    `https://docs.${domain}/llms.txt`, `https://developers.${domain}/llms.txt`,
  ];
  seeds.push(...docsUrls);
  const searchRes = await searchP;
  for (const r of searchRes || []) seeds.push(r.url);
  log('crawl', `Fetching ${seeds.length} likely entry points${searchRes ? ` (including ${searchRes.length} web search results)` : ''}`);
  const seedRes = (await Promise.all(seeds.map(async u => ({ u, r: await getText(u, { timeoutMs: 9000 }) })))).filter(x => x.r.ok);
  log('crawl', `${seedRes.length} entry points responded`);

  const seen = new Set(seedRes.map(x => x.r.finalUrl));
  const cand = new Map();
  for (const { r } of seedRes) {
    for (const l of extractLinks(r.raw, r.finalUrl)) {
      let h; try { h = new URL(l.url); } catch { continue; }
      const devLink = /^(developers?|api|docs|documentation|developer docs|api reference)$/i.test(l.text.trim()); if (devLink) allowed.add(registrable(h.hostname));
      if ((!allowed.has(registrable(h.hostname)) && !devLink) || seen.has(l.url) || /\.(png|jpg|svg|css|js|zip)$/i.test(h.pathname)) continue;
      const hay = `${h.pathname} ${l.text}`;
      const score = (hay.match(new RegExp(INTEREST.source, 'gi')) || []).length + (/oauth/i.test(hay) ? 3 : 0) + (/review|verif|approval|marketplace|partner|consent/i.test(hay) ? 2 : 0) + (product !== brand && hay.toLowerCase().includes(product) ? 2 : 0);
      if (score > 0) cand.set(l.url, Math.max(cand.get(l.url) || 0, score));
    }
  }
  const top = [...cand.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([u]) => u);
  log('crawl', `Reading ${top.length} linked pages that look like OAuth, review or partner docs`);
  const more = await Promise.all(top.map(async u => ({ u, r: await getText(u, { timeoutMs: 12000 }) })));
  const wave1 = more.filter(x => x.r.ok).map(x => x.r);
  const seen2 = new Set([...seen, ...top]);
  const hop2 = new Map();
  for (const r of [...wave1, ...seedRes.map(x => x.r)]) {
    for (const l of extractLinks(r.raw, r.finalUrl)) {
      let h; try { h = new URL(l.url); } catch { continue; }
      if (!allowed.has(registrable(h.hostname)) || seen2.has(l.url) || !docsLike(l.url)) continue;
      const hay = `${h.pathname} ${l.text}`;
      const sc = (hay.match(/review|verif|approv|marketplace|publish|submit|distribut|partner|security|directory|guidelines|requirements|consent|scopes|restricted|sensitive|user data policy|production/gi) || []).length;
      const supp = /^(support|help)\./.test(h.hostname) && /oauth|auth|consent|scope/i.test(r.finalUrl) ? 1 : 0;
      if (sc + supp > 0) hop2.set(l.url, Math.max(hop2.get(l.url) || 0, sc + supp + (/oauth/i.test(hay) ? 1 : 0)));
    }
  }
  const top2 = [...hop2.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([u]) => u);
  log('crawl', `Second hop: ${top2.length} pages about review, publishing or partners`);
  const more2 = await Promise.all(top2.map(async u => ({ u, r: await getText(u, { timeoutMs: 12000 }) })));
  const all = [...seedRes.map(x => x.r), ...wave1, ...more2.filter(x => x.r.ok).map(x => x.r)];
  const uniq = [...new Map(all.map(r => [r.finalUrl, r])).values()];
  const pages = uniq.map(r => ({ url: r.finalUrl, text: htmlToText(r.raw), raw: r.raw })).filter(p => /oauth|authoriz/i.test(p.text) && (docsLike(p.url) || allowed.has(registrable(new URL(p.url).hostname))));
  log('extract', `${pages.length} official pages mention OAuth. Pulling citable sentences`);
  const buckets = harvest(pages);

  const [com, fam] = await Promise.all([communityP, familyP]);
  log('community', `${com.length} community posts about ${name}${fam.length ? `, ${fam.length} about ${brand}'s OAuth program in general` : ''}`);

  // authorize endpoint from the docs themselves
  let authUrl = null;
  for (const p of pages) {
    const txt = p.raw + ' ' + p.text;
    const m = txt.match(/https:\/\/[a-z0-9.-]+\/[a-z0-9_\/.-]*(?:oauth2?|auth)[a-z0-9_\/.-]*authori[sz]e[a-z0-9_\/.-]*/i) || txt.match(/https:\/\/[a-z0-9.-]+\/[a-z0-9_\/.-]*authori[sz]e\b[a-z0-9_\/.-]*/i);
    if (m) { authUrl = m[0].replace(/[.,;)]+$/, ''); break; }
  }
  let probe = null;
  if (authUrl) { log('probe', `Probing ${authUrl} with a fake client id (no credentials)`); probe = await probeAuthorize(authUrl); }
  else log('probe', 'No authorize URL found in the docs read. Skipping probe.');

  // 3. Turn evidence into numbers, showing how each was derived.
  const cls = classify(buckets, pages.length);
  const reviewSent = [...buckets.review, ...buckets.gate, ...buckets.heavy];
  const reviewYes = reviewSent.some(r => /(prior to|before)\b.{0,50}\b(publi|list|launch)|(functional|security|full)\b.{0,30}review|must (be )?(reviewed|approved)|verification|approval/i.test(r.text));
  const reviewKnown = pages.length >= 3;
  const dur = buckets.time.filter(t => /review|approv|verif|assess|submi/i.test(t.text)).map(t => ({ t, d: durationsDays(t.text) })).filter(x => x.d.length);
  let approval = null;
  if (dur.length) {
    const his = dur.flatMap(x => x.d.map(d => d.hi)), los = dur.flatMap(x => x.d.map(d => d.lo));
    const p90 = Math.max(...his), p10 = Math.min(...los);
    approval = { p10, p50: Math.round(Math.sqrt(Math.max(p10, 1) * p90)), p90, basis: 'docs', why: `Docs say: "${dur[0].t.text.slice(0, 160)}". Typical is the midpoint of the range found, a guess, since docs rarely give an average.` };
  } else if (reviewYes) {
    const wait = com.concat(fam).map(c => ({ c, d: durationsDays(c.title) })).find(x => x.d.length);
    if (wait) approval = { p10: wait.d[0].lo, p50: Math.round((wait.d[0].lo + wait.d[0].hi) / 2), p90: wait.d[0].hi, basis: 'community', why: `A community post says: "${wait.c.title.slice(0, 140)}" (${wait.c.where}). One report, so low confidence.` };
  } else if (reviewKnown) {
    approval = { p10: 0, p50: 0, p90: 0, basis: 'none', why: 'No review process found in the pages read. This is absence of evidence, not proof there is none.' };
  }
  const tasks = [
    { t: 'Read the provider docs and re-check them before you submit', who: 'agent', w: 1 },
    { t: 'Sign in to the developer account (identity, terms, MFA)', who: 'you', w: 1 },
    { t: 'Create the app and copy the client ID and secret', who: 'you', w: 1 },
    { t: 'Draft the app name, description, redirect URIs and scope list', who: 'agent', w: 1 },
    { t: 'Probe the public authorize endpoint to confirm it is live', who: 'agent', w: 0.5 },
  ];
  const needs = re => buckets.requirements.some(r => re.test(r.text));
  let effort = 0.5, effortWhy = ['0.5 h to create the app'];
  const addE = (h, why, cond) => { if (cond) { effort += h; effortWhy.push(`${h} h ${why}`); } };
  const policy = needs(/privacy policy|terms of service|homepage|support/i), video = needs(/demo video|screencast/i), domainV = needs(/domain/i);
  addE(1, 'for a privacy policy, terms and support page', policy);
  addE(1.5, 'for a demo video', video);
  addE(1, 'for domain verification', domainV);
  addE(1, 'for the review form and replying to reviewers', reviewYes);
  addE(4, 'for a security assessment', buckets.heavy.length > 0);
  if (policy) tasks.push({ t: 'Host a public privacy policy and support page on your domain', who: 'you', w: 1 }, { t: 'Draft the privacy policy and support page text', who: 'agent', w: 1 });
  if (video) tasks.push({ t: 'Record the demo video the reviewer asks for', who: 'you', w: 1 });
  if (reviewYes) tasks.push({ t: 'Submit the app for review and answer reviewer email', who: 'you', w: 1 }, { t: 'Track review status and draft replies to reviewer questions', who: 'agent', w: 1 });
  const agentShare = Math.round(tasks.filter(t => t.who === 'agent').reduce((s, t) => s + t.w, 0) / tasks.reduce((s, t) => s + t.w, 0) * 100) / 100;
  const setupMin = reviewYes ? [40, 90] : [20, 45];
  const costHit = pages.flatMap(p => sentences(p.text)).find(s => /\b(fee|fees|\$\s?\d|paid|pricing|charge)\b/i.test(s) && /\b(review|assessment|verif|listing|app|developer)\b/i.test(s));
  const nOff = pages.length, nCom = com.length + fam.length;
  const confLabel = nOff >= 6 && (nCom >= 1 || probe) ? 'High' : nOff >= 3 ? 'Medium' : 'Low';
  const metrics = {
    setup_min: setupMin, setup_why: 'Rule: 20 to 45 minutes to register an app and the OAuth flow, 40 to 90 if a review form is involved. A guess, nobody timed it.',
    effort_h: Math.round(effort * 10) / 10, effort_why: effortWhy.join(' + ') + '. Each part is added only if the docs mention it.',
    level: cls.level, level_label: cls.label, approval,
    review: reviewKnown ? !!reviewYes : null, review_sub: reviewYes ? 'Docs mention review before wide use' : reviewKnown ? 'None found in the docs read' : 'Too few pages read',
    review_why: reviewSent[0] ? `Docs: "${reviewSent[0].text.slice(0, 160)}"` : 'No review language in the pages read.',
    free: costHit ? false : reviewKnown ? true : null, cost_sub: costHit ? 'Docs mention a fee or paid step' : reviewKnown ? 'No fee found in the docs read' : '',
    cost_why: costHit ? `Docs: "${costHit.slice(0, 160)}"` : 'Searched the pages read for fees. Found none.',
    agent: agentShare,
    confidence: { label: confLabel, sub: `${nOff} official pages, ${nCom} community posts`, why: 'High: 6 or more official pages and at least one community post or live test. Medium: 3 or more official pages. Low: fewer.' },
  };
  cls.confidence = `${confLabel.toLowerCase()}: ${nOff} official page(s) and ${nCom} community post(s) read automatically, not checked by hand`;
  const kpis = buildKpis(metrics);
  const auth = authDetails(pages, buckets);
  const { tools, triggers } = toolsAndTriggers(pages);
  log('extract', `Auth: ${auth.type}, ${auth.scopes.length} scope names, ${tools.length} actions, ${triggers.length} triggers found`);

  // steps: first numbered list in an official page that is about creating an app
  let steps = [];
  for (const p of pages.sort((a, b) => (/oauth|app/i.test(b.url) ? 1 : 0) - (/oauth|app/i.test(a.url) ? 1 : 0))) {
    const items = [...p.text.matchAll(/^\s*\d+[.)]\s+(.{25,260})$/gm)].map(m => m[1].replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').trim());
    if (items.length >= 3 && /app|oauth|client|consent|credential|redirect/i.test(items.join(' '))) { steps = items.slice(0, 9).map(t => ({ text: t, source: p.url })); break; }
  }
  if (!steps.length) steps = buckets.selfserve.map(s => ({ text: s.text, source: s.url }));

  const evidence = [];
  for (const cat of ['review', 'gate', 'heavy', 'time', 'requirements', 'limits']) for (const e of buckets[cat].slice(0, cat === 'review' ? 3 : 2)) evidence.push({ topic: cat, quote: e.text, url: e.url, status: 'source-quoted' });
  const sources = [...new Set(pages.map(p => p.url))].slice(0, 15);
  const notFound = [];
  if (!approval || approval.basis === 'none') notFound.push('How long approval takes. The provider docs I read and the community posts I found give no review time, so the approval wait on this page is unknown. It does not mean there is no wait.');
  if (!steps.length) notFound.push('The exact setup steps. I could not find a numbered list of steps for creating an app in the pages I read, so no steps are shown. Open the official pages under Sources for the real procedure.');
  if (!com.length) notFound.push('What developers say about getting approved. I searched Stack Overflow, Hacker News and GitHub issues and found no posts about this app, so there is no real-world feedback behind the numbers here.');
  if (!probe) notFound.push('Whether the login endpoint is live. I found no authorize address (the web address where users approve access) in the docs, so I could not send the harmless test request I do for other apps.');
  notFound.push('Exact screens and button names in the provider console. This guide is built by reading documentation text, not by logging in and clicking through the console, so screens may be named differently.');
  if (!process.env.BRAVE_API_KEY && !process.env.TAVILY_API_KEY) notFound.push('Pages outside the provider docs. A general web search was not run because no search key is set on this server, so blog posts and forum threads beyond Stack Overflow, Hacker News and GitHub issues were not read.');

  const cat = detectCategory(`${sum?.text || ''} ${home.ok ? htmlToText(home.raw).slice(0, 600) : ''}`) || knownCategory(name);
  const aboutText = sum?.text ? sum.text.split(/(?<=[.!?])\s+/).slice(0, 2).join(' ') : (home.ok ? (home.raw.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)/i) || [])[1] || '' : '');
  const reviewWord = reviewYes ? `The docs mention a review${approval?.p90 ? ` that can take up to ${approval.p90 >= 14 ? Math.round(approval.p90 / 7) + ' weeks' : approval.p90 + ' days'}` : ''}.` : reviewKnown ? 'I found no review step in the docs I read.' : 'I could not read enough of the docs to tell if there is a review.';
  const setupKind = `You register an app in ${name}'s developer console, choose the permissions it needs, and connect it through a login and consent screen (${auth.type.split(' (')[0]}). ${reviewWord}`;
  const verdictWhy = cls.reasons.slice(0, 2).join(' ');
  const faq = faqFrom(null, { name, approval, reviewSent, buckets, scopes: auth.scopes, costHit, steps, community: [...com, ...fam] });
  const guide = {
    slug: slugify(name), name, website: `https://${domain}`, generated: true, tier: 'B',
    about: aboutText, about_source: sum?.url, setup_kind: setupKind, verdict_why: verdictWhy,
    category: cat?.id || 'Other', auth_type: auth.type.startsWith('OAuth') ? 'OAuth 2.0' : auth.type.startsWith('API') ? 'API key' : 'Unknown',
    peers: alternativesFor(cat, name), auth, tools, triggers, faq,
    actions_note: tools.length || triggers.length ? 'Actions and triggers were picked out of the docs pages automatically. The meaning lines are rule-based wording, not written by hand. Not a complete list.' : 'No actions or triggers were found in the pages read.',
    generated_at: new Date().toISOString(), took_seconds: Math.round((Date.now() - started) / 100) / 10,
    resolved: site ? { via: site.via, url: site.url } : null,
    difficulty: { ...cls, reasons: cls.reasons },
    headline: `${cls.label}. ${verdictWhy}`,
    metrics, kpis, tasks,
    time_and_effort: {
      setup: `${setupMin[0]} to ${setupMin[1]} minutes (my estimate).`,
      approval: approval ? approval.why : 'No review time found in the sources read.',
      effort: `${metrics.effort_h} hours in total: ${effortWhy.join(' + ')}.`,
    },
    steps, evidence, probe, sources,
    community: [...com.map(c => ({ ...c, scope: 'this app' })), ...fam.map(c => ({ ...c, scope: `${brand} OAuth in general` }))],
    agent_can: tasks.filter(t => t.who === 'agent').map(t => t.t),
    you_do: tasks.filter(t => t.who === 'you').map(t => t.t),
    tested: probe ? [{ what: `Authorize endpoint ${probe.probed} with a made-up client id`, result: `${probe.result} (HTTP ${probe.http}). ${probe.meaning || ''}`, date: new Date().toISOString().slice(0, 10) }] : [],
    unverified: notFound,
  };
  if (process.env.LLM_API_KEY) { log('synthesize', 'Asking the LLM to draft a plain-language summary from the quoted evidence'); guide.llm_summary = await llmRefine(guide, pages); }
  log('done', `Guide ready: ${cls.label}. ${nOff} official pages, ${nCom} community posts, ${evidence.length} quoted claims`);
  return guide;
}

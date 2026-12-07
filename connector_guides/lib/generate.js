import { getText, htmlToText, extractLinks, registrable } from './http.js';
import { harvest, classify } from './extract.js';
import { probeAuthorize } from './probe.js';
import { llmRefine } from './llm.js';

const INTEREST = /oauth|auth|review|verif|marketplace|partner|approval|register|publish|distribut|app-?directory|getting-?started|developer|security/i;
const slugify = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function parseInput(input) {
  const s = input.trim();
  const m = s.match(/^(?:https?:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,})(?:[/:?#]|$)/i);
  if (m && /\./.test(s) && !/\s/.test(s)) return { name: registrable(m[1]).split('.')[0], domain: registrable(m[1].toLowerCase()), givenDomain: true };
  return { name: s, domain: null, givenDomain: false };
}

async function composioToolkit(name) {
  const base = slugify(name);
  for (const slug of [base.replace(/-/g, '_'), base.replace(/-/g, ''), base]) {
    const url = `https://docs.composio.dev/toolkits/${slug}.md`;
    const r = await getText(url);
    if (r.ok && /Composio-managed OAuth available\?/.test(r.raw)) {
      const raw = r.raw;
      const get = re => (raw.match(re) || [])[1]?.trim();
      const sec = raw.match(/###\s*How do I set up custom OAuth credentials[\s\S]*?(?=\n###\s*Create the auth config|\n###\s*[A-Z][^\n]*Composio|\n## )/i);
      const stepsText = sec ? sec[0] : '';
      const steps = [...stepsText.matchAll(/^\s*\d+\.\s+(.+)$/gm)].map(m => m[1].replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').trim()).filter(Boolean);
      return {
        url: url.replace(/\.md$/, ''),
        category: get(/\*\*Category:\*\*\s*([^\n]+)/),
        auth: get(/\*\*Auth:\*\*\s*([^\n]+)/),
        managed: get(/\*\*Composio-managed OAuth available\?\*\*\s*([^\n]+)/),
        intro: raw.split('\n').find(l => l.length > 60 && !l.startsWith('-') && !l.startsWith('#') && !l.includes(':')),
        customSteps: steps.slice(0, 8),
        links: extractLinks(raw, url).map(l => l.url),
      };
    }
  }
  return null;
}

async function guessDomain(name, composio) {
  if (composio) {
    for (const l of composio.links) {
      try {
        const h = new URL(l).hostname;
        if (!/composio|github\.com|x\.com|twitter|linkedin|youtube|google\.com\/search/.test(h) && registrable(h).startsWith(slugify(name).replace(/-/g, '').slice(0, 4))) return registrable(h);
      } catch {}
    }
  }
  const s = slugify(name).replace(/-/g, '');
  for (const d of [`${s}.com`, `${s}.app`, `${s}.io`, `${s}.dev`, `get${s}.com`, `${s}.so`, `${s}.co`]) {
    const r = await getText(`https://${d}/`, { timeoutMs: 8000 });
    if (r.ok && htmlToText(r.raw).toLowerCase().includes(name.toLowerCase())) return d;
  }
  return null;
}

export async function generate(input, { onProgress = () => {} } = {}) {
  const started = Date.now();
  const log = (stage, msg) => onProgress({ stage, msg, t: Math.round((Date.now() - started) / 100) / 10 });
  const inp = parseInput(input);
  const name = inp.givenDomain ? inp.name.charAt(0).toUpperCase() + inp.name.slice(1) : inp.name.trim();

  log('resolve', `Looking for "${name}" in Composio's toolkit docs`);
  const composio = await composioToolkit(name);
  log('resolve', composio ? `Found Composio toolkit page (managed OAuth: ${composio.managed})` : 'No Composio toolkit page found');

  let altDomain = null;
  let domain = inp.domain || await guessDomain(name, composio);
  if (domain) { const home = await getText(`https://${domain}/`, { timeoutMs: 8000 }); if (home.ok) { try { const d2 = registrable(new URL(home.finalUrl).hostname); if (d2 !== domain) { log('resolve', `${domain} redirects to ${d2}`); altDomain = domain; domain = d2; } } catch {} } }
  if (!domain) {
    log('resolve', 'Could not resolve a website. Ask for the URL.');
    return { error: 'Could not find the app website. Submit its URL instead of a name.', name };
  }
  log('resolve', `Using ${domain} as the provider site`);

  const slug0 = slugify(name).replace(/-/g, '');
  const allowed = new Set([domain, altDomain, `${slug0}.dev`, `${slug0}.com`].filter(Boolean));
  const docsLike = u => { try { const h = new URL(u); return /^(docs|developers?|api|apidocs)\./.test(h.hostname) || /\/(docs|developers?|api|oauth|marketplace|partners?|apps?|app-directory)(\/|$|-)/i.test(h.pathname) || /\.dev$/.test(registrable(h.hostname)); } catch { return false; } };
  const alt = altDomain ? [`https://developers.${altDomain}/`, `https://docs.${altDomain}/`, `https://developer.${altDomain}/`, `https://${altDomain}/docs`, `https://developers.${altDomain}/llms.txt`, `https://docs.${altDomain}/llms.txt`] : [];
  const seeds = [...alt, `https://${domain}/`, `https://developers.${domain}/`, `https://developer.${domain}/`, `https://docs.${domain}/`, `https://api.${domain}/`, `https://${domain}/developers`, `https://${domain}/docs`, `https://${domain}/docs/api`, `https://${domain}/api`, `https://${domain}/developers/oauth`, `https://${slug0}.dev/`, `https://docs.${slug0}.dev/`, `https://developers.${slug0}.com/`, `https://${slug0}.dev/docs`]
    .concat(`https://docs.${domain}/llms.txt`, `https://developers.${domain}/llms.txt`);
  log('crawl', `Fetching ${seeds.length} likely entry points`);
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
      const score = (hay.match(new RegExp(INTEREST.source, 'gi')) || []).length + (/oauth/i.test(hay) ? 3 : 0) + (/review|verif|approval|marketplace|partner/i.test(hay) ? 2 : 0);
      if (score > 0) cand.set(l.url, Math.max(cand.get(l.url) || 0, score));
    }
  }
  const top = [...cand.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([u]) => u);
  log('crawl', `Reading ${top.length} linked pages that look like OAuth, review or partner docs`);
  const more = await Promise.all(top.map(async u => ({ u, r: await getText(u, { timeoutMs: 12000 }) })));
  const wave1 = more.filter(x => x.r.ok).map(x => x.r);
  // second hop: from the pages we just read, follow links that are about review, publishing or partners
  const seen2 = new Set([...seen, ...top]);
  const hop2 = new Map();
  for (const r of wave1) {
    for (const l of extractLinks(r.raw, r.finalUrl)) {
      let h; try { h = new URL(l.url); } catch { continue; }
      if (!allowed.has(registrable(h.hostname)) || seen2.has(l.url) || !docsLike(l.url)) continue;
      const hay = `${h.pathname} ${l.text}`;
      const sc = (hay.match(/review|verif|approv|marketplace|publish|submit|distribut|partner|security|directory|guidelines|requirements/gi) || []).length;
      if (sc > 0) hop2.set(l.url, Math.max(hop2.get(l.url) || 0, sc + (/oauth/i.test(hay) ? 1 : 0)));
    }
  }
  const top2 = [...hop2.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([u]) => u);
  log('crawl', `Second hop: ${top2.length} pages about review, publishing or partners`);
  const more2 = await Promise.all(top2.map(async u => ({ u, r: await getText(u, { timeoutMs: 12000 }) })));
  const all = [...seedRes.map(x => x.r), ...wave1, ...more2.filter(x => x.r.ok).map(x => x.r)];
  const uniq = [...new Map(all.map(r => [r.finalUrl, r])).values()];
  const pages = uniq.filter(r => docsLike(r.finalUrl)).map(r => ({ url: r.finalUrl, text: htmlToText(r.raw), raw: r.raw }))
    .filter(p => /oauth|authoriz/i.test(p.text));
  if (composio) pages.push({ url: composio.url, text: composio.customSteps.join('\n') + '\n' + (composio.intro || ''), raw: '' });
  log('extract', `${pages.length} pages mention OAuth. Pulling citable sentences`);
  const buckets = harvest(pages.filter(p => !p.url.includes('composio')));

  // authorize endpoint from the docs themselves
  let authUrl = null;
  for (const p of pages) {
    const m = (p.raw + ' ' + p.text).match(/https:\/\/[a-z0-9.-]+\/[a-z0-9_\/.-]*(?:oauth2?|auth)[a-z0-9_\/.-]*authori[sz]e[a-z0-9_\/.-]*/i)
      || (p.raw + ' ' + p.text).match(/https:\/\/[a-z0-9.-]+\/[a-z0-9_\/.-]*authori[sz]e\b[a-z0-9_\/.-]*/i);
    if (m) { authUrl = m[0].replace(/[.,;)]+$/, ''); break; }
  }
  let probe = null;
  if (authUrl) { log('probe', `Probing ${authUrl} with a fake client id (no credentials)`); probe = await probeAuthorize(authUrl); }
  else log('probe', 'No authorize URL found in the docs read. Skipping probe.');

  const cls = classify(buckets, pages.filter(p => !p.url.includes('composio')).length);
  cls.confidence = cls.level === 0
    ? 'very low: fewer than 3 documentation pages were readable, so this call is close to a guess. Treat the level as unknown.'
    : 'low: automatic read of public docs only, nobody has checked it by hand';
  const evidence = [];
  for (const cat of ['review', 'gate', 'heavy', 'time', 'requirements', 'limits']) {
    for (const e of buckets[cat].slice(0, cat === 'review' ? 3 : 2)) evidence.push({ topic: cat, quote: e.text, url: e.url, status: 'source-quoted' });
  }
  const sources = [...new Set(pages.filter(p => !p.url.includes('composio')).map(p => p.url))].slice(0, 15);

  const steps = composio && composio.customSteps.length
    ? { origin: 'Composio toolkit page (their instructions for registering your own app on this provider)', url: composio.url, items: composio.customSteps }
    : null;

  const guide = {
    slug: slugify(name),
    name,
    website: `https://${domain}`,
    generated: true,
    generated_at: new Date().toISOString(),
    took_seconds: Math.round((Date.now() - started) / 100) / 10,
    composio: composio ? { url: composio.url, auth: composio.auth, managed: composio.managed, category: composio.category } : null,
    difficulty: cls,
    summary: composio?.intro || null,
    time_and_effort: {
      setup: 'Not determined. Generated guides do not estimate setup time without a source.',
      approval: buckets.time.length ? 'Times found in docs, see evidence. Check each applies to OAuth review and not to something else.' : 'No review time found in the pages read. Unverified.',
    },
    steps,
    evidence,
    probe,
    sources,
    agent_can: [
      'Read the provider docs and pull out requirements, limits and review language.',
      'Draft the app name, description, redirect URIs, scope list and scope justifications for you to paste.',
      'Probe the public authorize endpoint to confirm it is live.',
      'Re-check the docs for changes before you submit.',
    ],
    you_do: [
      'Create or sign in to the provider developer account (identity, terms, MFA, CAPTCHA).',
      'Submit forms and review requests under your name or company.',
      'Host a public privacy policy and homepage on a domain you own, if the provider asks.',
      'Answer reviewer questions and record demo videos if asked.',
      'Pay any fee the provider charges.',
    ],
    tested: probe ? [`Authorize endpoint probe: ${probe.result} (HTTP ${probe.http}).`] : [],
    unverified: [
      'Whether any of the quoted review times apply to your app type and region.',
      'Exact form fields and current UI. Generated guides read docs, they do not click through the provider console.',
      'Whether the provider changed its policy after the pages were fetched.',
      ...(buckets.review.length + buckets.gate.length === 0 ? ['Whether a review exists at all. None found in the pages read.'] : []),
    ],
  };
  if (process.env.LLM_API_KEY) { log('synthesize', 'Asking the LLM to draft a plain-language summary from the quoted evidence'); guide.llm_summary = await llmRefine(guide, pages); }
  log('done', `Guide ready: ${cls.label} (${evidence.length} sourced claims, ${sources.length} sources)`);
  return guide;
}

// Pull auth details, actions, triggers and FAQs out of the pages the generator already read.
import { extractLinks } from './http.js';
import { sentences } from './extract.js';

const VERBS = {
  create: ['Creates', 'new'], add: ['Adds', 'a new'], list: ['Lists', 'all'], get: ['Gets', ''], retrieve: ['Gets', ''], update: ['Changes', 'an existing'], delete: ['Deletes', ''], remove: ['Removes', ''],
  send: ['Sends', ''], search: ['Searches', ''], upload: ['Uploads', ''], download: ['Downloads', ''], invite: ['Invites', ''], archive: ['Archives', ''], post: ['Posts', ''], find: ['Finds', ''],
};
const clean = s => s.replace(/\s+/g, ' ').trim();

export function authDetails(pages, buckets) {
  const all = pages.map(p => ({ url: p.url, text: p.text }));
  const joined = all.map(p => p.text).join('\n');
  const oauth = /oauth/i.test(joined);
  const apiKey = /\b(api[- ]key|personal access token|personal api token)\b/i.test(joined);
  const type = oauth ? (apiKey ? 'OAuth 2.0 (the docs also mention an API key or token)' : 'OAuth 2.0') : apiKey ? 'API key or token' : 'Not found';
  const cred = [];
  const first = re => all.find(p => re.test(p.text));
  const add = (name, re, means, where, secret) => { const p = first(re); if (p) cred.push({ name, means, where: where || 'See the provider developer console', secret, source: p.url }); };
  add('Client ID', /client[_ -]?id/i, 'Public ID of your app. Goes in the authorize link.', 'Developer console, your app', false);
  add('Client secret', /client[_ -]?secret/i, 'Private password for your app. Keep it on your server.', 'Developer console, your app', true);
  add('Redirect URL', /redirect[_ -]?(uri|url)/i, 'Where the provider sends the user after they approve. Must match what you registered.', 'Developer console, your app', false);
  add('API key or token', /\b(api[- ]key|personal access token)\b/i, 'A key you create and send with each request, for apps that do not use OAuth.', 'Developer console or account settings', true);
  // scope names: googleapis auth URLs, or token-like words next to the word "scope"
  const counts = new Map();
  for (const p of all) {
    for (const m of p.text.matchAll(/https:\/\/www\.googleapis\.com\/auth\/[a-z._-]+/g)) counts.set(m[0], { n: (counts.get(m[0])?.n || 0) + 1, url: p.url });
    for (const m of p.text.matchAll(/`?\b([a-z][a-z_]{1,24}(?:[:.][a-z_]{1,24}){1,3})\b`?(?=[^.]{0,80}\bscope)|\bscopes?\b[^.\n]{0,40}?`?\b([a-z][a-z_]{1,24}(?:[:.][a-z_]{1,24}){1,3})\b/gi)) {
      const t = m[1] || m[2]; if (!t || /^(e\.g|i\.e|www|http|https|api)\b/i.test(t) || /\.(com|org|io|dev|net|us|app|co|ai|so|md|txt)$/.test(t) || /^(read|write):org$/.test(t) && !/org/i.test(p.text.slice(0, 0))) continue;
      counts.set(t, { n: (counts.get(t)?.n || 0) + 1, url: p.url });
    }
  }
  const explain = n => {
    const parts = n.split(/[:.]/).filter(Boolean); const verb = parts.find(x => /^(read|write|manage|create|delete|send|compose|modify|labels|admin|assignable|mentionable)$/i.test(x)) || ''; const rest = parts.filter(x => x !== verb && !/^(read|write|admin)$/i.test(x)).join(' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
    const adm = parts.includes('admin') ? ' across an account (admin level)' : '';
    if (/read/i.test(verb) || (!verb && parts.includes('read'))) return `Lets your app read ${rest || 'data'}${adm}.`;
    if (/write|create|send|compose|modify|manage|delete/i.test(verb)) return `Lets your app create or change ${rest || 'data'}${adm}.`;
    return `A permission named ${n}. The source page explains it.`;
  };
  const scopes = [...counts.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 8).map(([name, v]) => {
    const p = all.find(x => x.url === v.url); const s = sentences(p.text).find(x => x.includes(name.split('/').pop())) || '';
    const clean1 = clean(s); const nice = clean1 && /\b(allows?|grants?|lets?|permits?)\b/i.test(clean1) && clean1.length >= 20 && clean1.length <= 170 && !/[\\\[\]]|^For (more|agents)/.test(clean1) && !/https?:/.test(clean1);
    return { name: name.replace('https://www.googleapis.com/auth/', ''), means: nice ? clean1 : explain(name.replace('https://www.googleapis.com/auth/', '')), needed_for: '', source: v.url };
  });
  const sourceUrl = (first(/oauth|authoriz/i) || all[0] || {}).url;
  return {
    type, summary: oauth ? "The user is sent to the provider to approve what your app can do. The provider returns a code, and your server swaps it for an access token." : 'See the provider docs.',
    source: sourceUrl, credentials: cred, scopes,
    note: scopes.length ? 'Scope names were picked out of the docs automatically by frequency near the word "scope". Check them against the source before you rely on them.' : 'No scope names found in the pages read.',
  };
}

const plainVerb = text => {
  const w = text.trim().split(/\s+/); const v = VERBS[w[0].toLowerCase()];
  if (!v) return null;
  const obj = w.slice(1).join(' ').replace(/^(a|an|the)\s+/i, '');
  return `${v[0]} ${v[1] ? v[1] + ' ' : ''}${obj.toLowerCase()}.`.replace(/\s+/g, ' ');
};
export function toolsAndTriggers(pages) {
  const tools = new Map(), trig = new Map();
  for (const p of pages) {
    const isRef = /reference|\/api|methods|endpoints/i.test(p.url), isEv = /webhook|event|notification|subscri/i.test(p.url);
    for (const l of extractLinks(p.raw || '', p.url)) {
      const t = clean(l.text);
      if (/^(Create|List|Get|Retrieve|Update|Delete|Remove|Send|Search|Add|Upload|Download|Invite|Archive|Post|Find)\b/.test(t) && t.split(' ').length <= 6 && t.length > 8 && /reference|api|method|endpoint/i.test(l.url) && !tools.has(t)) tools.set(t, { name: t, means: plainVerb(t) || '', scope: 'see source', limit: '', source: l.url });
    }
    if (isEv) for (const m of p.text.matchAll(/\b([a-z]{3,20}(?:[._][a-z]{2,20}){1,3})\b/g)) {
      const tok = m[1]; if (/^(www|http|https|e\.g|i\.e|docs|api)/.test(tok) || /\.(com|org|io|dev|net|md|json|html)$/.test(tok) || !/(created|updated|deleted|changed|added|removed|moved|opened|closed|started|ended|completed|mentioned|reaction|message|joined|left|archived|received|sent|signed|failed)/.test(tok)) continue;
      if (!trig.has(tok)) trig.set(tok, 0); trig.set(tok, trig.get(tok) + 1);
    }
  }
  const trigUrl = (pages.find(p => /webhook|event/i.test(p.url)) || {}).url;
  const triggers = [...trig.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name]) => {
    const parts = name.split(/[._]/); const verb = parts[parts.length - 1]; const obj = parts.slice(0, -1).join(' ');
    return { name, means: `Fires when ${/^[aeiou]/.test(obj) ? 'an' : 'a'} ${obj} is ${verb}.`.replace(/is (reaction|message)/, 'has $1'), scope: 'webhook or event subscription', source: trigUrl };
  });
  return { tools: [...tools.values()].slice(0, 8), triggers };
}

export function faqFrom(g, ctx) {
  const { name, approval, reviewSent, buckets, scopes, costHit, steps, community } = ctx;
  const f = [];
  const q = (qq, a, source, basis) => f.push({ q: qq, a, source, basis });
  const rv = reviewSent[0];
  q(`Does ${name} review my OAuth app?`, rv ? `The docs say: "${rv.text.slice(0, 220)}"` : 'No review process was found in the docs read. That is absence of evidence, not proof there is none.', rv?.url, rv ? 'docs' : 'none');
  q('How long does approval take?', approval ? approval.why : 'No review time was found in the docs or community posts read.', approval?.basis === 'docs' ? (buckets.time[0] || {}).url : undefined, approval?.basis || 'none');
  const req = buckets.requirements[0];
  q('What do I need ready before I submit?', req ? `The docs mention: "${req.text.slice(0, 220)}"` : 'No requirements list was found in the docs read.', req?.url, req ? 'docs' : 'none');
  q('Does it cost money?', costHit ? `Docs mention a fee or paid step: "${costHit.slice(0, 200)}"` : 'No fee was found in the docs read.', undefined, costHit ? 'docs' : 'none');
  q('Which permissions (scopes) do I ask for?', scopes.length ? `Scope names found in the docs: ${scopes.slice(0, 5).map(s => s.name).join(', ')}. Ask for the fewest you need.` : 'No scope names were found in the docs read.', scopes[0]?.source, scopes.length ? 'docs' : 'none');
  const lim = buckets.limits[0];
  q('Is there a test mode or a limit before approval?', lim ? `The docs say: "${lim.text.slice(0, 220)}"` : 'Nothing found about a test mode or limits.', lim?.url, lim ? 'docs' : 'none');
  if (community.length) q('What do other developers say?', `${community.length} community post(s) found, for example: "${community[0].title.slice(0, 160)}" (${community[0].where}).`, community[0].url, 'community');
  return f;
}

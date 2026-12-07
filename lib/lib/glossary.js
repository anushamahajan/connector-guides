// Plain-words definitions for a first-time developer.
export const GLOSS = [
  ['unlisted', 'Your app works, but it is not in the provider\'s public app store. People can still install it from a direct link. Usually no review.'],
  ['listed', 'Your app appears in the provider\'s public app store or directory. This usually needs a review by the provider.'],
  ['workspace', 'In Slack, a workspace is one company\'s or team\'s private Slack space, with its own members and channels. Installing an app means adding it to one workspace.'],
  ['OAuth', 'A standard way to let your app act for a user without ever seeing their password. The user approves on the provider\'s own page.'],
  ['scopes', 'The list of things your app asks permission to do, for example "read messages". Ask for as few as you can.'],
  ['scope', 'One permission your app asks for, for example "read messages". Ask for as few as you can.'],
  ['consent screen', 'The page where the user sees what your app wants and clicks Allow.'],
  ['redirect URL', 'The web address the provider sends the user back to after they click Allow. It must match exactly what you registered.'],
  ['redirect URI', 'The web address the provider sends the user back to after they click Allow. It must match exactly what you registered.'],
  ['client ID', 'The public ID of your app. It is safe to show in a login link.'],
  ['client secret', 'The private password of your app. Keep it on your server and never put it in a repository.'],
  ['access token', 'A temporary key your app gets after the user says yes. Your app sends it with each request.'],
  ['webhook', 'The provider calling a web address of yours when something happens, so you do not have to keep asking.'],
  ['verification', 'The provider checking your app and company before it lets many users connect. Often needs a privacy policy and sometimes a video.'],
  ['sensitive', 'A permission the provider treats as risky, so using it with many users needs a review.'],
  ['restricted', 'The riskiest permission level. Google may also require an outside security assessment.'],
  ['security assessment', 'An outside audit of how your app stores and protects user data. It takes weeks and can cost money.'],
  ['marketplace', 'The provider\'s public store of apps. Getting in usually means a review.'],
  ['app directory', 'The provider\'s public store of apps. Getting in usually means a review.'],
  ['rate limit', 'A cap on how many requests your app can make in a period. Go over it and the provider says "slow down".'],
  ['API key', 'A secret string you create in your account and send with requests. Simpler than OAuth, but it acts as you, not as each user.'],
  ['bot token', 'A key that lets your app post as a bot user rather than as a person.'],
  ['connector', 'A piece of software that lets one product talk to another app, for example to read its data or run actions in it.'],
];
const RE = new RegExp('\\b(' + GLOSS.map(g => g[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length).join('|') + ')\\b', 'gi');
export const lookup = t => (GLOSS.find(g => g[0].toLowerCase() === t.toLowerCase()) || [])[1];
// Split text into pieces; the first use of each term gets a definition.
export function glossParts(text) {
  const out = []; const seen = new Set(); let last = 0; String(text || '').replace(RE, (m, _t, idx) => {
    const k = m.toLowerCase(); if (seen.has(k)) return m; seen.add(k);
    out.push({ t: text.slice(last, idx) }); out.push({ term: m, def: lookup(m) }); last = idx + m.length; return m;
  });
  out.push({ t: String(text || '').slice(last) }); return out;
}
export function termsIn(text) {
  const set = new Map(); String(text || '').replace(RE, m => { const k = m.toLowerCase(); if (!set.has(k)) set.set(k, m); return m; });
  return [...set.values()].map(m => [m, lookup(m)]);
}

import { getText, htmlToText } from './http.js';

// Hit a provider's authorize endpoint with a made-up client id. No credentials,
// no account. This only shows that the endpoint exists and what it says to an
// unknown client. It does not test approval, scopes or token exchange.
export async function probeAuthorize(authorizeUrl) {
  let u;
  try { u = new URL(authorizeUrl); } catch { return null; }
  const fake = '0000000000-oauthpath-probe';
  u.search = '';
  u.searchParams.set('client_id', fake);
  u.searchParams.set('redirect_uri', 'https://example.com/callback');
  u.searchParams.set('response_type', 'code');
  u.searchParams.set('state', 'probe');
  const r = await getText(u.href, { accept: 'text/html' });
  const text = htmlToText(r.raw).replace(/\s+/g, ' ').slice(0, 400);
  const rejects = /invalid[_ ]client|invalid.{0,20}client[_ ]?id|client[_ ]?id.{0,25}(invalid|not found|unknown)|unknown (app|client)|unauthorized_client|OAuth client was not found|application not found|app(lication)? (does not|doesn't) exist/i.test(text + ' ' + (new URL(r.finalUrl).searchParams.get('error') || '') + ' ' + decodeURIComponent(r.finalUrl.split('?').pop().includes('authError') ? 'invalid_client' : ''));
  const login = /\/login|signin|sign-in/i.test(r.finalUrl);
  const jsOnly = /javascript (must|is required)|enable javascript/i.test(text) || text.length < 20;
  const result = rejects ? 'rejects-unknown-client' : login ? 'redirects-to-login' : jsOnly ? 'inconclusive-js-page' : 'other';
  return {
    probed: u.origin + u.pathname,
    http: r.status,
    result,
    final_url_host: (() => { try { return new URL(r.finalUrl).host; } catch { return null; } })(),
    snippet: text.slice(0, 160),
    meaning: {
      'rejects-unknown-client': 'Endpoint is live and validates client ids. A real app is needed to go further.',
      'redirects-to-login': 'Endpoint is live but wants a signed-in user first. Client validation not observed.',
      'inconclusive-js-page': 'Page is rendered by JavaScript. This probe cannot tell what it does with an unknown client.',
      other: 'Endpoint responded but the response did not match a known pattern.',
    }[result],
  };
}

// Minimal fetch + HTML helpers. No dependencies.
const UA = 'Mozilla/5.0 (compatible; oauth-path-research/0.1; +read-only)';

export async function getText(url, { timeoutMs = 15000, accept = 'text/markdown,text/html;q=0.9,*/*;q=0.5' } = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers: { 'user-agent': UA, accept }, redirect: 'follow', signal: ctl.signal });
    const raw = await res.text();
    return { ok: res.ok, status: res.status, finalUrl: res.url, raw: raw.slice(0, 600_000), type: res.headers.get('content-type') || '' };
  } catch (e) {
    return { ok: false, status: 0, finalUrl: url, raw: '', error: String(e.message || e) };
  } finally {
    clearTimeout(t);
  }
}

const ENT = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' };
export function htmlToText(html) {
  if (!/<(html|body|div|p)\b/i.test(html.slice(0, 5000))) return html; // already markdown/plain
  return html
    .replace(/<(script|style|nav|footer|header|svg)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<(br|\/p|\/li|\/h\d|\/tr|\/div)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, m => ENT[m])
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

export function extractLinks(html, baseUrl) {
  const out = [];
  const re = /<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html))) {
    try {
      const u = new URL(m[1], baseUrl).href;
      out.push({ url: u, text: htmlToText(m[2]).slice(0, 80) });
    } catch {}
  }
  // markdown links too
  const md = /\[([^\]]{1,80})\]\((https?:[^)\s]+|\/[^)\s]+)\)/g;
  while ((m = md.exec(html))) {
    try { out.push({ url: new URL(m[2], baseUrl).href, text: m[1] }); } catch {}
  }
  return out;
}

export function registrable(host) {
  const p = host.replace(/^www\./, '').split('.');
  return p.length <= 2 ? p.join('.') : p.slice(-2).join('.');
}

import { generate } from '@/lib/generate.js';
import { allGuides, normalize } from '@/lib/guides';
import { rowOf } from '@/lib/compare';
import { encode } from '@/lib/token';
import { DOMAIN_HINTS, DOCS_URLS } from '@/lib/category.js';
export const maxDuration = 60;
export const dynamic = 'force-dynamic';
const cache = new Map(); // app name -> {row, at}; lasts until the server restarts
let running = 0;
export async function POST(req) {
  let q = ''; try { q = String((await req.json()).q || '').trim().slice(0, 80); } catch {}
  if (!q) return Response.json({ error: 'missing q' }, { status: 400 });
  const key = q.toLowerCase();
  const local = allGuides().find(g => g.tier === 'A' && (g.slug === key || g.name.toLowerCase() === key));
  if (local) return Response.json({ row: rowOf(normalize(local)), source: 'hand-checked guide' });
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 3600e3) return Response.json({ row: hit.row, source: 'researched earlier' });
  if (running >= 4) return Response.json({ error: 'busy, try again in a few seconds' }, { status: 429 });
  running++;
  try {
    const g = await generate(q, { domain: DOMAIN_HINTS[key], docsUrls: DOCS_URLS[key] });
    if (g.error) return Response.json({ error: g.error }, { status: 422 });
    delete g.probe;
    const row = rowOf(normalize(g), encode(g));
    cache.set(key, { row, at: Date.now() });
    return Response.json({ row, source: 'researched live just now' });
  } catch (e) { return Response.json({ error: 'research failed: ' + e.message }, { status: 500 }); }
  finally { running--; }
}

import { generate } from '@/lib/generate.js';
import { encode } from '@/lib/token';
import { DOMAIN_HINTS, DOCS_URLS } from '@/lib/category.js';
export const maxDuration = 60;
export const dynamic = 'force-dynamic';
let running = 0;
export async function POST(req) {
  let q = ''; try { q = String((await req.json()).q || '').trim().slice(0, 120); } catch {}
  if (!q) return Response.json({ error: 'missing q' }, { status: 400 });
  if (running >= 3) return Response.json({ error: 'busy, try again in a few seconds' }, { status: 429 });
  running++;
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(ctl) {
      const ev = (e, d) => ctl.enqueue(enc.encode(`event: ${e}\ndata: ${JSON.stringify(d)}\n\n`));
      try {
        const g = await generate(q, { onProgress: p => ev('progress', p), domain: DOMAIN_HINTS[q.toLowerCase()], docsUrls: DOCS_URLS[q.toLowerCase()] });
        if (g.error) ev('error', { error: g.error });
        else { delete g.probe; ev('done', { token: encode(g) }); }
      } catch (e) { ev('error', { error: 'generation failed: ' + e.message }); }
      finally { running--; ctl.close(); }
    },
  });
  return new Response(stream, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' } });
}

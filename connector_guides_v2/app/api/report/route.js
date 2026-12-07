export const dynamic = 'force-dynamic';
// Stateless: the report goes to the server log, and to REPORT_WEBHOOK_URL if you set one.
export async function POST(req) {
  let b; try { b = await req.json(); } catch { return Response.json({ error: 'bad request' }, { status: 400 }); }
  const r = { guide: String(b.guide || '').slice(0, 120), section: String(b.section || '').slice(0, 120), what: String(b.what || '').slice(0, 2000), fix: String(b.fix || '').slice(0, 2000), source: String(b.source || '').slice(0, 500), contact: String(b.contact || '').slice(0, 200), at: new Date().toISOString() };
  if (!r.what.trim()) return Response.json({ error: 'Say what is wrong.' }, { status: 400 });
  console.log('GUIDE_REPORT', JSON.stringify(r));
  let forwarded = false;
  if (process.env.REPORT_WEBHOOK_URL) { try { const x = await fetch(process.env.REPORT_WEBHOOK_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(r) }); forwarded = x.ok; } catch {} }
  return Response.json({ ok: true, forwarded });
}

'use client';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
function toMd(g) {
  const L = [];
  L.push(`# ${g.name}: OAuth app setup guide`, '', `Checked: ${g.checked_at || 'unknown'} · ${g.tier === 'A' ? 'checked by hand' : 'generated live'}`, '');
  if (g.about) L.push(`**What it is.** ${g.about}`, '');
  if (g.setup_kind) L.push(`**What setup means.** ${g.setup_kind}`, '');
  L.push(`**Verdict: ${g.difficulty.label}${g.difficulty.level ? ` (${g.difficulty.level}/5)` : ''}.** ${g.verdict_why || g.headline}`, '', `**So what for a connector builder.** ${g.so_what}`, '');
  L.push('## Numbers', '', '| Measure | Value | Basis | Why |', '|---|---|---|---|');
  for (const k of g.kpis) L.push(`| ${k.label} | ${k.value} (${k.sub}) | ${k.basis} | ${String(k.why).replace(/\|/g, '/')} |`);
  if (g.auth) {
    L.push('', '## Authentication', '', `${g.auth.type}. ${g.auth.summary}`, '');
    for (const c of g.auth.credentials) L.push(`- ${c.name}${c.secret ? ' (secret)' : ''}: ${c.means}`);
    if (g.auth.scopes.length) L.push('', 'Scopes:'); for (const s of g.auth.scopes) L.push(`- \`${s.name}\`: ${s.means}`);
  }
  if (g.steps.length) { L.push('', '## Setup steps', ''); g.steps.forEach((s, i) => L.push(`${i + 1}. ${s.text || s}`)); }
  if (g.tools.length) { L.push('', '## Actions', ''); for (const t of g.tools) L.push(`- ${t.name}: ${t.means}`); }
  if (g.triggers.length) { L.push('', '## Triggers', ''); for (const t of g.triggers) L.push(`- ${t.name}: ${t.means}`); }
  if (g.blockers.length) { L.push('', '## Common blockers', ''); for (const b of g.blockers) L.push(`- ${b.blocker}: ${b.what_to_do}`); }
  if (g.faq.length) { L.push('', '## FAQs', ''); for (const f of g.faq) L.push(`**${f.q}** ${f.a}`, ''); }
  L.push('', '## Known unknowns', ''); for (const u of g.unverified) L.push(`- ${u}`);
  L.push('', '## Sources', ''); for (const s of g.sources) L.push(`- ${s}`);
  return L.join('\n');
}
export default function GuideTools({ g }) {
  const [slot, setSlot] = useState(null);
  useEffect(() => { setSlot(document.getElementById('nav-slot')); }, []);
  const [open, setOpen] = useState(false); const [msg, setMsg] = useState(''); const [f, setF] = useState({ section: '', what: '', fix: '', source: '', contact: '' });
  const md = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([toMd(g)], { type: 'text/markdown' })); a.download = `${g.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-oauth-guide.md`; a.click(); };
  const pdf = () => { document.querySelectorAll('details').forEach(d => d.open = true); setTimeout(() => window.print(), 100); };
  async function send(e) {
    e.preventDefault(); setMsg('Sending...');
    const r = await fetch('/api/report', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...f, guide: g.name }) });
    const d = await r.json(); setMsg(r.ok ? 'Thanks. Your report was received.' : d.error || 'Failed');
    if (r.ok) { setF({ section: '', what: '', fix: '', source: '', contact: '' }); }
  }
  if (!slot) return null;
  // Shown in the top bar, and only on guide pages (this component is only used there).
  return createPortal(<>
    <span className="navchecked noprint" title="Docs change, so re-check before you rely on this.">Last checked <b>{g.checked_at || 'unknown'}</b></span>
    <button type="button" className="navbtn noprint" onClick={md}>Export Markdown</button>
    <button type="button" className="navbtn noprint" onClick={pdf}>Save as PDF</button>
    <button type="button" className="navbtn warn noprint" aria-expanded={open} onClick={() => setOpen(o => !o)}>Report wrong info</button>
    {open && <form className="reportform reportpanel noprint" onSubmit={send}>
      <label className="small">Which part is wrong?<input value={f.section} onChange={e => setF({ ...f, section: e.target.value })} placeholder="e.g. Approval wait, Scopes" /></label>
      <label className="small">What is wrong? (required)<textarea required rows={3} value={f.what} onChange={e => setF({ ...f, what: e.target.value })} /></label>
      <label className="small">What is correct?<textarea rows={2} value={f.fix} onChange={e => setF({ ...f, fix: e.target.value })} /></label>
      <label className="small">Link to proof<input value={f.source} onChange={e => setF({ ...f, source: e.target.value })} placeholder="https://..." /></label>
      <label className="small">Your email, if you want a reply<input value={f.contact} onChange={e => setF({ ...f, contact: e.target.value })} /></label>
      <button className="pri">Send report</button> <button type="button" className="chip" onClick={() => setOpen(false)}>Close</button> {msg && <span className="small">{msg}</span>}
    </form>}
  </>, slot);
}

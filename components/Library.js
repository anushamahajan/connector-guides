'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Logo from './Logo';

const Meter = ({ l }) => <span className="meter" style={{ color: l <= 2 ? 'var(--g)' : l === 3 ? 'var(--y)' : 'var(--r)' }}>{[1, 2, 3, 4, 5].map(i => <i key={i} className={i <= l ? 'on' : ''} />)}</span>;
// Plain-word tags worked out from each card's numbers. Colour: green good, amber watch, red slow or hard, violet agent.
const tagsOf = g => {
  const t = [];
  if (g.setup != null && g.setup <= 30) t.push(['fast', 'Fast setup', 'green']);
  if (g.setup != null && g.setup >= 90) t.push(['longsetup', 'Long setup', 'amber']);
  if (g.level >= 1 && g.level <= 2) t.push(['easy', 'Easy', 'green']);
  if (g.level >= 4) t.push(['hard', 'Hard approval', 'red']);
  if (g.review === false) t.push(['norev', 'No review', 'green']);
  if (g.review === true) t.push(['rev', 'Review needed', 'amber']);
  if (g.review === true && g.wait != null && g.wait > 14) t.push(['slow', 'Slow approval', 'red']);
  if (g.free === true) t.push(['free', 'Free', 'green']);
  if (g.free === false) t.push(['paid', 'May cost', 'amber']);
  if (g.agent != null && g.agent >= 0.7) t.push(['agent', 'Agent-friendly', 'violet']);
  return t;
};
const FACETS = [
  ['cat', 'Category', null, (g, v) => g.category === v],
  ['diff', 'Difficulty', [['easy', 'Easy (1-2)'], ['mod', 'Moderate (3)'], ['hard', 'Hard (4-5)']], (g, v) => (v === 'easy' ? g.level >= 1 && g.level <= 2 : v === 'mod' ? g.level === 3 : g.level >= 4)],
  ['cost', 'Cost', [['free', 'Free'], ['paid', 'May cost']], (g, v) => g.free === (v === 'free')],
  ['setup', 'Setup time', [['30', 'Up to 30 min'], ['60', 'Up to 1 hour'], ['90', 'Up to 90 min']], (g, v) => g.setup != null && g.setup <= +v],
  ['wait', 'Approval wait', [['0', 'None'], ['3', 'Up to 3 days'], ['14', 'Up to 2 weeks'], ['999', 'Longer']], (g, v) => g.wait != null && (v === '999' ? g.wait > 14 : g.wait <= +v)],
  ['agent', 'Agent can do', [['50', '50% or more'], ['70', '70% or more']], (g, v) => g.agent != null && g.agent * 100 >= +v],
];
const SORTS = [['none', 'Default order', null], ['easy', 'Easiest first', g => g.level || 99], ['fast', 'Fastest approval', g => (g.wait == null ? 9999 : g.wait)], ['effort', 'Least effort', g => (g.effort == null ? 9999 : g.effort)], ['prio', 'Highest priority', g => (g.priority == null ? 999 : -g.priority)], ['agent', 'Most agent-doable', g => (g.agent == null ? 9 : -g.agent)]];

export default function Library({ guides }) {
  const [f, setF] = useState({});
  const [sort, setSort] = useState('none');
  const [q, setQ] = useState('');
  const [tags, setTags] = useState([]);
  const toggleTag = id => setTags(x => (x.includes(id) ? x.filter(y => y !== id) : [...x, id]));
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = e => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState('');
  const router = useRouter();
  const opts = {
    cat: [...new Set(guides.map(g => g.category))].sort().map(x => [x, x]),
  };
  let list = guides.filter(g => FACETS.every(([k, , , fn]) => !f[k] || fn(g, f[k])));
  list = list.filter(g => tags.every(id => tagsOf(g).some(t => t[0] === id)));
  const allTags = []; for (const g of guides) for (const t of tagsOf(g)) if (!allTags.some(a => a[0] === t[0])) allTags.push(t);
  const so = SORTS.find(x => x[0] === sort)[2];
  if (so) list = [...list].sort((a, b) => so(a) - so(b));
  const active = Object.values(f).filter(Boolean).length + (sort !== 'none' ? 1 : 0);
  const clearAll = () => { setF({}); setSort('none'); setTags([]); };
  const fmtW = d => (d == null ? 'wait not found' : d === 0 ? 'no review wait' : `typical wait ${d < 14 ? d + ' d' : Math.round(d / 7) + ' wk'}`);

  async function submit(e) {
    e.preventDefault();
    const name = q.trim(); if (!name) return;
    const local = guides.find(g => g.name.toLowerCase().startsWith(name.toLowerCase()) || g.slug === name.toLowerCase());
    if (local && local.tier === 'A') return router.push('/guide/' + local.slug);
    setBusy(true); setLog('');
    try {
      const res = await fetch('/api/generate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q: name }) });
      const rd = res.body.getReader(), dec = new TextDecoder(); let buf = '';
      for (;;) {
        const { value, done } = await rd.read(); if (done) break;
        buf += dec.decode(value, { stream: true }); let i;
        while ((i = buf.indexOf('\n\n')) >= 0) {
          const ev = buf.slice(0, i); buf = buf.slice(i + 2);
          const m = ev.match(/^event: (\w+)\ndata: (.*)$/s); if (!m) continue;
          const d = JSON.parse(m[2]);
          if (m[1] === 'progress') setLog(l => l + `[${d.t}s] ${d.stage}: ${d.msg}\n`);
          if (m[1] === 'error') setLog(l => l + 'ERROR: ' + d.error + '\n');
          if (m[1] === 'done') { router.push('/g/' + d.token); return; }
        }
      }
    } catch (err) { setLog(l => l + 'Request failed: ' + err.message + '\n'); }
    setBusy(false);
  }

  return <>
    <style>{`.filterbar{display:flex;gap:12px;align-items:center;margin:8px 0}
.fbtn{display:inline-flex;align-items:center;gap:8px;padding:9px 16px;border:1px solid var(--line);border-radius:99px;background:#fff;font:inherit;font-size:15px;font-weight:600;color:var(--ink);cursor:pointer}
.fbtn:hover{border-color:var(--ink)}
.fcount{min-width:20px;height:20px;padding:0 6px;border-radius:99px;background:var(--ink);color:#fff;font-size:12px;display:inline-flex;align-items:center;justify-content:center}
.flink{border:0;background:none;color:var(--mut);font:inherit;font-size:14px;text-decoration:underline;cursor:pointer}
.fback{position:fixed;inset:0;background:rgba(28,27,24,.45);display:flex;align-items:center;justify-content:center;padding:16px;z-index:50}
.fmodal{background:#fff;border-radius:16px;width:100%;max-width:440px;max-height:90vh;display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(0,0,0,.25)}
.fhead{display:flex;justify-content:space-between;align-items:center;padding:16px 20px;border-bottom:1px solid var(--line)}
.fhead h3{margin:0}
.fx{border:0;background:none;font-size:28px;line-height:1;cursor:pointer;color:var(--mut)}
.fbody{padding:16px 20px;overflow-y:auto;display:grid;grid-template-columns:1fr 1fr;gap:14px}
.ffield{display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:600;color:var(--mut)}
.ffield select{width:100%;font-size:15px;padding:10px}
.ffoot{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 20px;border-top:1px solid var(--line)}
.fclear{border:0;background:none;font:inherit;font-size:15px;text-decoration:underline;color:var(--ink);cursor:pointer}
@media(max-width:560px){.fback{align-items:flex-end;padding:0}.fmodal{max-width:none;border-radius:16px 16px 0 0;max-height:85vh}.fbody{grid-template-columns:1fr}}
`}</style>
    <h1>How hard is it to get your OAuth app approved?</h1>
    <p>Look up an app. Get a sourced guide: how hard, how long, what blocks you, and where an agent stops and you take over. Every claim says whether it came from a doc, a live test, an estimate, or was not found.</p>
    <form className="search" onSubmit={submit}>
      <input type="text" value={q} onChange={e => setQ(e.target.value)} placeholder="App name or website, e.g. Zoom or https://asana.com" aria-label="App name or website" />
      <button className="pri" disabled={busy}>{busy ? 'Working...' : 'Get guide'}</button>
    </form>
    {log && <pre className="log">{log}</pre>}
    <h2>Library</h2>
    <div className="filterbar">
      <button type="button" className="fbtn" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h12M4 8h8M6 12h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" /></svg>
        Filters{active > 0 && <span className="fcount">{active}</span>}
      </button>
      {(active > 0 || tags.length > 0) && <button type="button" className="flink" onClick={clearAll}>Clear all</button>}
    </div>
    {open && <div className="fback" onClick={() => setOpen(false)}>
      <div className="fmodal" role="dialog" aria-modal="true" aria-label="Filters" onClick={e => e.stopPropagation()}>
        <div className="fhead"><h3>Filters</h3><button type="button" className="fx" aria-label="Close filters" onClick={() => setOpen(false)}>&times;</button></div>
        <div className="fbody">
          {FACETS.map(([k, label, o]) => <label key={k} className="ffield">{label}<select value={f[k] || ''} onChange={e => setF(x => ({ ...x, [k]: e.target.value }))}><option value="">Any</option>{(o || opts[k]).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>)}
          <label className="ffield">Sort<select value={sort} onChange={e => setSort(e.target.value)}>{SORTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        </div>
        <div className="ffoot">
          <button type="button" className="fclear" onClick={clearAll}>Clear all</button>
          <button type="button" className="pri" onClick={() => setOpen(false)}>Show {list.length} {list.length === 1 ? 'guide' : 'guides'}</button>
        </div>
      </div>
    </div>}
    <div className="tagbar" role="group" aria-label="Quick filters">
      <span className="small mut">Quick filters:</span>
      {allTags.map(([id, label, tone]) => <button key={id} type="button" className={'qtag q-' + tone + (tags.includes(id) ? ' on' : '')} aria-pressed={tags.includes(id)} onClick={() => toggleTag(id)}>{label}</button>)}
    </div>
    <p className="small mut">{list.length} of {guides.length} guides. A guide with an unknown value for a filter is left out when you use that filter.</p>
    <div className="grid">{list.map(g => <Link key={g.slug} className="card" href={'/guide/' + g.slug}>
      <div><Meter l={g.level} /><span className={'pill l' + g.level}>{g.label}{g.level ? ` (${g.level}/5)` : ''}</span> <span className={'tag ' + (g.tier === 'A' ? 't-doc' : '')}>{g.tier === 'A' ? 'hand-checked' : 'auto'}</span></div>
      <div className="cardhead"><Logo domain={g.domain} name={g.name} size={48} /><h3>{g.name}</h3></div>
      <div className="qtags">{tagsOf(g).map(([id, label, tone]) => <span key={id} role="button" tabIndex={0} title="Click to filter by this tag" className={'qtag q-' + tone + (tags.includes(id) ? ' on' : '')} onClick={e => { e.preventDefault(); e.stopPropagation(); toggleTag(id); }} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); toggleTag(id); } }}>{label}</span>)}</div>
      {g.priority != null && <div style={{ marginTop: 6 }}><span className="prio">Priority {g.priority}</span> <span className="small mut">demand {g.demand}/5{g.demand_known ? '' : ' (not rated)'} vs setup pain</span></div>}
      <div className="small mut">{g.category} · {g.auth_type}</div>
      <div className="small" style={{ marginTop: 6 }}><b>{g.setup != null ? g.setup + ' min setup' : 'setup unknown'}</b> · {fmtW(g.wait)} · {g.review === true ? 'review needed' : g.review === false ? 'no review' : 'review unclear'} · {g.free === true ? 'free' : g.free === false ? 'may cost' : 'cost unknown'}{g.agent != null ? ` · agent ${Math.round(g.agent * 100)}%` : ''}</div>
    </Link>)}
    {list.length === 0 && <p className="mut">No guide matches all of those filters.</p>}</div>
  </>;
}

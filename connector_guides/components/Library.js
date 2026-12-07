'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

const Meter = ({ l }) => <span className="meter" style={{ color: l <= 2 ? 'var(--g)' : l === 3 ? 'var(--y)' : 'var(--r)' }}>{[1, 2, 3, 4, 5].map(i => <i key={i} className={i <= l ? 'on' : ''} />)}</span>;
const FILTERS = [
  ['fast', 'Fastest to live', g => g.metrics && g.metrics.T[1] <= 1, g => g.metrics ? g.metrics.T[1] : 999],
  ['effort', 'Least effort', g => g.metrics && g.metrics.E <= 2, g => g.metrics ? g.metrics.E : 999],
  ['noreview', 'No review needed', g => g.metrics && !g.metrics.review, null],
  ['noassess', 'No security assessment', g => g.metrics && !g.metrics.assessment, null],
  ['free', 'Free', g => g.metrics && g.metrics.free, null],
  ['agent', 'Most agent-doable', g => g.metrics && g.metrics.agent >= 0.6, g => g.metrics ? -g.metrics.agent : 999],
];

export default function Library({ guides }) {
  const [on, setOn] = useState([]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState('');
  const router = useRouter();
  let list = guides.filter(g => on.every(k => FILTERS.find(f => f[0] === k)[2](g)));
  const sorter = FILTERS.find(f => on.includes(f[0]) && f[3]);
  if (sorter) list = [...list].sort((a, b) => sorter[3](a) - sorter[3](b));
  const unrated = on.length ? guides.filter(g => !g.metrics).length : 0;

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
    <h1>How hard is it to get your OAuth app approved?</h1>
    <p>Look up an app. Get a sourced guide: how hard, how long, what blocks you, and where an agent stops and you take over. Every claim says whether it came from a doc, a live test, an estimate, or is unverified.</p>
    <form className="search" onSubmit={submit}>
      <input type="text" value={q} onChange={e => setQ(e.target.value)} placeholder="App name or website, e.g. Zoom or https://asana.com" aria-label="App name or website" />
      <button className="pri" disabled={busy}>{busy ? 'Working...' : 'Get guide'}</button>
    </form>
    {log && <pre className="log">{log}</pre>}
    <h2>Library</h2>
    <div className="bar" role="group" aria-label="Filters">
      {FILTERS.map(([k, label]) => <button key={k} className={'chip' + (on.includes(k) ? ' on' : '')} aria-pressed={on.includes(k)} onClick={() => setOn(o => o.includes(k) ? o.filter(x => x !== k) : [...o, k])}>{label}</button>)}
      {on.length > 0 && <button className="chip" onClick={() => setOn([])}>Clear</button>}
    </div>
    {unrated > 0 && <p className="small mut">{unrated} auto-generated guides have no time or effort numbers, so filters skip them.</p>}
    <div className="grid">{list.map(g => <Link key={g.slug} className="card" href={'/guide/' + g.slug}>
      <div><Meter l={g.difficulty.level} /><span className={'pill l' + g.difficulty.level}>{g.difficulty.label}{g.difficulty.level ? ` (${g.difficulty.level}/5)` : ''}</span> <span className={'tag ' + (g.tier === 'A' ? 't-doc' : '')}>{g.tier === 'A' ? 'hand-checked' : 'auto'}</span></div>
      <h3 style={{ marginTop: 8 }}>{g.name}</h3>
      <div className="mut small">{g.headline || g.summary}</div>
      {g.metrics && <div className="small" style={{ marginTop: 6 }}>Time to live p50 <b>{g.metrics.T[1]}d</b> (p90 {g.metrics.T[2]}d) <span className="tag t-est">estimate</span></div>}
    </Link>)}
    {list.length === 0 && <p className="mut">No guide matches all of those filters.</p>}</div>
  </>;
}

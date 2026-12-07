'use client';
import { useState } from 'react';
import Link from 'next/link';
const ROWS = [['setup', 'Setup time'], ['wait', 'Approval wait'], ['effort', 'Your total effort'], ['difficulty', 'Difficulty'], ['review', 'Review needed'], ['cost', 'Cost'], ['agent', 'Agent can do'], ['best', 'Best outcome']];
const NUMERIC = ['setup', 'wait', 'effort', 'difficulty', 'cost', 'agent'];
export default function Compare({ self, peers, category }) {
  const [rows, setRows] = useState([self]);
  const [state, setState] = useState({}); // name -> 'loading' | error text
  const [extra, setExtra] = useState('');
  async function add(name) {
    if (rows.some(r => r.name.toLowerCase() === name.toLowerCase()) || state[name] === 'loading') return;
    setState(s => ({ ...s, [name]: 'loading' }));
    try {
      const res = await fetch('/api/compare', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q: name }) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'failed');
      setRows(r => [...r, { ...d.row, how: d.source }]);
      setState(s => { const n = { ...s }; delete n[name]; return n; });
    } catch (e) { setState(s => ({ ...s, [name]: 'Could not research: ' + e.message })); }
  }
  const best = k => { const v = rows.map(r => r.nums[k]).filter(x => x != null); return v.length > 1 ? Math.min(...v) : null; };
  const busy = Object.values(state).includes('loading');
  return <div>
    <p className="small mut">Apps that do the same job{category ? ` (${category})` : ''}. This list is a built-in set of well-known apps, not a live search. Click one and its numbers are researched live from its own docs, which takes 10 to 40 seconds.</p>
    <div className="bar">
      {peers.map(n => <button key={n} className={'chip' + (rows.some(r => r.name === n) ? ' on' : '')} disabled={state[n] === 'loading'} onClick={() => add(n)}>{state[n] === 'loading' ? n + ' ...' : n}</button>)}
      <button className="chip" disabled={busy} onClick={() => peers.forEach(add)}>Compare all</button>
    </div>
    <form className="search" onSubmit={e => { e.preventDefault(); if (extra.trim()) { add(extra.trim()); setExtra(''); } }}>
      <input type="text" value={extra} onChange={e => setExtra(e.target.value)} placeholder="Compare any other app" aria-label="Compare any other app" />
      <button disabled={busy}>Add</button>
    </form>
    {Object.entries(state).filter(([, v]) => v !== 'loading').map(([k, v]) => <p key={k} className="small" style={{ color: 'var(--r)' }}>{k}: {v}</p>)}
    {busy && <p className="small mut">Researching live. Each app reads its own docs, so this takes a moment.</p>}
    {rows.length > 1 && <div className="cmpwrap"><table className="cmp">
      <thead><tr><th></th>{rows.map(r => <th key={r.name}>{r.token ? <Link href={'/g/' + r.token}>{r.name}</Link> : r.slug ? <Link href={'/guide/' + r.slug}>{r.name}</Link> : r.name}<div className="small mut">{r.tier === 'A' ? 'hand-checked' : 'researched live'}</div></th>)}</tr></thead>
      <tbody>{ROWS.map(([k, label]) => <tr key={k}><th>{label}</th>{rows.map(r => <td key={r.name} className={NUMERIC.includes(k) && r.nums[k] != null && r.nums[k] === best(k) ? 'win' : ''}>{r.cells[k]}</td>)}</tr>)}</tbody>
    </table><p className="small mut">Green is the best value in the row. Setup time, effort and typical wait are estimates. A tie shows green for each app. Rows read "Unknown" or "Not found" when the docs gave nothing.</p></div>}
  </div>;
}

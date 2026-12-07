'use client';
import { useEffect, useState } from 'react';
export default function Steps({ slug, steps }) {
  const key = 'oauthpath.steps.' + slug;
  const [done, setDone] = useState([]);
  useEffect(() => { try { setDone(JSON.parse(localStorage.getItem(key) || '[]')); } catch {} }, [key]);
  const toggle = i => setDone(d => { const n = d.includes(i) ? d.filter(x => x !== i) : [...d, i]; try { localStorage.setItem(key, JSON.stringify(n)); } catch {} return n; });
  return <>
    <p className="small mut">{done.length} of {steps.length} done. Progress is saved in this browser only.</p>
    <ol className="steps">{steps.map((s, i) => <li key={i}>
      <input type="checkbox" checked={done.includes(i)} onChange={() => toggle(i)} aria-label={'Mark step ' + (i + 1) + ' done'} />
      <div><b>{i + 1}.</b> {s.text} <span className="tag t-doc">doc</span><a href={s.source} target="_blank" rel="noopener" className="small">source</a></div>
    </li>)}</ol>
  </>;
}

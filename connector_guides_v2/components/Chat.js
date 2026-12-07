'use client';
import { useState } from 'react';
const STOP = new Set('the a an and or of to in is it for on my i we our be do how what can with this that are was were has have not but'.split(' '));
const toks = s => (s.toLowerCase().match(/[a-z0-9_.]+/g) || []).filter(w => w.length > 2 && !STOP.has(w));
export default function Chat({ kb, name }) {
  const [msgs, setMsgs] = useState([]);
  const [q, setQ] = useState('');
  function ask(text) {
    const t = new Set(toks(text));
    const ranked = kb.map(k => ({ k, s: toks(k.text).filter(w => t.has(w)).length })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 2);
    const reply = ranked.length ? ranked.map(x => x.k) : null;
    setMsgs(m => [...m, { u: text }, { reply }]);
  }
  const chips = kb.filter(k => k.kind === 'blocker').slice(0, 4);
  return <div className="chat">
    {chips.length > 0 && <div className="bar">{chips.map((c, i) => <button key={i} className="chip" onClick={() => ask(c.title)}>{c.title}</button>)}</div>}
    {msgs.map((m, i) => m.u ? <div key={i} className="msg u">{m.u}</div> : <div key={i} className="msg">
      {m.reply ? m.reply.map((r, j) => <div key={j} style={{ marginBottom: 6 }}>{r.text} <span className={'tag ' + r.tag}>{r.label}</span>{r.source && <a href={r.source} target="_blank" rel="noopener" className="small">source</a>}</div>)
        : <>Nothing in this {name} guide matches that. Searched: docs (tier 1) in this guide. Community search (tier 2) and timeline reports (tier 3) are not built in this version, so I can't tell you whether others hit this. Check the sources below or ask the provider.</>}
    </div>)}
    <form className="search" onSubmit={e => { e.preventDefault(); if (q.trim()) { ask(q.trim()); setQ(''); } }}>
      <input type="text" value={q} onChange={e => setQ(e.target.value)} placeholder="Paste an error or ask what to do when stuck" aria-label="Ask about a blocker" />
      <button className="pri">Ask</button>
    </form>
    <p className="small mut">This is keyword lookup over this guide's own sourced items, not a language model. It only repeats what the guide already says.</p>
  </div>;
}

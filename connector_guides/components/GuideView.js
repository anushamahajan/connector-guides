import Steps from './Steps';
import Alternatives from './Alternatives';
import Chat from './Chat';
const Tag = ({ k }) => { const m = { doc: ['t-doc', 'doc'], test: ['t-test', 'tested'], unv: ['t-unv', 'unverified'], est: ['t-est', 'estimate'] }[k]; return <span className={'tag ' + m[0]}>{m[1]}</span>; };
const Src = ({ u }) => u ? <a className="small" href={u} target="_blank" rel="noopener"> source</a> : null;

function Timeline({ m }) {
  const [p10, p50, p90] = m.T, max = Math.max(p90, 1) * 1.1, pc = v => (v / max * 100) + '%';
  return <div className="tl">
    <div className="row"><span>Time to live</span><div className="track">
      <div className="seg" style={{ left: pc(p10), width: `calc(${pc(p90)} - ${pc(p10)} + 3px)`, background: '#cfe3d8' }} />
      <div className="seg" style={{ left: pc(p50), width: 4, background: 'var(--g)' }} /></div></div>
    <div className="small mut">Fast case {p10}d, typical (p50) {p50}d, slow case (p90) {p90}d. <Tag k="est" /> These are my estimates, not measured. Nobody created a real app to time this.</div>
  </div>;
}

export default function GuideView({ g, share }) {
  const m = g.metrics, d = g.difficulty;
  const kb = [
    ...g.blockers.map(b => ({ kind: 'blocker', title: b.blocker, text: `${b.blocker}. ${b.what_to_do}`, tag: 't-doc', label: 'doc', source: b.source })),
    ...g.requirements.map(r => ({ kind: 'req', text: r.text, tag: 't-doc', label: 'doc', source: r.source })),
    ...g.evidence.map(e => ({ kind: 'ev', text: e.quote, tag: 't-doc', label: 'doc quote', source: e.url })),
    ...g.unverified.map(u => ({ kind: 'unv', text: 'Not verified: ' + u, tag: 't-unv', label: 'unverified' })),
  ];
  return <>
    <h1>{g.name}</h1>
    <p><span className={'pill l' + d.level}>{d.label}{d.level ? ` (${d.level}/5)` : ''}</span> <span className="tag">{g.tier === 'A' ? 'hand-checked' : 'auto-generated'}</span> <span className="mut small">{d.confidence}</span></p>
    <p>{g.headline}</p>
    <div className="card"><b>{d.meaning}</b><ul>{d.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul></div>
    <div className="two">
      <div className="card"><b>An agent can</b><ul>{(g.agent_can || []).map((x, i) => <li key={i}>{x}</li>)}</ul></div>
      <div className="card"><b>You do</b><ul>{(g.you_do || []).map((x, i) => <li key={i}>{x}</li>)}</ul></div>
    </div>
    <h2>Time and effort</h2>
    {m ? <Timeline m={m} /> : <p className="small mut">No time numbers for auto-generated guides. Timing is not guessed without a source.</p>}
    <ul>{Object.entries(g.time_and_effort).map(([k, v]) => <li key={k}><b>{k}:</b> {v}</li>)}</ul>
    {g.alternatives && g.alternatives.length > 1 && <><h2>Which route?</h2><Alternatives options={g.alternatives} /></>}
    <h2>Steps</h2>
    {g.steps.length ? <Steps slug={g.slug} steps={g.steps} /> : <p className="mut">No steps found in the pages read.</p>}
    {g.requirements.length > 0 && <><h2>Requirements</h2><ul>{g.requirements.map((r, i) => <li key={i}>{r.text} <Tag k="doc" /><Src u={r.source} /></li>)}</ul></>}
    {g.blockers.length > 0 && <><h2>Common blockers</h2>{g.blockers.map((b, i) => <div className="card" key={i}><b>{b.blocker}</b><div>{b.what_to_do} <Tag k="doc" /><Src u={b.source} /></div></div>)}</>}
    <h2>Stuck? Ask this guide</h2>
    <Chat kb={kb} name={g.name} />
    <h2>Evidence</h2>
    <h3>Tested</h3>
    {g.tested.length ? <ul>{g.tested.map((t, i) => <li key={i}><Tag k="test" /> {t.what}{t.result && <> {'→'} {t.result}</>} <span className="mut small">{t.date}</span></li>)}</ul> : <p className="mut small">Nothing tested.</p>}
    {g.evidence.length > 0 && <><h3>Quoted from docs</h3>{g.evidence.map((e, i) => <div className="card small" key={i}><Tag k="doc" /> {e.topic}: “{e.quote}”<Src u={e.url} /></div>)}</>}
    <h3>Not verified</h3>
    <ul>{g.unverified.map((u, i) => <li key={i}><Tag k="unv" /> {u}</li>)}</ul>
    <h3>Sources</h3>
    <ul className="small">{g.sources.map((s, i) => <li key={i}><a href={s} target="_blank" rel="noopener">{s}</a></li>)}</ul>
    {g.composio && <p className="small mut">Composio: {typeof g.composio === 'string' ? g.composio : JSON.stringify(g.composio)}</p>}
    <p className="small mut">Every setup time on this site is an estimate. No real OAuth app was created or submitted for any guide.{share && ' This link holds the whole guide inside the URL; nothing is stored on a server.'}</p>
  </>;
}

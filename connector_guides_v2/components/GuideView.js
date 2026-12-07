import Steps from './Steps';
import Alternatives from './Alternatives';
import Chat from './Chat';
import Gloss from './Gloss';
import GuideTools from './GuideTools';
import { soWhat } from '@/lib/soWhat';
import { termsIn } from '@/lib/glossary';
import Tabs from './Tabs';
import Compare from './Compare';
import { rowOf } from '@/lib/compare';
import { BASIS } from '@/lib/kpis';
import Logo from './Logo';
import { domainOf } from '@/lib/domain';

const Chip = ({ k }) => { const b = BASIS[k] || BASIS.estimate; return <span className={'chip2 ' + b.cls}>{b.label}</span>; };
const Src = ({ u }) => u ? <a className="src" href={u} target="_blank" rel="noopener">source</a> : null;
const SecBase = ({ title, count, open, children, id, all }) => <details className="sec" open={open || all} id={id}><summary><span>{title}</span>{count != null && <em>{count}</em>}</summary><div className="secbody">{children}</div></details>;

function Big({ k }) {
  return <div className={'big t-' + k.tone}>
    <div className="biglabel">{k.label}</div>
    <div className="bigvalue">{k.value}</div>
    <div className="bigsub">{k.sub}</div>
    <div className="bigfoot"><Chip k={k.basis} /><details className="why"><summary>Why</summary><p>{k.why}</p></details></div>
  </div>;
}
function Card({ k }) {
  return <div className={'kpi t-' + k.tone}>
    <div className="kl">{k.label}</div>
    <div className="kv">{k.value}</div>
    <div className="ks">{k.sub}</div>
    <div className="bigfoot"><Chip k={k.basis} /><details className="why"><summary>Why</summary><p>{k.why}</p></details></div>
  </div>;
}

export default function GuideView({ g, share, openAll }) {
  g = { ...g, so_what: soWhat(g) };
  const gl = termsIn([g.about, g.setup_kind, g.verdict_why, g.so_what, JSON.stringify(g.faq), JSON.stringify(g.auth || ''), JSON.stringify(g.steps)].join(' '));
  const Sec = (p) => SecBase({ ...p, all: openAll });
  const d = g.difficulty, K = Object.fromEntries(g.kpis.map(k => [k.id, k]));
  const hero = ['setup', 'wait', 'effort'].map(i => K[i]).filter(Boolean);
  const cards = g.kpis.filter(k => !['setup', 'wait', 'effort'].includes(k.id));
  const kb = [
    ...g.blockers.map(b => ({ kind: 'blocker', title: b.blocker, text: `${b.blocker}. ${b.what_to_do}`, tag: 'b-docs', label: 'Official docs', source: b.source })),
    ...g.requirements.map(r => ({ kind: 'req', text: r.text, tag: 'b-docs', label: 'Official docs', source: r.source })),
    ...g.faq.map(f => ({ kind: 'faq', text: `${f.q} ${f.a}`, tag: 'b-docs', label: 'Official docs', source: f.source })),
    ...g.evidence.map(e => ({ kind: 'ev', text: e.quote, tag: 'b-docs', label: 'Official docs', source: e.url })),
    ...g.community.map(c => ({ kind: 'com', text: c.title, tag: 'b-comm', label: 'Community reports', source: c.url })),
    ...g.unverified.map(u => ({ kind: 'unv', text: 'Not found: ' + u, tag: 'b-none', label: 'Not found' })),
  ];
  return <>
    <div className="checked"><span>Last checked: <b>{g.checked_at || 'unknown'}</b></span><span className="small mut">{g.tier === 'A' ? 'Read by hand against the provider docs.' : 'Generated live from the provider docs on that date.'} Docs change, so re-check before you rely on this.</span></div>
    <div className="herotitle"><span className="hid"><Logo domain={domainOf(g)} name={g.name} size={44} /><h1>{g.name}</h1></span><span className={'verdict'}>{d.label}{d.level ? ` \u00b7 ${d.level}/5` : ''}</span></div>
    <div className="herotags"><span className="chip2 b-none">{g.category}</span><span className="chip2 b-none">{g.auth_type}</span><span className="chip2 b-none">{g.tier === 'A' ? 'Checked by hand' : 'Generated live'}</span></div>
    <div className="herocards">
      <div className="hcard"><h2>What the app is</h2><p><Gloss text={g.about || `${g.name} is the app you want to connect. No description was found.`} />{g.about_source && <> <Src u={g.about_source} /></>}</p></div>
      <div className="hcard"><h2>What setup means</h2><p><Gloss text={g.setup_kind || 'Not found.'} /></p></div>
      <div className={'hcard vcard wide t-' + (d.level >= 4 ? 'red' : d.level === 3 ? 'amber' : d.level ? 'green' : 'grey')}><h2>Verdict: {d.label}</h2><p><Gloss text={g.verdict_why || g.headline} /></p><p className="sowhat"><b>What this means if you are building a connector.</b> <Gloss text={g.so_what} /></p>
        <details className="why how"><summary>How these numbers are worked out</summary>
          <p><b>Setup time</b> my estimate of your hands-on time to register the app and wire the login. About 20 to 45 minutes with no review, 40 to 90 minutes if a review form is involved. Nobody timed it.</p>
          <p><b>Approval wait</b> a review time quoted in the docs if there is one, otherwise a community report, otherwise "Not found". Typical is the midpoint of the range, and the slow case is the top of it.</p>
          <p><b>Your total effort</b> 0.5 h to create the app, plus 1 h for a privacy policy and support page, 1.5 h for a demo video, 1 h for domain checks, 1 h for the review form and 4 h for a security assessment. Each part counts only if the docs mention it.</p>
          <p><b>Difficulty</b> starts at 1. Add 1 for each: review mentioned, review before publishing, review time in weeks or unknown, a security assessment, a partner or request-access gate. Maximum 5.</p>
          <p><b>Agent can do</b> the share of setup tasks an agent can handle (drafting, reading docs, tracking). Signing in, copying secrets, paying and submitting stay with you.</p>
          <p><b>Confidence</b> High needs 6 or more official pages and a community post or live test. Medium needs 3 pages. Otherwise Low.</p>
          <p className="small mut">Hand-checked guides use the same labels, but I read the docs myself to set the numbers. See How it works for the full rules.</p>
        </details></div>
    </div>
    <div className="bigrow">{hero.map(k => <Big key={k.id} k={k} />)}</div>
    <div className="kpirow">{cards.map(k => <Card key={k.id} k={k} />)}</div>
    <GuideTools g={g} />
    <p className="small mut">The setup time, effort and typical wait are my estimates (the label on each card says so). The slow-case wait is quoted from the docs where a source is linked.</p>

    {g.auth && <Sec title="Authentication: keys and scopes" count={g.auth.type} open id="auth">
      <Tabs tabs={[
        { id: 'cred', label: 'Credentials', count: g.auth.credentials.length, content: <div className="rows">{g.auth.credentials.length ? g.auth.credentials.map(c => <div className="row2" key={c.name}><div><b>{c.name}</b>{c.secret && <span className="secret">secret</span>}<div className="mut small"><Gloss text={c.means} /></div></div><div className="small mut">{c.where}</div></div>) : <p className="mut">No credentials found in the pages read.</p>}</div> },
        { id: 'scopes', label: 'Scopes', count: g.auth.scopes.length, content: <><p className="small mut">A scope is one permission your app asks the user for. Ask for as few as you can.</p><div className="rows">{g.auth.scopes.length ? g.auth.scopes.map(sc => <div className="row2" key={sc.name}><div><code>{sc.name}</code><div className="mut small">{sc.means}</div></div><div className="small mut">{sc.needed_for ? `for ${sc.needed_for} ` : ''}<Src u={sc.source} /></div></div>) : <p className="mut">No scope names found in the pages read.</p>}</div></> },
        { id: 'other', label: 'Auth type and notes', content: <><p><b>{g.auth.type}.</b> <Gloss text={g.auth.summary} /> <Chip k="docs" /><Src u={g.auth.source} /></p>{g.auth.note && <p className="small">{g.auth.note}</p>}</> },
      ]} />
    </Sec>}

    <Sec title="Setup and connector details" count="steps, actions, triggers, blockers, requirements, FAQs" open id="details">
      <Tabs tabs={[
        { id: 'steps', label: 'Setup steps', count: g.steps.length, content: g.steps.length ? <Steps slug={g.slug} steps={g.steps} /> : <p className="mut">The docs I read had no numbered setup steps. Open the sources below for the real procedure.</p> },
        { id: 'actions', label: 'Actions', count: g.tools.length, content: g.tools.length ? <><p className="small mut">An <b>action</b> is something your app tells {g.name} to do.</p><div className="cards2">{g.tools.map(t => <div className="mini" key={t.name}><code>{t.name}</code><p>{t.means}</p><div className="small mut">needs {t.scope}{t.limit ? ` \u00b7 ${t.limit}` : ''} <Src u={t.source} /></div></div>)}</div>{g.actions_note && <p className="small mut">{g.actions_note}</p>}</> : <p className="mut">No actions were found in the pages read.</p> },
        { id: 'triggers', label: 'Triggers', count: g.triggers.length, content: g.triggers.length ? <><p className="small mut">A <b>trigger</b> is {g.name} telling your app that something happened, so your app does not have to keep asking.</p><div className="cards2">{g.triggers.map(t => <div className="mini" key={t.name}><code>{t.name}</code><p>{t.means}</p><div className="small mut">needs {t.scope} <Src u={t.source} /></div></div>)}</div></> : <p className="mut">No triggers were found in the pages read.</p> },
        { id: 'blockers', label: 'Blockers', count: g.blockers.length, content: g.blockers.length ? g.blockers.map((b, i) => <div className="mini" key={i}><b>{b.blocker}</b><p><Gloss text={b.what_to_do} /> <Chip k="docs" /><Src u={b.source} /></p></div>) : <p className="mut">No common blockers were found in the pages read.</p> },
        { id: 'req', label: 'Requirements', count: g.requirements.length, content: g.requirements.length ? <ul>{g.requirements.map((r, i) => <li key={i}><Gloss text={r.text} /> <Src u={r.source} /></li>)}</ul> : <p className="mut">No requirements list was found in the pages read.</p> },
        { id: 'faq', label: 'FAQs', count: g.faq.length, content: g.faq.length ? g.faq.map((f, i) => <details className="faq" key={i}><summary>{f.q}</summary><p><Gloss text={f.a} /> <Chip k={f.basis || 'docs'} /><Src u={f.source} /></p></details>) : null },
      ]} />
    </Sec>

    {g.alternatives && g.alternatives.length > 1 && <Sec title="Which route is best for you?" count={`${g.alternatives.length} routes`}><Alternatives options={g.alternatives} /></Sec>}

    {g.peers.length > 0 && <Sec title="Alternatives" count={`${g.peers.length} similar apps`} open id="alternatives"><Compare self={rowOf(g)} peers={g.peers} category={g.category} /></Sec>}

    <Sec title="Stuck? Ask this guide"><Chat kb={kb} name={g.name} /></Sec>

    {gl.length > 0 && <Sec title="Plain-words glossary" count={`${gl.length} terms`}><dl className="small">{gl.map(([t, d]) => <div key={t} style={{ margin: '6px 0' }}><dt><b>{t}</b></dt><dd style={{ margin: 0 }}>{d}</dd></div>)}</dl></Sec>}

    <Sec title="Evidence and sources" count={`${g.sources.length} pages`}>
      <h3>Live tests</h3>
      {g.tested.length ? <ul>{g.tested.map((t, i) => <li key={i}><Chip k="test" /> {t.what}{t.result && <> {'\u2192'} {t.result}</>} <span className="mut small">{t.date}</span></li>)}</ul> : <p className="mut small">No live test was possible.</p>}
      {g.evidence.length > 0 && <><h3>Quoted from official docs</h3>{g.evidence.map((e, i) => <div className="mini small" key={i}><Chip k="docs" /> {e.topic}: {'\u201c'}{e.quote}{'\u201d'} <Src u={e.url} /></div>)}</>}
      {g.community.length > 0 && <><h3>Community reports</h3>{g.community.map((c, i) => <div className="mini small" key={i}><Chip k="community" /> {c.where}{c.scope && c.scope !== 'this app' ? ` (${c.scope})` : ''}: {c.title} <Src u={c.url} /></div>)}</>}
      <h3>Not found</h3>
      <ul>{g.unverified.map((u, i) => <li key={i}><Chip k="none" /> {u}</li>)}</ul>
      <h3>All sources</h3>
      <ul className="small">{g.sources.map((s, i) => <li key={i}><a href={s} target="_blank" rel="noopener">{s}</a></li>)}</ul>
    </Sec>
    <div className="unk" id="unknowns"><h3>Known unknowns</h3><p className="small mut">Things I could not find or check for this guide, and why. Treat each as open.</p><ul>{g.unverified.map((u, i) => <li key={i}>{u}</li>)}{!g.unverified.length && <li>Nothing flagged, but docs change. Re-check before you rely on this.</li>}</ul></div>
    {share && <p className="small mut">This link holds the whole guide inside the URL; nothing is stored on a server.</p>}
  </>;
}

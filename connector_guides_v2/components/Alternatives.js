'use client';
import { useState } from 'react';
import { PRESETS, scoreAll, LAMBDA } from '@/lib/score';
export default function Alternatives({ options }) {
  const [p, setP] = useState('fastest');
  const ranked = scoreAll(options, PRESETS[p].w);
  const close = ranked.length > 1 && ranked[0].adj - ranked[1].adj < 5;
  return <>
    <div className="bar">{Object.entries(PRESETS).map(([k, v]) => <button key={k} className={'chip' + (p === k ? ' on' : '')} aria-pressed={p === k} onClick={() => setP(k)}>{v.label}</button>)}</div>
    {ranked.map((o, i) => <div key={o.name} className={'card' + (i === 0 ? ' best' : '')}>
      <div className="alt"><div><b>{i === 0 ? 'Best for ' + PRESETS[p].label.toLowerCase() + ': ' : ''}{o.name}</b><div className="small mut">{o.note}</div></div><div className="score">{o.adj}</div></div>
      <div className="small mut" style={{ marginTop: 6 }}>T {o.T}d · E {o.E}h · risk {o.R} · coverage {o.C} · reach {o.U} · ongoing cost {o.K} · confidence {o.conf} · score before penalty {o.base}</div>
    </div>)}
    {close && <p className="small"><b>Close call:</b> the top two are within 5 points. The preset you picked decides it.</p>}
    <details><summary className="small">Formula and weights</summary>
      <pre className="f">{`Score = 100 x ( wT(1-T/Tmax) + wE(1-E/Emax) + wR(1-R) + wC*C + wU*U + wK(1-K) )
Adjusted = Score - ${LAMBDA} x (1 - confidence) x 100
Tmax and Emax are the worst values among the options shown.
Weights for "${PRESETS[p].label}": ${Object.entries(PRESETS[p].w).map(([k, v]) => 'w' + k + '=' + v).join(', ')}`}</pre>
      <p className="small mut">Inputs are mostly estimates (tagged in each note). Weights and the {LAMBDA} penalty are starting values, not measured. Change the preset to see the ranking move.</p></details>
  </>;
}

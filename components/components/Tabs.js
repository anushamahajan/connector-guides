'use client';
import { useState } from 'react';
// Tabs whose panels are rendered on the server and passed in. Only the active panel shows.
export default function Tabs({ tabs }) {
  const shown = tabs.filter(t => t.content);
  const [a, setA] = useState(shown[0]?.id);
  const cur = shown.find(t => t.id === a) || shown[0];
  if (!cur) return null;
  return <div className="tabs">
    <div className="tabbar" role="tablist">{shown.map(t => <button key={t.id} role="tab" aria-selected={t.id === cur.id} className={'tab' + (t.id === cur.id ? ' on' : '')} onClick={() => setA(t.id)}>{t.label}{t.count != null && <em>{t.count}</em>}</button>)}</div>
    <div className="tabpanel" role="tabpanel">{cur.content}</div>
    {/* all panels are kept for printing and PDF export */}
    <div className="printonly">{shown.filter(t => t.id !== cur.id).map(t => <div key={t.id}><h3>{t.label}</h3>{t.content}</div>)}</div>
  </div>;
}

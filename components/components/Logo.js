'use client';
import { useEffect, useRef, useState } from 'react';
// The provider's own favicon from its site, with a letter avatar if it is missing or fails to load. Nothing is stored.
const HUES = [210, 150, 20, 280, 340, 40, 180, 100];
export default function Logo({ domain, name, size = 44 }) {
  const [bad, setBad] = useState(false);
  const ref = useRef(null);
  // The image can fail before the page is interactive, so check once it is.
  useEffect(() => { const i = ref.current; if (i && i.complete && i.naturalWidth === 0) setBad(true); }, [domain]);
  const letter = (name || '?').trim().charAt(0).toUpperCase() || '?';
  const hue = HUES[[...(name || '?')].reduce((a, c) => a + c.charCodeAt(0), 0) % HUES.length];
  const box = { width: size, height: size, borderRadius: Math.round(size / 4), flex: 'none' };
  if (!domain || bad) return <span aria-hidden="true" className="logo logo-fb" style={{ ...box, background: `hsl(${hue} 60% 92%)`, color: `hsl(${hue} 55% 28%)`, fontSize: Math.round(size * 0.5) }}>{letter}</span>;
  return <img ref={ref} className="logo" alt="" aria-hidden="true" width={size} height={size} style={box} loading="lazy" referrerPolicy="no-referrer" src={`https://${domain}/favicon.ico`} onError={() => setBad(true)} />;
}

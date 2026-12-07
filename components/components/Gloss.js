import { glossParts } from '@/lib/glossary';
// Text with a dotted-underline definition on the first use of each jargon term.
export default function Gloss({ text }) {
  return <>{glossParts(text).map((p, i) => p.term ? <abbr key={i} className="gl" title={p.def} tabIndex={0}>{p.term}</abbr> : <span key={i}>{p.t}</span>)}</>;
}

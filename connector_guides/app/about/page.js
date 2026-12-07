export const metadata = { title: 'How it works' };
export default function About() {
  return <>
    <h1>How it works</h1>
    <p>Hand-checked guides were read against the provider's own docs and probed with a few harmless requests. Typing a new app runs the same reader on its public docs and returns a guide with a lower confidence label.</p>
    <h2>Source order</h2>
    <p>1. Official docs. 2. User reports of mistakes. 3. Forums and timelines for approval waits. Each field falls through to the next source only if the one above has nothing. Only tier 1 is built into the generator today.</p>
    <h2>What the labels mean</h2>
    <p><span className="tag t-doc">doc</span> quoted from provider docs. <span className="tag t-test">tested</span> a real request I ran. <span className="tag t-est">estimate</span> my guess, with no source. <span className="tag t-unv">unverified</span> could not be checked.</p>
    <h2>Known limits</h2>
    <ul>
      <li>Setup times and effort scores are estimates. No real OAuth app was created.</li>
      <li>The generator can miss docs that only render with JavaScript, and it can under-rate apps whose review rules sit in a separate policy page. It rates Zoom as Easy, which is probably too low.</li>
      <li>The blocker chat is keyword lookup over a guide's own items, not a language model.</li>
      <li>Shared links for generated guides carry the whole guide in the URL, so they can be long.</li>
    </ul>
  </>;
}

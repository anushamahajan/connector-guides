export const metadata = { title: 'How it works' };
const Code = ({ children }) => <pre className="f">{children}</pre>;
export default function About() {
  return <>
    <h1>How it works</h1>
    <p>This tool answers one question for a first-time developer: <b>how hard is it to get an OAuth app for this product working and approved, how long will it take, and who has to do what?</b> It was built from a product thinking exercise first (the PRD), then turned into rules. This page shows the rules, so you can check any number you see.</p>

    <h2>1. The problem and who it is for</h2>
    <p>A team that builds connectors to other apps has to register an app with each provider. Providers differ a lot: some take 10 minutes, some want a security audit and a month. Today this knowledge sits in scattered docs and forum threads. The reader is a developer or product manager who has never done it for this provider, and needs a plan, not a docs tour.</p>
    <p>Goals: a decision in one screen, every number traceable, and a clear line between what an agent can do and what a person must do. Not goals: creating real apps, submitting anything, or storing anyone's credentials.</p>

    <h2>2. Where the information comes from</h2>
    <p>Sources are read in this order. A field falls to the next source only if the one above has nothing.</p>
    <ol>
      <li><b>Official docs</b> of the provider (developer docs, support pages, policy pages).</li>
      <li><b>User reports of mistakes</b>: Stack Overflow questions, GitHub issues and Hacker News posts that mention the app and OAuth, review or verification.</li>
      <li><b>Forums and timelines</b> for how long approval really takes, used only when the docs give no time.</li>
    </ol>
    <p>No connector-platform marketing pages are used. When you type a new app, the generator does this live: it finds the official site through Wikipedia and Wikidata, crawls likely developer-docs pages and the pages they link to about review and publishing, then searches the three community sources. If a search key is set on the server, it also runs a general web search.</p>

    <h2>3. What each label means</h2>
    <ul>
      <li><b>Official docs</b>: quoted or read from the provider's own pages. A source link is shown.</li>
      <li><b>Community reports</b>: a person said so on a public forum. One report is weak evidence.</li>
      <li><b>Live test</b>: I sent a real harmless request, for example to the public authorize address with a made-up client ID, and recorded the reply.</li>
      <li><b>My estimate</b>: a number I computed from a rule below. Nobody timed it.</li>
      <li><b>Not found</b>: I looked and the sources read did not say. This is not proof it does not exist.</li>
    </ul>

    <h2>4. How each number is worked out</h2>
    <h3>Setup time</h3>
    <p>Your hands-on time to register the app and wire the login. Generated guides use 20 to 45 minutes when no review is found and 40 to 90 minutes when a review form is involved. Hand-checked guides use my own reading of the steps. It is an estimate.</p>
    <h3>Approval wait</h3>
    <p>From the docs if they quote a time in days, weeks or months. If not, from a community report. If neither, "Not found". Typical is the middle of the time range found, and the slow case is the top of the range. Docs rarely give an average, so typical is a guess.</p>
    <h3>Your total effort</h3>
    <Code>{`effort (hours) = 0.5                         create the app
  + 1    if a privacy policy, terms or support page is required
  + 1.5  if a demo video is required
  + 1    if domain verification is required
  + 1    if there is a review form to fill and answer
  + 4    if a security assessment is mentioned
Each line counts only if the docs mention it.`}</Code>
    <h3>Difficulty (1 to 5)</h3>
    <Code>{`score = 1
  +1 if the docs mention review, verification or approval
  +1 if the review happens before you can publish or list
  +1 if review time is in weeks or months, or no time is published
  +1 if a security assessment, audit or yearly re-check is mentioned
  +1 if there is a partner program or a request-access gate
level = min(5, score)
1 Instant, 2 Easy, 3 Moderate, 4 Hard, 5 Very hard
If fewer than 3 documentation pages could be read, the level is "Unclear".`}</Code>
    <h3>Agent can do</h3>
    <Code>{`agent share = weight of tasks an agent can do / weight of all tasks
Agent: read docs, draft names and descriptions, test public login addresses, draft policy text, track review status.
You: sign in (identity, terms, MFA), copy secrets, record the video, host pages, submit, pay.`}</Code>
    <h3>Confidence</h3>
    <p>High: 6 or more official pages and at least one community post or live test. Medium: 3 or more official pages. Low: fewer than 3.</p>
    <h3>Review needed, Cost</h3>
    <p>Review is "Yes" when review language about publishing or verification appears in the docs. Cost is "May cost" when the docs mention a fee near words like review, assessment or listing. Both are found by matching sentences, so they can be wrong.</p>

    <h2>5. Route score (when a product has more than one way in)</h2>
    <p>Some products offer more than one way in. Each way gets a score out of 100. It rewards a short time until you are live, little effort, a low chance of being turned down, more features, more users reachable and a low ongoing cost. Then it takes points off when I am less sure of the facts. The buttons (fastest, cheapest, widest reach, safest) change how much each of those counts.</p>
    <p>How much each one counts, and the penalty for low confidence, are starting values I chose. They are not measured.</p>

    <h2>6. Alternatives and comparison</h2>
    <p>The list of similar apps comes from a built-in set of well-known apps per category (video meetings, team chat, project management, code hosting and so on). It is curated by hand, not discovered live, because free web search is not reliable. Clicking an alternative runs the same live research on that app and adds a column to the table. Hand-checked apps reuse their stored guide. The best value in each row is highlighted.</p>

    <h2>7. Library priority score</h2>
    <p>The priority score is out of 100. Half of it comes from demand and half from how painless the setup is. Setup pain goes up when the difficulty is higher and when the typical approval wait is longer (waits count up to 30 days).</p>
    <p>Demand (1 to 5) is my estimate of how often teams ask for that connector. It is not measured, and apps I have not rated get 3. A high priority means many teams want it and setup is not painful.</p>

    <h2>8. Reporting wrong information</h2>
    <p>Every guide shows when it was last checked and has a "Report wrong info" form. Reports go to the server log, and to a webhook if the site owner sets one. Nothing is changed automatically; a person reads the report and fixes the guide.</p>
  </>;
}

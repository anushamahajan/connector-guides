# connector_guides

A web app that answers: how hard is it to get an OAuth app working and approved for a given product, how long will it take, and who has to do what.

- Library of guides with filters (category, auth type, difficulty, review, cost, setup time, approval wait, agent share) and sorts (easiest, fastest approval, least effort, highest priority).
- Each guide: what the app is, what setup means in plain words, a verdict, big setup-time / approval-wait / effort numbers, five more KPI cards, auth details (credentials and scopes), setup steps, connector actions and triggers, blockers, FAQs, known unknowns, a plain-words glossary, sources, last-checked date, Markdown export, Save as PDF, and a "Report wrong info" form.
- Alternatives: similar apps for the same job. Click one to research it live and compare setup time, approval wait, effort, difficulty, review, cost, agent share and best outcome.
- Type any app into the search bar: the server researches it live and returns a guide.
- "How it works" page: sources, labels, every formula.

## Run

```
npm install
npm run dev        # http://localhost:3000
npm test
npm run build && npm start
```

## Deploy to Vercel

Import the repo as a Next.js project. No environment variable is required. Optional:

| Variable | Use |
|---|---|
| `BRAVE_API_KEY` or `TAVILY_API_KEY` | adds general web search to live research |
| `LLM_API_KEY` | adds a plain-language summary drafted from the quoted evidence |
| `REPORT_WEBHOOK_URL` | forwards "Report wrong info" submissions (otherwise they go to the server log) |

No credentials are stored in this repo.

## How a live guide is made

1. Find the official site through Wikipedia and Wikidata (with a retry), or use a curated docs host for well-known apps.
2. Crawl likely developer-docs pages and the review, publishing and partner pages they link to.
3. Search community sources: Stack Overflow, Hacker News, GitHub issues.
4. Pick out review rules, durations, requirements, scopes, actions and triggers by pattern.
5. Compute the numbers by the rules on the How it works page. Each card says whether its basis is official docs, community reports, a live test, my estimate, or not found.

## Source order

1. Official docs. 2. User reports of mistakes. 3. Forums and timelines for approval waits.

## Status: tested vs not tested

Tested locally: unit tests (8 pass), production build, live generation for Google Meet, Asana, Trello, Discord, Linear, Airtable, Zoom, Microsoft Teams, Google Chat; comparison table; library filters; screenshots.

Not tested or known limits:
- Behaviour on Vercel (outbound requests, the 60 second function limit, IP blocking by providers).
- Docs that render only with JavaScript are missed. The guide then says "Unclear" (the live guides for some apps may do this).
- Scopes, actions and triggers for generated guides are matched by pattern and are not complete.
- Alternatives come from a built-in list of well-known apps per category, not live discovery.
- Setup time, effort, typical wait and demand scores are estimates. No real OAuth app was created or submitted.
- "Ask this guide" is keyword lookup, not a language model.

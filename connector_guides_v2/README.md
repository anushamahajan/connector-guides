# OAuth Path

Live site: https://connectorguides.vercel.app

A web app that answers one question for a developer building connectors to other apps: how hard is it to get an OAuth app working and approved for a given product, how long will it take, and who has to do what.

## What it does

- **Library.** Cards for each app with a difficulty rating, a logo, plain tags (Fast setup, No review, Free, Review needed, Hard approval, Agent-friendly and more) and quick filters. You can also filter by category, auth type, difficulty, review, cost, setup time and approval wait, and sort by easiest, fastest approval, least effort or highest priority.
- **Guide page.** What the app is, what setup means in plain words, a verdict, setup time, approval wait and effort, extra number cards, login details (credentials and permissions), setup steps, actions and triggers, common blockers, FAQs, things I could not find, a glossary, and sources. Export Markdown, Save as PDF, Report wrong info and the last-checked date sit in the top bar of each guide.
- **Any app.** Type an app name or website in the search box and the server reads its public docs and builds a guide.
- **Alternatives.** Similar apps for the same job. Click one to research it and compare it side by side.
- **How it works.** The sources, the labels and every rule behind the numbers, in plain words.

Every number says where it came from: official docs, community reports, a live test, my estimate, or not found.

## Run it

```
npm install
npm run dev        # http://localhost:3000
npm test
npm run build && npm start
```

## Deploy to Vercel

This repo keeps the app in the `connector_guides_v2` folder. Import the repo as a Next.js project and set **Root Directory** to `connector_guides_v2`. No environment variable is needed. Optional ones:

| Variable | Use |
|---|---|
| `BRAVE_API_KEY` or `TAVILY_API_KEY` | adds general web search when researching an app |
| `LLM_API_KEY` | adds a short plain-language summary written from the quoted evidence |
| `REPORT_WEBHOOK_URL` | forwards "Report wrong info" messages (otherwise they go to the server log) |

No credentials are stored in this repo.

## How a guide for a typed app is made

1. Find the official site, or use a known docs address for well-known apps.
2. Read the developer docs and the review, publishing and partner pages they link to.
3. Read community posts (Stack Overflow, Hacker News, GitHub issues).
4. Pick out review rules, waiting times, requirements, permissions, actions and triggers by matching sentences.
5. Work out the numbers with the rules on the How it works page.

## Source order

1. Official docs. 2. People's reports of mistakes. 3. Forums and timelines, for approval waits.

## Good to know

- Setup time, effort, typical wait and demand are estimates.
- Docs that only appear with JavaScript are missed, and the guide then says "Unclear".
- Permissions, actions and triggers in generated guides are matched by pattern and are not a complete list.
- Similar apps come from a built-in list, not a live search.
- The "Ask this guide" box is keyword lookup, not a chatbot.
- Tested: unit tests (8 pass), production build, and generated guides for a range of apps. Not tested: behaviour on Vercel under load (outbound requests, the 60 second function limit, sites that block servers).

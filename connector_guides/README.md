# connector_guides

Look up an app and get a sourced guide to creating an OAuth app and getting it approved: how hard it is, how long it takes, what blocks people, what an agent can do and where you take over. Type any app name or URL and the site builds a guide live from the provider's public docs.

Every claim is labelled: **doc** (quoted from provider docs, with a link), **tested** (a real request I ran), **estimate** (my guess), or **unverified**.

## What's in it

- `/` library of 8 guides, search box for any app, filters (fastest, least effort, no review, no security assessment, free, agent-doable)
- `/guide/<slug>` a guide: difficulty, time bar, route comparison, checkable steps, requirements, blockers, evidence
- `/g/<token>` a generated guide. The guide is compressed into the URL, so shared links need no database
- `/api/generate` streams progress for a new app (server-sent events), then returns the share token
- GitHub, Notion, Slack, Gmail and LinkedIn are hand-checked against provider docs. Zoom, Linear and Airtable are auto-generated and say so.

## Run it

```
npm install
npm run dev      # http://localhost:3000
npm test
```

## Deploy to Vercel

1. Push this folder to a GitHub repo (name it `connector_guides`).
2. On vercel.com choose Add New, Project, import the repo. Framework is detected as Next.js. No build settings to change.
3. No environment variables are required.
4. Optional: `LLM_API_KEY` (plus `LLM_BASE_URL`, `LLM_MODEL`) adds a short plain-language summary to generated guides. Without it the site works the same, using plain extraction.
5. `/api/generate` runs up to 60 seconds. Vercel's free plan allows this. On older plan limits, set a lower `maxDuration` in `app/api/generate/route.js`.
6. For a private review, turn on Deployment Protection in the project's settings.

## How it was checked, and what wasn't

Tested:
- Production build passes. Library, guide pages and about page return 200.
- Live generation run for Asana: finished in about 4 seconds and the share link opened as a full guide.
- Unit tests (4) for extraction helpers, share-token round trip, scoring, and that each guide has sources and an unverified list.
- Pages looked at in a headless browser at desktop width (library and a guide).

Not checked:
- Setup times and effort numbers are estimates. No real OAuth app was created or submitted at any provider.
- The route-comparison weights and the 0.3 confidence penalty are starting values, not measured.
- Auto-generated guides can miss docs that need JavaScript to render, and can under-rate apps. Zoom is rated Easy, which is probably too low.
- The "stuck?" box is keyword lookup over a guide's own sourced items, not a language model.
- Community reports and approval-wait timelines (sources 2 and 3) are not searched yet. Only official docs are.
- Mobile layout and other browsers were not tested. Not deployed anywhere yet, so behaviour on Vercel is unverified.

No credentials are in the repo.

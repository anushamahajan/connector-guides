# OAuth Path

Live site: https://connectorguides.vercel.app

A web app that shows how hard it is to get an OAuth app working and approved for a given product, how long it takes, and who has to do what. Each guide is sourced, and every number says whether it came from official docs, community reports, a live test, my estimate, or was not found.

The app lives in the [`connector_guides_v2`](connector_guides_v2) folder. Its README has the full feature list, how to run it, and how it works.

## Run it

```
cd connector_guides_v2
npm install
npm run dev        # http://localhost:3000
```

## Deploy to Vercel

Import this repo as a Next.js project and set **Root Directory** to `connector_guides_v2`. No environment variable is needed. No credentials are stored in this repo.

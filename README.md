# OAuth Path

How hard is it to get your OAuth app approved?

Live site: https://connector-guides.vercel.app

## Problem

If you build a connector to another app, the slow part is often not the code. It is getting the OAuth app set up and approved. Every provider does it differently. Some give you a client ID in ten minutes. Others want a review, a security check or a partner program, and the wait can be weeks. The facts are spread across developer docs, policy pages and forum posts, and nobody tells you up front how hard it will be, how long it will take, or which steps a person has to do by hand.

## Solution

OAuth Path gives a sourced guide for any app. It says how hard the setup is, how long it takes, what can block you, and where an agent stops and you take over. Every claim says where it came from: official docs, community reports, a live test, my estimate, or not found. Type an app name or website and the server reads its public docs and builds a new guide in about 30 seconds.

## KPIs

Each guide shows eight cards. Every card has a value, a one-line reason and a label for where it came from.

- **Setup time.** How long it takes you to create the app and the login flow. My estimate from the steps found.
- **Approval wait.** How long a review takes, or "None" if there is no review. Taken from the docs when they say, otherwise "Not found".
- **Your total effort.** Hands-on time, including policy pages, forms and review prep. My estimate.
- **Difficulty.** A score from 1 to 5 from what the docs say about review, gated access and security checks.
- **Review needed.** Yes, No or Unclear, from the docs.
- **Cost.** Free or may cost, from the docs.
- **Agent can do.** The share of setup tasks an agent can do. The rest (signing in, copying secrets, submitting) need a person.
- **Confidence.** High, Medium or Low, from how many official pages and community reports were found.

## Components

- **Library.** Cards for each app with a difficulty bar, a logo, plain tags (Fast setup, No review, Free, Review needed, Hard approval and more) and quick filter buttons. You can also filter by category, auth type, difficulty, review, cost, setup time and approval wait, and sort the list.
- **Guide page.** What the app is, what setup means in plain words, a verdict, the eight KPI cards, login details (credentials and permissions), setup steps, actions and triggers, common blockers, questions and answers, things I could not find, a glossary and sources. Export Markdown, Save as PDF, Report wrong info and the last-checked date sit in the top bar.
- **Guide generator.** Finds the official site, reads the developer docs and the review pages they link to, reads community posts, picks out the rules, and works out the numbers.
- **Alternatives and compare.** Similar apps for the same job. Click one to research it and compare it side by side.
- **Ask this guide.** A search box that looks up answers in the guide.
- **How it works page.** The sources, the labels and every rule behind the numbers, in plain words.

## Sources

Sources are read in this order, and a field moves to the next source only when the one above has nothing.

1. **Official docs** of the provider: developer docs, support pages and policy pages.
2. **People's reports of mistakes:** Stack Overflow questions, GitHub issues and Hacker News posts that mention the app and OAuth, review or verification.
3. **Forums and timelines** for how long approval really takes, used only when the docs give no time.

Labels on every number: Official docs, Community reports, Live test, My estimate, Not found.

## Screenshots

| Library | Guide |
|---|---|
| ![Library](docs/screenshots/library.jpg) | ![GitHub guide](docs/screenshots/guide-github.jpg) |

A guide generated live from a typed website:

![asana.com guide](docs/screenshots/guide-live-asana.jpg)

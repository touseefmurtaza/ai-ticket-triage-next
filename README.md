# AI Ticket Triage Next

Next.js prototype for AI-assisted support operations. It reads a support queue and, for each ticket, has Claude pick a category, priority, and owner, explain why, and draft a first reply.

## How it works

- `lib/llm-triage.ts` sends each ticket to Claude (`claude-opus-5-5`) and asks for its answer as JSON matching a Zod schema. The API enforces the schema, and the SDK validates the response again before it reaches the UI, so the dashboard never has to parse free text.
- Without `ANTHROPIC_API_KEY`, or if a call fails, it falls back to the keyword rules in `lib/triage.ts`. Each ticket card shows whether Claude or the rules produced it, so the fallback is never mistaken for model output.
- The sample queue is triaged at build time and refreshed at most once a day (`revalidate`), so a deployed demo doesn't call the API on every page view.
- Server-side refusal fallback is on, so if Claude Opus 5.5 declines a request, the API retries it on another model instead of failing.

## Stack

- Next.js App Router
- React + TypeScript
- Anthropic TypeScript SDK with structured outputs (Zod)

## Features

- Ticket category detection for billing, reliability, access, product, and security issues
- Priority scoring based on customer plan, sentiment, incident type, and ticket age
- Suggested owner routing across support, success, engineering, and security
- Draft first-response generation
- Responsive dashboard UI for queue review

## Run locally

```bash
npm install
export ANTHROPIC_API_KEY=sk-ant-...   # optional; without it you get the rule-based fallback
npm run dev
```

Open `http://localhost:3000`.

## API

```bash
curl http://localhost:3000/api/triage
```

## Next steps

- Add a small labeled ticket set and an eval script to track category and owner accuracy
- Add persistence with Postgres or SQLite
- Add queue filters, assignment states, and SLA tracking
- Add authentication for support teams

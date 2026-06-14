# AI Ticket Triage Next

Next.js prototype for AI-assisted support operations. It analyzes a support queue, classifies customer intent, assigns priority, recommends an owner, estimates confidence, and drafts a first reply.

## Stack

- Next.js App Router
- React + TypeScript
- API route for triage data
- Deterministic AI-style classification logic that can be replaced with an LLM provider

## Features

- Ticket category detection for billing, reliability, access, product, and security issues
- Priority scoring based on customer plan, sentiment, incident type, and ticket age
- Suggested owner routing across support, success, engineering, and security
- Draft first-response generation
- Responsive dashboard UI for queue review

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## API

```bash
curl http://localhost:3000/api/triage
```

## Next steps

- Replace `lib/triage.ts` heuristics with OpenAI structured outputs
- Add persistence with Postgres or SQLite
- Add queue filters, assignment states, and SLA tracking
- Add authentication for support teams

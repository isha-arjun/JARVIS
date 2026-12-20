# JARVIS — Personal Intelligence

**Live:** https://jarvis-isha.vercel.app

A web command center and early desktop companion for voice-led reasoning and simulation: “Think out loud. Ask questions. Run simulations.”

## What it does

- Natural-language command entry, with browser speech input and British English speech output using available system voices.
- **AI chat + simulation planning** via a serverless API route (`api/chat.ts`) backed primarily by Groq (`openai/gpt-oss-20b`), with OpenRouter as an automatic fallback if Groq is unavailable or cannot produce a valid response. JARVIS either answers, asks one clarifying question, or returns a simulation model spec — it does not execute external actions.
- **Voice transcription** via `api/transcribe.ts` (Deepgram Nova-3), with rate limiting on both API routes.
- **Monte Carlo simulation engine** (`src/engine/universal.ts`): variables with fixed / uniform / normal / triangular / bernoulli distributions and a safe arithmetic formula parser (no arbitrary code execution), run locally in the browser for 1,000–100,000 trials, with percentile, probability-positive, and sensitivity results.
- Eight first-pass simulation templates: advertising, business, growth, pricing, project delivery, conversion funnels, risk, and abstract population dynamics — plus a custom model lab for defining your own variables and formula.
- User-approved persistent memories can be passed as context to the chat API.
- Electron desktop shell (`desktop/`) with a global show/hide shortcut, and an optional local Ollama bridge (see below).

## Important boundaries

Simulation results are illustrative models built from stated assumptions — not predictions or guarantees. JARVIS does not send messages, spend money, launch campaigns, or perform write actions in other apps. Gmail is a read-only connection and is only queried when the user explicitly asks.

The website cannot listen for a wake word globally or while closed. The desktop shell supports a global keyboard shortcut; local wake-word detection and a secure tool/action layer are planned follow-on components.

## Stack

React 18 + TypeScript + Vite, Vercel serverless functions in `api/`, Electron for the desktop shell.

## Run locally

```bash
npm install
npm run dev
```

The chat and transcription features call the `/api/chat` and `/api/transcribe` serverless routes, which need these environment variables in the deployment (e.g. Vercel project settings) and will not work under plain `vite dev` alone:

- `GROQ_API_KEY` — primary provider for `/api/chat` (optional if OpenRouter is configured)\n- `OPENROUTER_API_KEY` — fallback provider for `/api/chat`; optional `OPENROUTER_MODEL` overrides the default `openai/gpt-oss-20b` model
- `DEEPGRAM_API_KEY` — for `/api/transcribe`

Without them, the UI still loads and the built-in simulation templates run locally.

## Desktop

See [desktop/README.md](desktop/README.md). Short version: Node.js 20+, `npm install`, then `npm run desktop:dev`; **Control + Shift + Space** (or **Command + Shift + Space** on macOS) shows/hides the assistant. `npm run dist:mac` builds an unsigned Intel Mac DMG into `release/`.

## Optional AI reasoning (local)

The desktop companion includes an optional local Ollama bridge for a no-API-key reasoning model, calling only the local loopback service. Current Ollama macOS releases require macOS 14 or newer; older Monterey Macs cannot use the current app. The connector is therefore an optional integration point, not a ready-to-use brain on every Mac. If no compatible local model is available, the app falls back to its built-in simulation templates.

## Status

Working deployed prototype (web) with an early desktop shell. Wake-word listening, robust offline speech, and any action-taking tool layer are not built yet.


## Gmail connection (read-only)

The Gmail integration uses Google's OAuth 2.0 web-server flow and requests only `gmail.readonly` plus OpenID email identity. Refresh tokens are encrypted with AES-256-GCM before they are stored in Neon. The browser never receives provider tokens. The first version lists message metadata and snippets only; it does not send, delete, or modify email.

### Required Vercel environment variables

- `DATABASE_URL` — server-only Neon Postgres connection string.
- `NEON_AUTH_BASE_URL` — Managed Better Auth URL used to validate the signed-in session.
- `CONNECTIONS_ENCRYPTION_KEY` — base64-encoded 32-byte AES-256-GCM key.
- `OAUTH_STATE_SECRET` — random HMAC secret for short-lived, user-bound OAuth state.
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` — OAuth client credentials from the app owner's Google Cloud project.

Register this exact authorized redirect URI in the Google OAuth web client:

`https://jarvis-isha.vercel.app/api/connections/gmail/callback`

Enable the Gmail API and configure the OAuth consent screen. Gmail read-only is a restricted scope. Google requires OAuth verification for public use; because this design stores restricted-scope credentials/data on the server and can transmit snippets to Groq after an explicit user action, Google's security assessment requirement applies. Keep this as a private test integration until the use case and compliance path have been reviewed. Keep the app in testing while validating with a dedicated test account, and do not request broader Gmail permissions. In Google's Testing publishing status, test-user authorizations and offline refresh tokens expire after seven days.

The migration in `db/migrations/001_user_connections.sql` has already been applied to the current JARVIS Neon database; apply it to any fresh environment before using the connection routes.

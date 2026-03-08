# Bubble Knowledge Assistant

[![Next.js](https://img.shields.io/badge/Next.js-15-000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Bun](https://img.shields.io/badge/Bun-Runtime-f9f1e1?logo=bun&logoColor=000)](https://bun.sh/)
[![Biome](https://img.shields.io/badge/Biome-Lint_&_Format-60a5fa?logo=biome&logoColor=white)](https://biomejs.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## The problem

Bubble.io has **no AI-powered chatbot** on its documentation.
Finding answers means manually browsing hundreds of pages, Ctrl+F through walls of text, and cross-referencing multiple sections — a slow and frustrating experience, especially for new users or complex topics.

## The solution

**Bubble Knowledge Assistant** is a RAG (Retrieval-Augmented Generation) chatbot that lets you **ask questions about Bubble.io documentation in natural language** and get grounded, source-cited answers instantly.

The entire Bubble documentation is exported, chunked, and embedded. When you ask a question, the system retrieves the most relevant documentation sections and feeds them to an LLM — so answers are always backed by actual Bubble docs, not hallucinated.

---

![Screenshot](public/SCR-20260308-ryyi.jpeg)

## Features

- **RAG pipeline** — cosine-similarity search over pre-computed embeddings, top-5 chunk retrieval
- **Multi-provider** — choose between Mistral, OpenAI, or Claude (bring your own API key)
- **Free fallback** — no API key? Works out of the box with free models via OpenRouter (rate-limited to 10 req/h)
- **Streaming** — real-time token-by-token response via SSE
- **Source citations** — every answer shows which doc sections were used
- **Mermaid diagrams** — complex concepts are illustrated with auto-generated diagrams
- **Multi-language** — responses in English, French, Spanish, Russian, or auto-detect
- **Secure by design** — API keys stored client-side only, free model hardcoded server-side (users can't override)

## Architecture

```
Client (React)          Server (Next.js API Route)          LLM Provider
     │                           │                               │
     ├── question ──────────────>│                               │
     │                           ├── embed query (Mistral) ─────>│
     │                           ├── cosine search (local)       │
     │                           ├── top 5 chunks + prompt ─────>│
     │                           │<── streamed tokens ───────────┤
     │<── SSE stream ────────────┤                               │
     │                           ├── sources payload             │
     │<── source cards ──────────┤                               │
```

## Tech stack

| Layer         | Technology                                            |
| ------------- | ----------------------------------------------------- |
| Runtime       | Bun                                                   |
| Framework     | Next.js 15 (App Router)                               |
| Frontend      | React 19, Tailwind CSS 4                              |
| LLM SDKs      | `@anthropic-ai/sdk`, `openai`, `@mistralai/mistralai` |
| Free fallback | OpenRouter API (Gemma 3, Mistral Small, Llama 3.3)    |
| Embeddings    | Mistral Embed (pre-computed, stored as JSON)          |
| Diagrams      | Mermaid.js                                            |
| Linting       | Biome                                                 |
| Language      | TypeScript 5                                          |

## Getting started

### Prerequisites

- [Bun](https://bun.sh/) >= 1.0
- A Mistral API key (for embedding indexation)
- Optionally: an OpenRouter API key (for the free fallback)

### Install

```bash
git clone https://github.com/ppluton/Bubble.io-rag.git
cd Bubble.io-rag
bun install
```

### Configure

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:

```env
MISTRAL_API_KEY=your_mistral_key_here
OPENROUTER_API_KEY=your_openrouter_key_here  # optional, enables free fallback
```

### Index the documentation

The embeddings file (`data/embeddings.json`) is not included in the repo due to its size (~137 MB). Generate it locally:

```bash
bun run index-docs
```

### Run

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Usage

1. **Without an API key** — click "Use free mode" and start chatting. Limited to 10 requests/hour, powered by free models via OpenRouter.
2. **With your own key** — open settings, select your provider (Mistral / OpenAI / Claude), paste your API key, and get unlimited access with your preferred model.

## Project structure

```
src/
├── app/
│   ├── api/chat/route.ts      # SSE streaming endpoint + fallback logic
│   └── components/             # React UI components
├── lib/
│   ├── providers.ts            # Multi-provider + OpenRouter fallback chain
│   ├── rate-limiter.ts         # In-memory IP rate limiting
│   ├── embeddings.ts           # Query embedding via Mistral
│   ├── vector-store.ts         # Cosine similarity search
│   └── chunker.ts              # Documentation parsing
└── data/
    └── chunks.json             # Pre-processed doc chunks
```

## License

MIT

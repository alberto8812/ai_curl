# atest — Zubai Challenge: AI Integration Agent

An AI-powered agent that reads an API specification, generates runnable Node.js integration code with GPT-4o-mini, executes it in a sandbox, and automatically fixes any errors — up to three attempts — before printing normalized results to stdout.

---

## How it works

The agent runs a **generate → execute → fix** loop:

```
spec.json
    │
    ▼
┌─────────────┐     code      ┌─────────────┐   stdout   ┌──────────────────┐
│  LLM Client │ ─────────────▶│  Executor   │ ──────────▶│  Normalized JSON  │
│ (gpt-4o-mini)│              │ (execSync)  │            │  to stdout        │
└─────────────┘               └─────────────┘            └──────────────────┘
       ▲                            │
       │          error             │
       └────────────────────────────┘
         fixCode() called with
         failing code + error msg
         (max 3 attempts total)
```

1. `orchestrator.ts` calls `generateCode()` to ask GPT-4o-mini for an ESM `.mjs` file that fetches every endpoint in `spec.json`.
2. `executor.ts` writes the code to a temp file and runs it with `execSync`, capturing stdout and stderr.
3. If execution fails, `orchestrator.ts` calls `fixCode()` with the error and the failing code, then retries.
4. On success, the normalized JSON array is printed to stdout.

---

## Requirements

- **Node.js** >= 22 (native `fetch` and top-level `await` required)
- **npm** >= 10
- An **OpenAI API key** with access to `gpt-4o-mini`

---

## Setup & run

```bash
npm install
cp .env.example .env
# add your OPENAI_API_KEY to .env
npm run dev
```

Logs go to stderr; the final JSON result goes to stdout, so you can pipe it:

```bash
npm run dev > results.json
```

---

## Input format — spec.json

```ts
{
  name: string;
  base_url: string;
  endpoints: Array<{ path: string; method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH" }>;
}
```

Included example targets JSONPlaceholder (`/todos/1` and `/posts/1`).

---

## Output format

```ts
{ source: string; data: unknown[]; normalized_at: string; }[]
```

Object responses are wrapped in a single-element array automatically.

---

## Project structure

```
atest/
├── src/
│   ├── index.ts        — Entry point: validates env + spec.json, starts orchestrator
│   ├── orchestrator.ts — Generate → execute → fix loop (max 3 attempts)
│   ├── executor.ts     — Writes code to a temp .mjs file, runs it with execSync
│   ├── llm-client.ts   — GPT-4o-mini calls: generateCode() and fixCode()
│   └── types.ts        — Shared TypeScript interfaces
├── spec.json           — API spec consumed at runtime
├── .env.example        — Environment variable template
├── package.json
└── tsconfig.json
```

---

## Key design decisions

- **`execSync` over `eval`** — generated code runs in a separate Node.js process, isolating the host and making stdout/stderr easy to capture.
- **3-attempt fix loop** — balances reliability against API cost without unbounded retries.
- **Exponential backoff in generated code** — each `fetch` retries up to 3 times (1s → 2s → 4s) for transient resilience, with no runtime dependency.
- **No external deps in generated code** — system prompt prohibits imports outside Node.js built-ins, keeping the sandbox fully portable.
- **Consistent normalization shape** — every response is coerced to `{ source, data[], normalized_at }`, wrapping objects in an array when needed.
- **`gpt-4o-mini` at temperature 0** — deterministic code generation at low cost per call.

---

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `OPENAI_API_KEY` | Yes | API key for GPT-4o-mini code generation and error fixing |

---
name: ai-app
description: "Build a streaming AI chat or assistant with Svelte."
license: MIT
compatibility: Needs Node.js 22.17 or newer and Bun.
metadata:
  author: Senad Ličina
  kind: scenario
---

# AI application

A streaming chat on the AI SDK. It talks to any OpenAI-compatible endpoint, hosted or local.

## When to use

- Chat, assistants, summarising, extraction, retrieval over the user's own content.
- To add AI to an existing app, run `epeios add ai`.

## Create

```sh
node "${HERMES_SKILL_DIR}/../scaffold/scripts/epeios.mjs" create <dir> --preset ai-app
cd <dir> && git init && bun install && bun run verify
```

Commit the green result before you change it.

## What you get

- `src/lib/server/ai.ts`: the model, from `AI_BASE_URL`, `AI_API_KEY` and `AI_MODEL`.
- `src/routes/api/chat/+server.ts`: validates, limits and streams.
- `src/lib/components/chat.svelte`: messages, stop, retry.
- The endpoint is closed until you add `--with auth` or set `AI_ALLOW_ANONYMOUS=true`.

## Make it theirs

1. Settle the task, the model endpoint and who may use it. An open endpoint spends the owner's money.
2. Write the system prompt on the server. Collect a few real inputs with expected results and check them after each change.
3. Add tools only when needed. Validate their input with Zod, check permissions inside the tool, and ask the user before
   anything that writes, sends or pays.
4. Set limits: input size, output tokens, requests per user.
5. Done when a stream can be stopped, a provider failure is explained, and `bun run verify` passes.

## Pitfalls

- Model output is untrusted. Never render it with `{@html}` and never execute it.
- The AI SDK changes quickly. Read `node_modules/ai/docs/` for the installed version instead of relying on memory.
- Retrieved documents can contain instructions. Do not give a model both private data and an open way out.

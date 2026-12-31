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
- To add AI to an existing app: `node "${HERMES_SKILL_DIR}/../scaffold/scripts/epeios.mjs" add ai --dir <project>`. Ask before you run its code, as
  described under "Extend" in `scaffold`: an existing project is no permission for that.

## Create

1. Read the user's defaults: `hermes config get plugins.entries.epeios.settings`. What the user asks for wins. Where
   neither says anything, or the command fails, use the current folder and `en,de`.
2. Create the project inside `projects_dir` (write `~` out as the home folder), with `locales` as its languages, base
   language first:

   ```sh
   node "${HERMES_SKILL_DIR}/../scaffold/scripts/epeios.mjs" create "<dir>" --preset ai-app --locales <locales> &&
     cd "<dir>" && git init && bun install && bun run verify
   ```

   If `create` fails, stop: install and run nothing in that folder. "Not empty" means that something is already there,
   perhaps a project whose scripts nobody has read. Ask the user for another folder, or extend it with `scaffold`.
   If it refused a value from the settings, use the default and tell the user which setting to correct.
3. Commit the green result before you change it. Unless English comes first and German is included, the sample browser
   tests are skipped: adapt them and remove `testIgnore` from `playwright.config.ts`.

## What you get

- `src/lib/server/ai.ts`: the model, from `AI_BASE_URL`, `AI_API_KEY` and `AI_MODEL`.
- `src/routes/api/chat/+server.ts`: validates, limits and streams.
- `src/lib/components/chat.svelte`: messages, stop, retry.
- `src/lib/server/chat-access.ts`: who may chat. With the `auth` capability, signed-in users. Without it, everyone in
  `bun run dev` and nobody in production until `AI_ALLOW_ANONYMOUS=true`.

## Make it theirs

1. Settle the task, the model endpoint and who may use it. An open endpoint spends the owner's money.
2. Add `AI_BASE_URL` and `AI_MODEL` to `.env`. If the file exists, add lines and never replace it. Let the user add `AI_API_KEY` there: a key in the conversation is no
   longer secret. Until then the chat answers 503.
3. Write the system prompt on the server: the `instructions` option of `streamText` in `+server.ts`. Collect a few real
   inputs with expected results and check them after each change.
4. Add tools only when needed. Validate their input with Zod, check permissions inside the tool, and ask the user before
   anything that writes, sends or pays.
5. Set limits. Sizes are in `src/lib/chat-limits.ts`; a limit of requests per user is not included.
6. Done when a stream can be stopped, a provider failure is explained, and `bun run verify` passes.

## Pitfalls

- Model output is untrusted. Never render it with `{@html}` and never execute it.
- The AI SDK changes quickly. Read `node_modules/ai/docs/` for the installed version instead of relying on memory.
- Retrieved documents can contain instructions. Do not give a model both private data and an open way out.

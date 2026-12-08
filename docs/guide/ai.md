---
description: "Docs for coding assistants: llms.txt, llms-full.txt, Markdown pages and an AGENTS.md block."
---

# Working with AI assistants

The editor has no AI inside it. These docs are made to be read by coding assistants (Claude Code, Cursor, Copilot and others), so that the code they write for you uses the real API.

## Docs in plain text

| File | What it is |
| --- | --- |
| <a href="/llms.txt" target="_self"><code>/llms.txt</code></a> | An index of every page, with a one-line summary each ([llmstxt.org](https://llmstxt.org) format) |
| <a href="/llms-full.txt" target="_self"><code>/llms-full.txt</code></a> | The whole guide, the recipes and the full API reference in one file, with all code examples inlined |
| `node_modules/@writeon/core/llms-full.txt` | The same file, installed with the package: always the docs of the version you use, no site needed |
| `/<page>.md` | Any page as clean Markdown: add `.md` to its address, e.g. <a href="/guide/kit.md" target="_self"><code>/guide/kit.md</code></a> |

They are generated from the same sources as this site on every build (`pnpm docs:build`; not in `docs:dev`), so they never fall behind it. They are in English only.

Assistants that read `node_modules` find the installed copy on their own (every package's README points to it). Otherwise give your assistant `llms-full.txt`, or `llms.txt` when it can fetch pages itself.

For example, you can start a task like this: *"Read `node_modules/@writeon/core/llms-full.txt`, then add a Writeon editor with the default kit to the post form, and save the document as JSON."*

Error messages are written for the same readers: each one says what to change, e.g. which extension to add or how to call a command.

## AGENTS.md

Assistants read a project file of standing instructions: `AGENTS.md`, `CLAUDE.md` or the equivalent of your tool. Copy this block into it, so every session starts with the rules that matter most:

<<< @/snippets/agents.md

Every rule in it is explained in this guide: [saving](./saving), [security](./security), [core concepts](./concepts), [basic and advanced](./basic-and-advanced).

## Types and JSDoc

Every public function, type and option has JSDoc, often with an example. Assistants that read your `node_modules` or use your editor's language server see it too, for the exact version you installed.

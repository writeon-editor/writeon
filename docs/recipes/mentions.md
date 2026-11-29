---
description: "Search people on your backend for @ mentions, and read mentions from saved documents on the server."
---

# Mentions from your backend

With the default kit, pass a search function as `mentions`:

<<< @/snippets/mentions.ts

- The menu opens after `@` at the start of a word and closes on a space, Escape, or when nothing matches.
- Choosing a person inserts a mention node with `id` and `label`; the `id` is what you store and resolve later. Both are checked by the schema.
- Results are announced to screen readers ("5 suggestions"), and focus never leaves the editor.

Mentions are plain data in the document. To notify people, read the mention nodes from the validated document on the server:

```ts
import type { NodeJSON } from '@mfsv-rte/core'

function mentionedIds(node: NodeJSON, out = new Set<string>()): Set<string> {
  if (node.type === 'mention' && typeof node.attrs?.id === 'string') out.add(node.attrs.id)
  for (const child of node.content ?? []) mentionedIds(child, out)
  return out
}
```

Without the kit, use `createSuggestionMenu(editor, { char: '@', items, label })` from `@mfsv-rte/ui` with `insertMention()` from `@mfsv-rte/advanced`.

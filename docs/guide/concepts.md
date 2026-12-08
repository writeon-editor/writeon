---
description: "The document as JSON, extensions and presets, commands, transactions and snapshots."
---

# Core concepts

## The document is JSON

The editor's content is a `DocJSON` value: a tree of **nodes** and **marks**.

- A **node** is a piece of the document's structure: the document itself, a paragraph, a heading, a list, a list item, a piece of text. Nodes hold other nodes in `content`.
- A **mark** is formatting on a piece of text: bold, italic, a link. It is listed in the text's `marks`.

```json
{
  "type": "doc",
  "schemaVersion": 1,
  "content": [
    {
      "type": "paragraph",
      "content": [
        {
          "type": "text",
          "text": "Hello",
          "marks": [
            {
              "type": "bold"
            }
          ]
        }
      ]
    }
  ]
}
```

Type in the editor below, make a word bold or start a list, and watch the JSON change:

<Demo name="document-json">

<<< @/snippets/demo-document-json.ts

</Demo>

- **Store this JSON.** It is lossless and does not depend on the browser. HTML and Markdown are derived from it (see [Saving and loading](./saving)).
- `schemaVersion` is the version of the format itself. When it changes, `migrateDoc()` (run automatically on load) brings old documents up to date.

## Extensions define what a document may contain

An extension adds node or mark types to the schema, plus behaviour: keyboard shortcuts, input rules (Markdown-style shortcuts such as `## `), and ProseMirror plugins. Presets are just arrays of extensions:

```ts
import { basic } from '@writeon/core/presets'

basic() // everything
basic({ strike: false }) // without strikethrough
basic({ heading: { levels: [2, 3] } }) // only H2 and H3
basic({ link: { protocols: ['https'] } }) // https links only
```

Content the schema does not allow is dropped when a document is loaded or pasted. Use **the same extensions** on the server (see [Security](./security)).

To write your own, see [Your own extension](../recipes/custom-extension).

## Commands change the document

A command is one action on the document: make the selection bold, turn the paragraph into a heading, undo. Commands are **factories**: `toggleBold()` returns a command, which you pass to `editor.run()`. `editor.run()` returns `false` when the command cannot apply (for example, Undo with nothing to undo). Commands live in `@writeon/core/commands` and in the packages that add features.

<<< @/snippets/commands.ts

## State for your UI

`editor.getSnapshot()` returns an immutable object with what UI usually needs: active marks, the current block, selection, `canUndo`, `focused`, `editable`, `empty`. `editor.subscribe()` calls you when it changes (batched per microtask).

In React, `useEditorState(editor, selector)` re-renders only when the selected value changes; in Vue, it returns a ref.

`editor.getText()` returns the document as plain text, with a blank line between blocks, for example to count words:

```ts
const words = useEditorState(
  editor,
  () => editor.getText().split(/\s+/).filter(Boolean).length,
)
```

Commands and state together make a toolbar. Below, each button runs a command; after every change the buttons read the state again: `aria-pressed` from `isActive()`, `disabled` from `can()`, and the line under the editor from `getSnapshot()` and `getText()`.

<Demo name="commands">

<<< @/snippets/demo-commands.ts

</Demo>

The [headless UI](./headless-ui) does this for you (and keyboard navigation between the buttons), and the [default kit](./kit) adds the markup and styles too.

## Lifecycle

- `createEditor({ element })` mounts at once; without `element`, call `editor.mount(el)` later. Document and history survive `unmount()` and `mount()`.
- `editor.destroy()` releases everything. The React and Vue adapters do this for you.
- `editor.pm` gives direct access to ProseMirror. It is **not a stable API**: it may change in any minor release.

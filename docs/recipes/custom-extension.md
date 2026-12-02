---
description: "Write your own extension: a mark with a command, a keyboard shortcut and a Markdown-style input rule."
---

# Your own extension

An extension is a factory made with `defineExtension()`. This one adds a highlight mark with a command, a shortcut and a Markdown-style input rule:

<<< @/snippets/custom-extension.ts

The parts of an extension:

| Field             | What it does                                                  |
| ----------------- | ------------------------------------------------------------- |
| `name`            | Unique; two extensions with the same name are an error        |
| `nodes`, `marks`  | ProseMirror node and mark specs added to the schema           |
| `attributes`      | Attributes added to nodes of other extensions (see below)     |
| `keymap(ctx)`     | Shortcuts to commands (`Mod` is Cmd on Apple, Ctrl elsewhere) |
| `inputRules(ctx)` | Typed patterns that trigger changes                           |
| `plugins(ctx)`    | Any ProseMirror plugins                                       |
| `requires`        | Names of extensions that must also be present                 |
| `priority`        | Higher runs first for keymaps and plugins (default 100)       |

Remember:

- **Add it on the server too**, or `validate()` removes the new mark as unknown.
- Commands are factories returning a command, like the built-in ones, so `editor.run(toggleHighlight())` and `editor.can(toggleHighlight())` read the same.
- An extension with nodes or marks must be passed to `createEditor()`. `editor.extend()` only adds behaviour; for that, split the extension into a schema part and a behaviour part, like `@writeon/advanced` does.

## An attribute on an existing node

`attributes` adds an attribute to nodes another extension defines, without changing that extension. `textAlign()` is made this way. This one keeps an id that an older editor wrote on images:

<<< @/snippets/node-attribute.ts

- `validate` decides which values a document may hold; `validate()` on the server resets any other value to `default`.
- `parse` reads the value from HTML (`undefined` means the default); `render` writes it back, or `null` for nothing.
- Two extensions cannot add the same attribute to the same node.

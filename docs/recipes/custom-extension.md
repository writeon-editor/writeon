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
| `keymap(ctx)`     | Shortcuts to commands (`Mod` is Cmd on Apple, Ctrl elsewhere) |
| `inputRules(ctx)` | Typed patterns that trigger changes                           |
| `plugins(ctx)`    | Any ProseMirror plugins                                       |
| `requires`        | Names of extensions that must also be present                 |
| `priority`        | Higher runs first for keymaps and plugins (default 100)       |

Remember:

- **Add it on the server too**, or `validate()` removes the new mark as unknown.
- Commands are factories returning a command, like the built-in ones, so `editor.run(toggleHighlight())` and `editor.can(toggleHighlight())` read the same.
- An extension with nodes or marks must be passed to `createEditor()`. `editor.enable()` only adds behaviour; for that, split the extension into a schema part and a behaviour part, like `@mfsv-rte/advanced` does.

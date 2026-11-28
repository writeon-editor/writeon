---
"@mfsv-rte/core": minor
---

Add `createEditor()` and the extension system (`defineExtension()` from `@mfsv-rte/core/extension`), following the agreed Core API: command factories run through `editor.run()` / `editor.can()`, `editor.transaction()` for single undo steps, immutable snapshots with microtask-batched `subscribe()`, DocJSON content, mount/unmount, and built-in textbox semantics with a required accessible label.

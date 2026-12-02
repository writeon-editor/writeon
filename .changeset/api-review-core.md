---
"@writeon/core": minor
---

API review before 1.0:

- `editor.enable()` is renamed to `editor.extend()` (and `EditorEnableSource` to `EditorExtendSource`). `enable()` still works, warns once, and is removed in 1.0.
- New `HeadingLevel` type (`1 | 2 | 3 | 4 | 5 | 6`) for `setHeading()`, `toggleHeading()` and `heading({ levels })`: `setHeading(7)` is now a type error.
- `createEditor({ extensions })` accepts a readonly list.

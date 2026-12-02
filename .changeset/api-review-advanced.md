---
"@writeon/advanced": minor
---

API review before 1.0 (breaking in 0.x):

- `activeFontFamily()`, `activeTextColor()`, `embedKinds()` and `selectedEmbed()` take the `Editor` instead of a ProseMirror `EditorState`: `activeFontFamily(editor)` instead of `activeFontFamily(editor.pm.state)`.
- `textAlignmentAt(state)` is renamed to `activeTextAlign(editor)`.
- `@writeon/advanced/embed` is marked experimental: its API can change in a minor release. Stored embeds keep loading.

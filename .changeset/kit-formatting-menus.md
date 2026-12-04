---
"@writeon/advanced": minor
"@writeon/kit": minor
"@writeon/ui": minor
---

Font, text colour and alignment menus in the default kit. With `fontFamily()`, `textColor()` or `textAlign()` in the editor, `<Advanced>` / `mountAdvanced()` adds its menu to the toolbar: colours with swatches, the alignment button showing the current alignment, all keyboard-accessible like the other kit menus. `formatting: false` leaves them out.

- `@writeon/advanced/formatting`: `fontFamilies(editor)` and `textColors(editor)` list the configured fonts and colours, and `canAlignText(editor)` tells whether `textAlign()` is there, for menus of your own.
- `@writeon/ui`: new messages `alignJustify` and `textAlign` (en, uz, ru).

---
"@writeon/advanced": minor
"@writeon/core": minor
"@writeon/html": minor
"@writeon/kit": minor
"@writeon/ui": minor
---

Highlight (background colour) from a palette: `highlight({ colors? })` in `@writeon/advanced/formatting` stores `{ color: id }` and renders `<mark data-highlight="id" style="background-color: …">`. Without `colors` it offers yellow, green, blue and pink. `Mod-Shift-h` toggles the first colour; `setHighlight()`, `toggleHighlight()`, `activeHighlight()` and `highlightColors()` are for your own UI. Pasted text keeps a highlight when its background is one of yours, and a plain `<mark>` becomes the first colour. A highlight wraps the other marks (`<mark><span style="color: …">`), wherever it is in the extensions, so a text colour or a link inside it keeps its colour. `toHTML()` now keeps a strict `background-color` declaration. The kit toolbar shows a Highlight menu next to Text color when the extension is in the editor; new messages `highlight` and `defaultHighlight` (en, uz, ru).

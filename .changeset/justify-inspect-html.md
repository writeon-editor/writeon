---
"@writeon/advanced": minor
"@writeon/html": minor
---

- `textAlign()` justifies text: `setTextAlign('justify')`, `Mod-Shift-j`, and `text-align: justify` (or `align="justify"`) in HTML is read and kept.
- `inspectHTML(html, { extensions })` in `@writeon/html`: the same document as `fromHTML()`, and a list of what it does not keep (tags no extension reads, attributes and `style` declarations that are not written back). Run it over stored HTML before moving from another editor; see the new recipe "Moving existing HTML".

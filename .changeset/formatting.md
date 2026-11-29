---
'@writeon/core': minor
'@writeon/advanced': minor
'@writeon/html': minor
'@writeon/ui': minor
---

Font family, text colour and text alignment.

- `@writeon/advanced/formatting`: `fontFamily({ fonts })` and `textColor({ colors })` marks (documents store only the configured ids; pasted text keeps a matching font or colour), `textAlign()` (`align` on paragraphs and headings, Mod-Shift-l/e/r), commands `setFontFamily()`, `setTextColor()`, `setTextAlign()`, and `activeFontFamily()`, `activeTextColor()`, `textAlignmentAt()` for menus. `textColor()` warns about colours under 4.5:1 contrast.
- `@writeon/core`: `ExtensionSpec.attributes` lets an extension add an attribute (stored, parsed, rendered) to other extensions' node types.
- `@writeon/html`: `toHTML()` / `toSafeHTML()` now write `style` with only `text-align`, `font-family` and `color` declarations whose values match strict patterns; everything else is still dropped.
- `@writeon/ui`: messages for the font, colour and alignment controls (en, uz, ru).

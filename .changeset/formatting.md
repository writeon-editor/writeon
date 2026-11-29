---
'@mfsv-rte/core': minor
'@mfsv-rte/advanced': minor
'@mfsv-rte/html': minor
'@mfsv-rte/ui': minor
---

Font family, text colour and text alignment.

- `@mfsv-rte/advanced/formatting`: `fontFamily({ fonts })` and `textColor({ colors })` marks (documents store only the configured ids; pasted text keeps a matching font or colour), `textAlign()` (`align` on paragraphs and headings, Mod-Shift-l/e/r), commands `setFontFamily()`, `setTextColor()`, `setTextAlign()`, and `activeFontFamily()`, `activeTextColor()`, `textAlignmentAt()` for menus. `textColor()` warns about colours under 4.5:1 contrast.
- `@mfsv-rte/core`: `ExtensionSpec.attributes` lets an extension add an attribute (stored, parsed, rendered) to other extensions' node types.
- `@mfsv-rte/html`: `toHTML()` / `toSafeHTML()` now write `style` with only `text-align`, `font-family` and `color` declarations whose values match strict patterns; everything else is still dropped.
- `@mfsv-rte/ui`: messages for the font, colour and alignment controls (en, uz, ru).

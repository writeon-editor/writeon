# @writeon/html

## 1.1.0

### Minor Changes

- 415df30: Highlight (background colour) from a palette: `highlight({ colors? })` in `@writeon/advanced/formatting` stores `{ color: id }` and renders `<mark data-highlight="id" style="background-color: …">`. Without `colors` it offers yellow, green, blue and pink. `Mod-Shift-h` toggles the first colour; `setHighlight()`, `toggleHighlight()`, `activeHighlight()` and `highlightColors()` are for your own UI. Pasted text keeps a highlight when its background is one of yours, and a plain `<mark>` becomes the first colour. A highlight wraps the other marks (`<mark><span style="color: …">`), wherever it is in the extensions, so a text colour or a link inside it keeps its colour. `toHTML()` now keeps a strict `background-color` declaration. The kit toolbar shows a Highlight menu next to Text color when the extension is in the editor; new messages `highlight` and `defaultHighlight` (en, uz, ru).

### Patch Changes

- Updated dependencies [415df30]
  - @writeon/core@1.1.0

## 1.0.0

### Major Changes

- 6ce1b23: Writeon 1.0: from here on, semantic versioning as described on the stability page (https://writeon.kamgapir.uz/guide/stability). How to upgrade from 0.x: https://writeon.kamgapir.uz/guide/upgrade-1
  
  - The `rte-` prefix is now `writeon-` in every CSS class and variable (`.writeon-root`, `--writeon-color-accent`), data attribute (`data-writeon-item`, `data-writeon-upload`), generated id, and in the `class` of an embed in `toHTML()` (`writeon-embed`). HTML stored by 0.x still loads.
  - Removed the deprecated `editor.enable()` (use `editor.extend()`) and `format()` from `@writeon/ui` (use `formatMessage()`).
  - Stored documents need no change.

### Minor Changes

- 4a51703: - `textAlign()` justifies text: `setTextAlign('justify')`, `Mod-Shift-j`, and `text-align: justify` (or `align="justify"`) in HTML is read and kept.
  - `inspectHTML(html, { extensions })` in `@writeon/html`: the same document as `fromHTML()`, and a list of what it does not keep (tags no extension reads, attributes and `style` declarations that are not written back). Run it over stored HTML before moving from another editor; see the new recipe "Moving existing HTML".

### Patch Changes

- Updated dependencies [ee7252d]
- Updated dependencies [6ce1b23]
  - @writeon/core@1.0.0

## 1.0.0-rc.1

### Minor Changes

- 4a51703: - `textAlign()` justifies text: `setTextAlign('justify')`, `Mod-Shift-j`, and `text-align: justify` (or `align="justify"`) in HTML is read and kept.
  - `inspectHTML(html, { extensions })` in `@writeon/html`: the same document as `fromHTML()`, and a list of what it does not keep (tags no extension reads, attributes and `style` declarations that are not written back). Run it over stored HTML before moving from another editor; see the new recipe "Moving existing HTML".

## 1.0.0-rc.0

### Major Changes

- 6ce1b23: Writeon 1.0: from here on, semantic versioning as described on the stability page (https://writeon.kamgapir.uz/guide/stability). How to upgrade from 0.x: https://writeon.kamgapir.uz/guide/upgrade-1
  
  - The `rte-` prefix is now `writeon-` in every CSS class and variable (`.writeon-root`, `--writeon-color-accent`), data attribute (`data-writeon-item`, `data-writeon-upload`), generated id, and in the `class` of an embed in `toHTML()` (`writeon-embed`). HTML stored by 0.x still loads.
  - Removed the deprecated `editor.enable()` (use `editor.extend()`) and `format()` from `@writeon/ui` (use `formatMessage()`).
  - Stored documents need no change.

### Patch Changes

- Updated dependencies [6ce1b23]
  - @writeon/core@1.0.0-rc.0

## 0.2.0

### Minor Changes

- 2c8f0d5: `toHTML()`, `toSafeHTML()` and `validate()` take the allowed URL protocols from the `link()` extension you pass (`basic({ link: { protocols } })`), like the editor and `@writeon/markdown` already did. Before, they used the defaults unless you repeated the list in `urls.protocols`, so `validate()` silently removed links the editor allowed (for example `sms:`). `urls.protocols` still overrides.

### Patch Changes

- Updated dependencies [2c8f0d5]
  - @writeon/core@0.3.0

## 0.1.1

### Patch Changes

- 433c72b: The published `package.json` no longer contains the workspace-only `@writeon/source` export condition, which pointed at `src/` files that are not in the package.
- Updated dependencies [433c72b]
- Updated dependencies [cb188ef]
  - @writeon/core@0.2.0

## 0.1.0

### Minor Changes

- 0849110: Font family, text colour and text alignment.
  
  - `@writeon/advanced/formatting`: `fontFamily({ fonts })` and `textColor({ colors })` marks (documents store only the configured ids; pasted text keeps a matching font or colour), `textAlign()` (`align` on paragraphs and headings, Mod-Shift-l/e/r), commands `setFontFamily()`, `setTextColor()`, `setTextAlign()`, and `activeFontFamily()`, `activeTextColor()`, `textAlignmentAt()` for menus. `textColor()` warns about colours under 4.5:1 contrast.
  - `@writeon/core`: `ExtensionSpec.attributes` lets an extension add an attribute (stored, parsed, rendered) to other extensions' node types.
  - `@writeon/html`: `toHTML()` / `toSafeHTML()` now write `style` with only `text-align`, `font-family` and `color` declarations whose values match strict patterns; everything else is still dropped.
  - `@writeon/ui`: messages for the font, colour and alignment controls (en, uz, ru).
- d82e213: Add `@writeon/html` with `toHTML()` (DOM-free, safe by construction) and `fromHTML()` (parses in an inert template and keeps only what the schema allows). `@writeon/server`'s `toSafeHTML()` now uses the same renderer. `EditorContent` in React and Vue accepts an optional `html` prop so server-rendered pages show the content before the editor mounts.
- c7fec76: Add opt-in paste extensions. `officePaste()` (from `@writeon/html`) turns Microsoft Word's `mso-list` paragraphs into real nested lists. `markdownPaste()` (from `@writeon/markdown/paste`) formats plain-text Markdown on paste; its parser loads in the background on first focus, so it adds about 0.6 KB to the main bundle. Paste-as-plain-text and pastes that carry HTML are left alone.
- 5fb910c: The project is now called Writeon: packages are `@writeon/*` (were `@mfsv-rte/*`), error messages start with `[writeon]`, and the source export condition is `@writeon/source`.

### Patch Changes

- 45a5dd9: Add advanced mode. `editor.enable(source)` adds extensions' behaviour to a running editor, keeping the document, undo history and selection. New `@writeon/advanced` with task lists and code blocks: `advancedSchema()` (node types, always loaded) plus `taskList()` / `codeBlock()` behaviour loaded on demand. HTML and Markdown read and write both node types.
- 00f5395: Error messages that say how to fix the mistake, and docs inside the package:
  
  - Loading a document with a node or mark no extension defines now names it and points at `advancedSchema()` and `validate()`, instead of ProseMirror's "Unknown node type". Content that does not fit the schema says so the same way. An empty document (`content: []`) is accepted.
  - `editor.run()`, `editor.can()` and `tx.run()` throw when given a command factory (`toggleBold` instead of `toggleBold()`); before, nothing happened.
  - Duplicate and missing-extension errors say how to configure the preset or what to add.
  - New `docFromJSON(schema, json)` in `@writeon/core/extension`, used by the editor, `toHTML()` and `toMarkdown()`.
  - Every package has a README; `@writeon/core` ships `llms.txt` and `llms-full.txt` (the whole documentation of its version) for AI coding assistants.
- Updated dependencies [45a5dd9]
- Updated dependencies [00f5395]
- Updated dependencies [4df575e]
- Updated dependencies [3a38467]
- Updated dependencies [0849110]
- Updated dependencies [5fb910c]
- Updated dependencies [f539081]
  - @writeon/core@0.1.0

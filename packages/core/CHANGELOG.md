# @writeon/core

## 1.1.0

### Minor Changes

- 415df30: Highlight (background colour) from a palette: `highlight({ colors? })` in `@writeon/advanced/formatting` stores `{ color: id }` and renders `<mark data-highlight="id" style="background-color: …">`. Without `colors` it offers yellow, green, blue and pink. `Mod-Shift-h` toggles the first colour; `setHighlight()`, `toggleHighlight()`, `activeHighlight()` and `highlightColors()` are for your own UI. Pasted text keeps a highlight when its background is one of yours, and a plain `<mark>` becomes the first colour. A highlight wraps the other marks (`<mark><span style="color: …">`), wherever it is in the extensions, so a text colour or a link inside it keeps its colour. `toHTML()` now keeps a strict `background-color` declaration. The kit toolbar shows a Highlight menu next to Text color when the extension is in the editor; new messages `highlight` and `defaultHighlight` (en, uz, ru).

## 1.0.0

### Major Changes

- 6ce1b23: Writeon 1.0: from here on, semantic versioning as described on the stability page (https://writeon.kamgapir.uz/guide/stability). How to upgrade from 0.x: https://writeon.kamgapir.uz/guide/upgrade-1
  
  - The `rte-` prefix is now `writeon-` in every CSS class and variable (`.writeon-root`, `--writeon-color-accent`), data attribute (`data-writeon-item`, `data-writeon-upload`), generated id, and in the `class` of an embed in `toHTML()` (`writeon-embed`). HTML stored by 0.x still loads.
  - Removed the deprecated `editor.enable()` (use `editor.extend()`) and `format()` from `@writeon/ui` (use `formatMessage()`).
  - Stored documents need no change.

### Minor Changes

- ee7252d: - `editor.getText()`: the document as plain text, with a blank line between blocks (`blockSeparator` to change it), for example to count words. A line break is `\n` (also in text copied to the clipboard) and a mention is `@` and its label.
  - `<writeon-editor>` warns in the console when it has a `value` attribute, which it does not read: put the value in a `<textarea>` inside it, or set the `value` property.

## 1.0.0-rc.1

### Minor Changes

- ee7252d: - `editor.getText()`: the document as plain text, with a blank line between blocks (`blockSeparator` to change it), for example to count words. A line break is `\n` (also in text copied to the clipboard) and a mention is `@` and its label.
  - `<writeon-editor>` warns in the console when it has a `value` attribute, which it does not read: put the value in a `<textarea>` inside it, or set the `value` property.

## 1.0.0-rc.0

### Major Changes

- 6ce1b23: Writeon 1.0: from here on, semantic versioning as described on the stability page (https://writeon.kamgapir.uz/guide/stability). How to upgrade from 0.x: https://writeon.kamgapir.uz/guide/upgrade-1
  
  - The `rte-` prefix is now `writeon-` in every CSS class and variable (`.writeon-root`, `--writeon-color-accent`), data attribute (`data-writeon-item`, `data-writeon-upload`), generated id, and in the `class` of an embed in `toHTML()` (`writeon-embed`). HTML stored by 0.x still loads.
  - Removed the deprecated `editor.enable()` (use `editor.extend()`) and `format()` from `@writeon/ui` (use `formatMessage()`).
  - Stored documents need no change.

## 0.3.0

### Minor Changes

- 2c8f0d5: API review before 1.0:
  
  - `editor.enable()` is renamed to `editor.extend()` (and `EditorEnableSource` to `EditorExtendSource`). `enable()` still works, warns once, and is removed in 1.0.
  - New `HeadingLevel` type (`1 | 2 | 3 | 4 | 5 | 6`) for `setHeading()`, `toggleHeading()` and `heading({ levels })`: `setHeading(7)` is now a type error.
  - `createEditor({ extensions })` accepts a readonly list.

## 0.2.0

### Minor Changes

- cb188ef: `editor.isDestroyed` tells whether `destroy()` was called. The headless toolbar uses it: destroying the editor in the same tick as the first toolbar render (tests, mount-then-unmount) no longer throws "This editor was destroyed" from the toolbar's deferred refresh.

### Patch Changes

- 433c72b: The published `package.json` no longer contains the workspace-only `@writeon/source` export condition, which pointed at `src/` files that are not in the package.

## 0.1.0

### Minor Changes

- 45a5dd9: Add advanced mode. `editor.enable(source)` adds extensions' behaviour to a running editor, keeping the document, undo history and selection. New `@writeon/advanced` with task lists and code blocks: `advancedSchema()` (node types, always loaded) plus `taskList()` / `codeBlock()` behaviour loaded on demand. HTML and Markdown read and write both node types.
- 00f5395: Error messages that say how to fix the mistake, and docs inside the package:
  
  - Loading a document with a node or mark no extension defines now names it and points at `advancedSchema()` and `validate()`, instead of ProseMirror's "Unknown node type". Content that does not fit the schema says so the same way. An empty document (`content: []`) is accepted.
  - `editor.run()`, `editor.can()` and `tx.run()` throw when given a command factory (`toggleBold` instead of `toggleBold()`); before, nothing happened.
  - Duplicate and missing-extension errors say how to configure the preset or what to add.
  - New `docFromJSON(schema, json)` in `@writeon/core/extension`, used by the editor, `toHTML()` and `toMarkdown()`.
  - Every package has a README; `@writeon/core` ships `llms.txt` and `llms-full.txt` (the whole documentation of its version) for AI coding assistants.
- 4df575e: Add the basic preset (`@writeon/core/presets`), its extensions (`@writeon/core/extensions`) and commands (`@writeon/core/commands`): headings, bold, italic, underline, strike, inline code, links, bullet/ordered lists, blockquote, hard break and history, with keyboard shortcuts and markdown-style input rules. Links only accept safe protocols (`isAllowedUrl`).
- 3a38467: Add `createEditor()` and the extension system (`defineExtension()` from `@writeon/core/extension`), following the agreed Core API: command factories run through `editor.run()` / `editor.can()`, `editor.transaction()` for single undo steps, immutable snapshots with microtask-batched `subscribe()`, DocJSON content, mount/unmount, and built-in textbox semantics with a required accessible label.
- 0849110: Font family, text colour and text alignment.
  
  - `@writeon/advanced/formatting`: `fontFamily({ fonts })` and `textColor({ colors })` marks (documents store only the configured ids; pasted text keeps a matching font or colour), `textAlign()` (`align` on paragraphs and headings, Mod-Shift-l/e/r), commands `setFontFamily()`, `setTextColor()`, `setTextAlign()`, and `activeFontFamily()`, `activeTextColor()`, `textAlignmentAt()` for menus. `textColor()` warns about colours under 4.5:1 contrast.
  - `@writeon/core`: `ExtensionSpec.attributes` lets an extension add an attribute (stored, parsed, rendered) to other extensions' node types.
  - `@writeon/html`: `toHTML()` / `toSafeHTML()` now write `style` with only `text-align`, `font-family` and `color` declarations whose values match strict patterns; everything else is still dropped.
  - `@writeon/ui`: messages for the font, colour and alignment controls (en, uz, ru).
- 5fb910c: The project is now called Writeon: packages are `@writeon/*` (were `@mfsv-rte/*`), error messages start with `[writeon]`, and the source export condition is `@writeon/source`.
- f539081: Add `@writeon/server` with `validate()` (strip/strict modes, size/depth/node limits, URL allow-list, prototype-pollution safe) and `toSafeHTML()` (DOM-free, escaped, schema-only output). Core adds `migrateDoc()` for the document format version, `createSchema()` in `@writeon/core/extension`, strict attribute validation for heading levels, list numbers and link URLs, and puts `link` first in `basic()` so links are not split by other marks.

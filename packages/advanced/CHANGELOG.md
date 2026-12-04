# @writeon/advanced

## 1.1.0

### Minor Changes

- 415df30: Highlight (background colour) from a palette: `highlight({ colors? })` in `@writeon/advanced/formatting` stores `{ color: id }` and renders `<mark data-highlight="id" style="background-color: …">`. Without `colors` it offers yellow, green, blue and pink. `Mod-Shift-h` toggles the first colour; `setHighlight()`, `toggleHighlight()`, `activeHighlight()` and `highlightColors()` are for your own UI. Pasted text keeps a highlight when its background is one of yours, and a plain `<mark>` becomes the first colour. `toHTML()` now keeps a strict `background-color` declaration. The kit toolbar shows a Highlight menu next to Text color when the extension is in the editor; new messages `highlight` and `defaultHighlight` (en, uz, ru).
- c63f54a: Resize images. `imageResize()` adds handles at the corners and sides of the selected image: drag one to resize, keeping the proportions, up to the image's natural width and the editor's width. The size is shown while dragging ("320 × 240 · 80%"), it snaps to 100/75/50/25% of the natural width (Alt drags freely), and a double-click on a handle restores the natural size. The document changes once, on release (one undo step), and Escape cancels. `resizeImage(scale)` sizes the selected image to a part of its natural size (`1` original, `0.5` half), and `activeImageScale(editor)` returns the current one, for menus that keyboard users can reach. Only `width` and `height` change, so stored documents and the HTML output stay the same.
  
  - `@writeon/kit`: `<Advanced>` / `mountAdvanced()` turns on the handle (`imageResize: false` leaves it out), and while an image is selected the toolbar's Image button opens a menu: Edit image…, Original size, 75%, 50%, 25%.
  - `@writeon/ui`: new messages `imageOptions`, `imageOriginalSize` and `imageScale` (en, uz, ru).
- 1b4a256: Font, text colour and alignment menus in the default kit. With `fontFamily()`, `textColor()` or `textAlign()` in the editor, `<Advanced>` / `mountAdvanced()` adds its menu to the toolbar: colours with swatches, the alignment button showing the current alignment, all keyboard-accessible like the other kit menus. `formatting: false` leaves them out.
  
  - `@writeon/advanced/formatting`: `fontFamilies(editor)` and `textColors(editor)` list the configured fonts and colours, and `canAlignText(editor)` tells whether `textAlign()` is there, for menus of your own.
  - `@writeon/ui`: new messages `alignJustify` and `textAlign` (en, uz, ru).

### Patch Changes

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

- 2c8f0d5: API review before 1.0 (breaking in 0.x):
  
  - `activeFontFamily()`, `activeTextColor()`, `embedKinds()` and `selectedEmbed()` take the `Editor` instead of a ProseMirror `EditorState`: `activeFontFamily(editor)` instead of `activeFontFamily(editor.pm.state)`.
  - `textAlignmentAt(state)` is renamed to `activeTextAlign(editor)`.
  - `@writeon/advanced/embed` is marked experimental: its API can change in a minor release. Stored embeds keep loading.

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

- 45a5dd9: Add advanced mode. `editor.enable(source)` adds extensions' behaviour to a running editor, keeping the document, undo history and selection. New `@writeon/advanced` with task lists and code blocks: `advancedSchema()` (node types, always loaded) plus `taskList()` / `codeBlock()` behaviour loaded on demand. HTML and Markdown read and write both node types.
- 3629cd2: Add images. `advancedSchema()` gains a block `image` node whose `src` must be http(s) or relative (raster `data:` URLs only with `image: { dataUrls: true }`, never SVG), enforced everywhere including the server. New `insertImage`, `updateImage`, `imageUpload({ upload })` for pasted, dropped and picked files with an accessible progress placeholder, `uploadImages()`, and `fetchUploader` / `presignedUploader`. Markdown reads and writes images; an empty alt reads as "not described yet".
- d7ab2ba: Add tables. `advancedSchema()` gains `table`, `tableRow`, `tableCell` and `tableHeader` (compatible with prosemirror-tables; spans and column widths validated). New `table()` behaviour (cell selection, Tab between cells without trapping focus) and commands: `insertTable` (header row by default), add/delete rows and columns, merge/split cells, `toggleHeaderRow`, `deleteTable`. Markdown reads and writes GitHub tables. `createMenu()` items without `isActive` are actions (`menuitem`), for menus like table commands.
- 1a18056: Custom blocks: `@writeon/advanced/embed`.
  
  - `embed({ kinds })`: a block node `{ kind, props }` for content your front end renders (a product list, pickup branches…). Each kind can have typed settings (`string`, `number`, `boolean`, `enum`; required, default, min/max). Rendered as `<div data-embed data-props>[[Label]]</div>`; Markdown `[[kind {json}]]` both ways.
  - Commands `insertEmbed(kind, props)`, `updateEmbed(props)`; helpers `embedKinds()`, `selectedEmbed()`, `embedPropsError()`, `embedDefaults()`.
  - `@writeon/server`: attributes may be flat objects of plain values (no nesting, no `__proto__`), and a node type can define `validateAttrs(attrs)` for checks across attributes; `validate()` removes nodes that fail it.
- 0849110: Font family, text colour and text alignment.
  
  - `@writeon/advanced/formatting`: `fontFamily({ fonts })` and `textColor({ colors })` marks (documents store only the configured ids; pasted text keeps a matching font or colour), `textAlign()` (`align` on paragraphs and headings, Mod-Shift-l/e/r), commands `setFontFamily()`, `setTextColor()`, `setTextAlign()`, and `activeFontFamily()`, `activeTextColor()`, `textAlignmentAt()` for menus. `textColor()` warns about colours under 4.5:1 contrast.
  - `@writeon/core`: `ExtensionSpec.attributes` lets an extension add an attribute (stored, parsed, rendered) to other extensions' node types.
  - `@writeon/html`: `toHTML()` / `toSafeHTML()` now write `style` with only `text-align`, `font-family` and `color` declarations whose values match strict patterns; everything else is still dropped.
  - `@writeon/ui`: messages for the font, colour and alignment controls (en, uz, ru).
- 5fb910c: The project is now called Writeon: packages are `@writeon/*` (were `@mfsv-rte/*`), error messages start with `[writeon]`, and the source export condition is `@writeon/source`.
- 2255f7d: Add slash commands and mentions. `createSuggestionMenu({ char, items, label })` (and `useSuggestionMenu()` for React and Vue) opens an inline list after a typed character; focus stays in the editor, which gets `aria-controls`, `aria-activedescendant` and `aria-autocomplete`, while arrows, Enter/Tab and Escape drive the list and a live region announces the count. Items may load asynchronously; stale answers are ignored. `filterSuggestions()` helps with static lists. `advancedSchema()` gains an inline `mention` node and `@writeon/advanced` an `insertMention()` command.

### Patch Changes

- Updated dependencies [45a5dd9]
- Updated dependencies [00f5395]
- Updated dependencies [4df575e]
- Updated dependencies [3a38467]
- Updated dependencies [0849110]
- Updated dependencies [5fb910c]
- Updated dependencies [f539081]
  - @writeon/core@0.1.0

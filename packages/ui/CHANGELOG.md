# @writeon/ui

## 1.1.0

### Minor Changes

- 415df30: Highlight (background colour) from a palette: `highlight({ colors? })` in `@writeon/advanced/formatting` stores `{ color: id }` and renders `<mark data-highlight="id" style="background-color: …">`. Without `colors` it offers yellow, green, blue and pink. `Mod-Shift-h` toggles the first colour; `setHighlight()`, `toggleHighlight()`, `activeHighlight()` and `highlightColors()` are for your own UI. Pasted text keeps a highlight when its background is one of yours, and a plain `<mark>` becomes the first colour. A highlight wraps the other marks (`<mark><span style="color: …">`), wherever it is in the extensions, so a text colour or a link inside it keeps its colour. `toHTML()` now keeps a strict `background-color` declaration. The kit toolbar shows a Highlight menu next to Text color when the extension is in the editor; new messages `highlight` and `defaultHighlight` (en, uz, ru).
- c63f54a: Resize images. `imageResize()` adds handles at the corners and sides of the selected image: drag one to resize, keeping the proportions, up to the image's natural width and the editor's width. The size is shown while dragging ("320 × 240 · 80%"), it snaps to 100/75/50/25% of the natural width (Alt drags freely), and a double-click on a handle restores the natural size. The document changes once, on release (one undo step), and Escape cancels. `resizeImage(scale)` sizes the selected image to a part of its natural size (`1` original, `0.5` half), and `activeImageScale(editor)` returns the current one, for menus that keyboard users can reach. Only `width` and `height` change, so stored documents and the HTML output stay the same.
  
  - `@writeon/kit`: `<Advanced>` / `mountAdvanced()` turns on the handle (`imageResize: false` leaves it out), and while an image is selected the toolbar's Image button opens a menu: Edit image…, Original size, 75%, 50%, 25%.
  - `@writeon/ui`: new messages `imageOptions`, `imageOriginalSize` and `imageScale` (en, uz, ru).
- 0aa2644: An image toolbar. In the default kit, a toolbar appears above the selected image (below it when there is no room): Edit image…, Original size, 75%, 50%, 25% (the current one pressed) and Delete image. It hides while a handle is dragged, works from the keyboard (`Alt-F10` in, arrows, `Escape` back to the editor) and also shows on touch screens; `imageToolbar: false` leaves it out.
  
  - `@writeon/ui`: `createBubbleMenu(editor, { node: 'image' })` (and `useBubbleMenu` in React and Vue) opens for a selected node of that type, placed at the node, instead of for selected text. A press in the editor after Escape shows a bubble again, even on the same selection. New message `imageDelete` (en, uz, ru).
- 1b4a256: Font, text colour and alignment menus in the default kit. With `fontFamily()`, `textColor()` or `textAlign()` in the editor, `<Advanced>` / `mountAdvanced()` adds its menu to the toolbar: colours with swatches, the alignment button showing the current alignment, all keyboard-accessible like the other kit menus. `formatting: false` leaves them out.
  
  - `@writeon/advanced/formatting`: `fontFamilies(editor)` and `textColors(editor)` list the configured fonts and colours, and `canAlignText(editor)` tells whether `textAlign()` is there, for menus of your own.
  - `@writeon/ui`: new messages `alignJustify` and `textAlign` (en, uz, ru).
- 9f651e1: Adding videos from the UI. With `video()` in the editor, the default kit (`mountAdvanced()` / `<Advanced>`) shows a Video button and a `/video` command that open a dialog: a link (YouTube, Vimeo or one of your providers; the dialog lists them and refuses any other link) and a title for screen readers. A toolbar above the selected video edits it (an unchanged link keeps the provider, id and start; a new link changes the video) or deletes it, and `Alt-F10` reaches it from the keyboard. The video UI is a separate file loaded only for editors with `video()`, and the `<writeon-editor>` CDN build leaves it out; `video: false` turns it off.
  
  - `@writeon/ui`: `createVideoDialog()`, the dialog's behaviour and accessibility without markup (focus kept inside, `Escape`, errors announced, hints described), and new messages `video`, `videoEdit`, `videoUrl`, `videoUrlHint`, `videoTitle`, `videoTitleHint`, `videoInvalid`, `videoInsert`, `videoSave`, `videoOptions`, `videoDelete` (en, uz, ru).
  - `@writeon/react`, `@writeon/vue`: `useVideoDialog()`.
  - `@writeon/advanced`: `insertVideo()` in an empty first line of a list item, which must stay a paragraph, now puts the video after it instead of failing.

### Patch Changes

- Updated dependencies [415df30]
  - @writeon/core@1.1.0

## 1.0.0

### Major Changes

- 6ce1b23: Writeon 1.0: from here on, semantic versioning as described on the stability page (https://writeon.kamgapir.uz/guide/stability). How to upgrade from 0.x: https://writeon.kamgapir.uz/guide/upgrade-1
  
  - The `rte-` prefix is now `writeon-` in every CSS class and variable (`.writeon-root`, `--writeon-color-accent`), data attribute (`data-writeon-item`, `data-writeon-upload`), generated id, and in the `class` of an embed in `toHTML()` (`writeon-embed`). HTML stored by 0.x still loads.
  - Removed the deprecated `editor.enable()` (use `editor.extend()`) and `format()` from `@writeon/ui` (use `formatMessage()`).
  - Stored documents need no change.

### Patch Changes

- Updated dependencies [ee7252d]
- Updated dependencies [6ce1b23]
  - @writeon/core@1.0.0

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

- 2c8f0d5: API review before 1.0:
  
  - `@writeon/ui`: `format()` is renamed to `formatMessage()`; `format()` still works, warns once, and is removed in 1.0. New `@writeon/ui/locales/en`, so every language loads the same way (`import(\`@writeon/ui/locales/${lang}\`)`). Heading levels are typed `HeadingLevel`.
  - `@writeon/react` (breaking in 0.x): `useToolbar()` returns the toolbar state as fields (`toolbar.active`, `toolbar.enabled`, `toolbar.focusId`) like the other hooks, instead of `toolbar.state`.
  - `@writeon/kit`: `exclude` takes the typed toolbar item ids, `headingLevels` the `HeadingLevel` type.

### Patch Changes

- Updated dependencies [2c8f0d5]
  - @writeon/core@0.3.0

## 0.1.1

### Patch Changes

- 433c72b: The published `package.json` no longer contains the workspace-only `@writeon/source` export condition, which pointed at `src/` files that are not in the package.
- cb188ef: `editor.isDestroyed` tells whether `destroy()` was called. The headless toolbar uses it: destroying the editor in the same tick as the first toolbar render (tests, mount-then-unmount) no longer throws "This editor was destroyed" from the toolbar's deferred refresh.
- Updated dependencies [433c72b]
- Updated dependencies [cb188ef]
  - @writeon/core@0.2.0

## 0.1.0

### Minor Changes

- d7ab2ba: Add tables. `advancedSchema()` gains `table`, `tableRow`, `tableCell` and `tableHeader` (compatible with prosemirror-tables; spans and column widths validated). New `table()` behaviour (cell selection, Tab between cells without trapping focus) and commands: `insertTable` (header row by default), add/delete rows and columns, merge/split cells, `toggleHeaderRow`, `deleteTable`. Markdown reads and writes GitHub tables. `createMenu()` items without `isActive` are actions (`menuitem`), for menus like table commands.
- 0849110: Font family, text colour and text alignment.
  
  - `@writeon/advanced/formatting`: `fontFamily({ fonts })` and `textColor({ colors })` marks (documents store only the configured ids; pasted text keeps a matching font or colour), `textAlign()` (`align` on paragraphs and headings, Mod-Shift-l/e/r), commands `setFontFamily()`, `setTextColor()`, `setTextAlign()`, and `activeFontFamily()`, `activeTextColor()`, `textAlignmentAt()` for menus. `textColor()` warns about colours under 4.5:1 contrast.
  - `@writeon/core`: `ExtensionSpec.attributes` lets an extension add an attribute (stored, parsed, rendered) to other extensions' node types.
  - `@writeon/html`: `toHTML()` / `toSafeHTML()` now write `style` with only `text-align`, `font-family` and `color` declarations whose values match strict patterns; everything else is still dropped.
  - `@writeon/ui`: messages for the font, colour and alignment controls (en, uz, ru).
- 66ed5dd: Kit part B: `@writeon/kit/advanced` (`mountAdvanced`, loaded on demand) and `<Advanced />` for React and Vue — image dialog and uploads with announced errors, table actions, task list and code block buttons in the kit toolbar, the `/` command menu, `@` mentions and the selection bubble, positioned with Floating UI. The kit toolbar docks above the on-screen keyboard on touch screens (`mobile: false` turns it off). New UI messages for these, in English, Uzbek and Russian.
- 5fb910c: The project is now called Writeon: packages are `@writeon/*` (were `@mfsv-rte/*`), error messages start with `[writeon]`, and the source export condition is `@writeon/source`.
- 2255f7d: Add slash commands and mentions. `createSuggestionMenu({ char, items, label })` (and `useSuggestionMenu()` for React and Vue) opens an inline list after a typed character; focus stays in the editor, which gets `aria-controls`, `aria-activedescendant` and `aria-autocomplete`, while arrows, Enter/Tab and Escape drive the list and a live region announces the count. Items may load asynchronously; stale answers are ignored. `filterSuggestions()` helps with static lists. `advancedSchema()` gains an inline `mention` node and `@writeon/advanced` an `insertMention()` command.
- f3c1854: Add the block type menu: `createMenu()` (WAI-ARIA menu button with `menuitemradio`), `basicBlockTypeItems()`, and `useMenu()` in the React and Vue adapters. New messages: `blockType`, `paragraph` (en, uz, ru).
- f5b7fe9: Add `createBubbleMenu()` (and `useBubbleMenu()` for React and Vue): a toolbar that appears next to selected text. It shows for text selections in a focused, editable editor once the pointer has finished selecting, is reached with Alt-F10 and left with Escape (focus and selection return to the editor), and gives a Floating UI–compatible `reference` for positioning. New `focusin`/`focusout` UI events.
- d60e17e: Add `createImageDialog()` (and `useImageDialog()` for React and Vue): an accessible modal dialog to add an image by address or edit the selected image. Focus moves in and is trapped, Escape closes, focus returns to the editor; alt text is required unless the image is marked decorative (`alt=""`). New messages in en/uz/ru. `applyProps()` now sets `checked` as a property.
- a253b96: Add `@writeon/ui`: headless, accessible toolbar (`createToolbar`, `basicToolbarItems`, `getCustomItemProps`) and link popover (`createLinkPopover`, `Mod-k` shortcut that can be changed or turned off), messages in English (default), Uzbek and Russian, and `applyProps` for use without a framework. React and Vue get `useToolbar` and `useLinkPopover`.
- 9680624: Add accessible tooltips (`createTooltip`, WCAG 1.4.13: hover and focus, Escape, hoverable, not on touch), `mergeElementProps` / React `mergeProps` to combine props on one element, a `title: false` option for the toolbar and link popover, and `useTooltip` in the React and Vue adapters.

### Patch Changes

- 79e2f37: Fixes found by the new browser tests:
  
  - Kit content styles now apply when the editor is mounted with `createEditor({ element })` on the `.rte-content` element itself (plain JavaScript). Before, only the React/Vue `<EditorContent>` layout was styled, so `white-space: pre-wrap` was missing and browsers stored typed spaces as non-breaking spaces.
  - The toolbar's first Tab stop is the first enabled item in DOM order, custom items included (the kit's text style menu). Before, it skipped custom items while Home moved to them.
- fb89d1a: The link form (`createLinkPopover()`, `useLinkPopover()`, the kit's link button) now closes on a press outside the form and its button — the page or another toolbar button — and leaves focus where the press put it. Before, it stayed open until Escape, Apply or Remove. The trigger props now include an `id`.
- 9cfccb2: A menu closed right after opening no longer moves focus to an item a frame later.
- Updated dependencies [45a5dd9]
- Updated dependencies [00f5395]
- Updated dependencies [4df575e]
- Updated dependencies [3a38467]
- Updated dependencies [0849110]
- Updated dependencies [5fb910c]
- Updated dependencies [f539081]
  - @writeon/core@0.1.0

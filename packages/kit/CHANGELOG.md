# @writeon/kit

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
- 0401290: Videos: `video({ providers?, paste? })` in the new entry `@writeon/advanced/video` adds a video block that stores `{ provider, id, title, start }`, never a player address. `youtube()` (plays from `youtube-nocookie.com`) and `vimeo()` (with `dnt=1`, unlisted videos) are built in; `defineVideoProvider()` adds your own: another site's player in a frame, or video files on your server (`kind: 'file'`, played by `<video>`). The provider's code makes the address, an `id` must match the provider's anchored pattern (checked by `validate()` and again before a player is shown), and an address that is not `https://` is refused. In the editor a click selects a video and a selected video plays; an address pasted alone into an empty paragraph becomes a video (one `Mod-z` gives the address back); pasted Quill `ql-video` frames and other players of your providers are kept, other frames dropped. Commands: `insertVideo()`, `insertVideoFromUrl()`, `updateVideo()`, `parseVideoUrl()`, `selectedVideo()`, `videoProviders()`. `toMarkdown()` writes a link to the video's page. The kit's `style.css` sizes players at 16:9 and outlines a selected video. Docs: the Videos recipe, with the CSP and a tested PHP sanitizer configuration (`writeon_sanitizer_config()` now returns the base configuration to extend).

### Patch Changes

- Updated dependencies [415df30]
- Updated dependencies [c63f54a]
- Updated dependencies [0aa2644]
- Updated dependencies [1b4a256]
- Updated dependencies [ceeeb7f]
- Updated dependencies [9f651e1]
- Updated dependencies [0401290]
  - @writeon/advanced@1.1.0
  - @writeon/core@1.1.0
  - @writeon/ui@1.1.0

## 1.0.0

### Major Changes

- 6ce1b23: Writeon 1.0: from here on, semantic versioning as described on the stability page (https://writeon.kamgapir.uz/guide/stability). How to upgrade from 0.x: https://writeon.kamgapir.uz/guide/upgrade-1
  
  - The `rte-` prefix is now `writeon-` in every CSS class and variable (`.writeon-root`, `--writeon-color-accent`), data attribute (`data-writeon-item`, `data-writeon-upload`), generated id, and in the `class` of an embed in `toHTML()` (`writeon-embed`). HTML stored by 0.x still loads.
  - Removed the deprecated `editor.enable()` (use `editor.extend()`) and `format()` from `@writeon/ui` (use `formatMessage()`).
  - Stored documents need no change.

### Patch Changes

- Updated dependencies [ee7252d]
- Updated dependencies [4a51703]
- Updated dependencies [6ce1b23]
  - @writeon/core@1.0.0
  - @writeon/advanced@1.0.0
  - @writeon/ui@1.0.0

## 1.0.0-rc.0

### Major Changes

- 6ce1b23: Writeon 1.0: from here on, semantic versioning as described on the stability page (https://writeon.kamgapir.uz/guide/stability). How to upgrade from 0.x: https://writeon.kamgapir.uz/guide/upgrade-1
  
  - The `rte-` prefix is now `writeon-` in every CSS class and variable (`.writeon-root`, `--writeon-color-accent`), data attribute (`data-writeon-item`, `data-writeon-upload`), generated id, and in the `class` of an embed in `toHTML()` (`writeon-embed`). HTML stored by 0.x still loads.
  - Removed the deprecated `editor.enable()` (use `editor.extend()`) and `format()` from `@writeon/ui` (use `formatMessage()`).
  - Stored documents need no change.

### Patch Changes

- Updated dependencies [6ce1b23]
  - @writeon/core@1.0.0-rc.0
  - @writeon/advanced@1.0.0-rc.0
  - @writeon/ui@1.0.0-rc.0

## 0.2.0

### Minor Changes

- 2c8f0d5: API review before 1.0:
  
  - `@writeon/ui`: `format()` is renamed to `formatMessage()`; `format()` still works, warns once, and is removed in 1.0. New `@writeon/ui/locales/en`, so every language loads the same way (`import(\`@writeon/ui/locales/${lang}\`)`). Heading levels are typed `HeadingLevel`.
  - `@writeon/react` (breaking in 0.x): `useToolbar()` returns the toolbar state as fields (`toolbar.active`, `toolbar.enabled`, `toolbar.focusId`) like the other hooks, instead of `toolbar.state`.
  - `@writeon/kit`: `exclude` takes the typed toolbar item ids, `headingLevels` the `HeadingLevel` type.

### Patch Changes

- Updated dependencies [2c8f0d5]
- Updated dependencies [2c8f0d5]
- Updated dependencies [2c8f0d5]
  - @writeon/advanced@0.2.0
  - @writeon/core@0.3.0
  - @writeon/ui@0.2.0

## 0.1.1

### Patch Changes

- 433c72b: The published `package.json` no longer contains the workspace-only `@writeon/source` export condition, which pointed at `src/` files that are not in the package.
- Updated dependencies [433c72b]
- Updated dependencies [cb188ef]
  - @writeon/advanced@0.1.1
  - @writeon/core@0.2.0
  - @writeon/ui@0.1.1

## 0.1.0

### Minor Changes

- 66ed5dd: Kit part B: `@writeon/kit/advanced` (`mountAdvanced`, loaded on demand) and `<Advanced />` for React and Vue — image dialog and uploads with announced errors, table actions, task list and code block buttons in the kit toolbar, the `/` command menu, `@` mentions and the selection bubble, positioned with Floating UI. The kit toolbar docks above the on-screen keyboard on touch screens (`mobile: false` turns it off). New UI messages for these, in English, Uzbek and Russian.
- db8c2e1: Add the default kit: `mountToolbar(el, editor, options)` builds a ready-made toolbar (undo/redo, text style menu, marks, lists, quote, clear formatting, link form, tooltips) on top of `@writeon/ui`, `@writeon/kit/style.css` themes it and the content through `--rte-*` variables with automatic and explicit dark mode, and `@writeon/kit/react` / `@writeon/kit/vue` wrap it as `<Toolbar />`. Icons are from Lucide (ISC).
- 5fb910c: The project is now called Writeon: packages are `@writeon/*` (were `@mfsv-rte/*`), error messages start with `[writeon]`, and the source export condition is `@writeon/source`.

### Patch Changes

- 00f5395: Error messages that say how to fix the mistake, and docs inside the package:
  
  - Loading a document with a node or mark no extension defines now names it and points at `advancedSchema()` and `validate()`, instead of ProseMirror's "Unknown node type". Content that does not fit the schema says so the same way. An empty document (`content: []`) is accepted.
  - `editor.run()`, `editor.can()` and `tx.run()` throw when given a command factory (`toggleBold` instead of `toggleBold()`); before, nothing happened.
  - Duplicate and missing-extension errors say how to configure the preset or what to add.
  - New `docFromJSON(schema, json)` in `@writeon/core/extension`, used by the editor, `toHTML()` and `toMarkdown()`.
  - Every package has a README; `@writeon/core` ships `llms.txt` and `llms-full.txt` (the whole documentation of its version) for AI coding assistants.
- 79e2f37: Fixes found by the new browser tests:
  
  - Kit content styles now apply when the editor is mounted with `createEditor({ element })` on the `.rte-content` element itself (plain JavaScript). Before, only the React/Vue `<EditorContent>` layout was styled, so `white-space: pre-wrap` was missing and browsers stored typed spaces as non-breaking spaces.
  - The toolbar's first Tab stop is the first enabled item in DOM order, custom items included (the kit's text style menu). Before, it skipped custom items while Home moved to them.
- Updated dependencies [45a5dd9]
- Updated dependencies [3629cd2]
- Updated dependencies [d7ab2ba]
- Updated dependencies [00f5395]
- Updated dependencies [4df575e]
- Updated dependencies [3a38467]
- Updated dependencies [79e2f37]
- Updated dependencies [1a18056]
- Updated dependencies [0849110]
- Updated dependencies [66ed5dd]
- Updated dependencies [fb89d1a]
- Updated dependencies [5fb910c]
- Updated dependencies [f539081]
- Updated dependencies [2255f7d]
- Updated dependencies [f3c1854]
- Updated dependencies [f5b7fe9]
- Updated dependencies [d60e17e]
- Updated dependencies [9cfccb2]
- Updated dependencies [a253b96]
- Updated dependencies [9680624]
  - @writeon/core@0.1.0
  - @writeon/advanced@0.1.0
  - @writeon/ui@0.1.0

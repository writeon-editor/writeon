# @writeon/markdown

## 1.1.0

### Minor Changes

- 0401290: Videos: `video({ providers?, paste? })` in the new entry `@writeon/advanced/video` adds a video block that stores `{ provider, id, title, start }`, never a player address. `youtube()` (plays from `youtube-nocookie.com`) and `vimeo()` (with `dnt=1`, unlisted videos) are built in; `defineVideoProvider()` adds your own: another site's player in a frame, or video files on your server (`kind: 'file'`, played by `<video>`). The provider's code makes the address, an `id` must match the provider's anchored pattern (checked by `validate()` and again before a player is shown), and an address that is not `https://` is refused. In the editor a click selects a video and a selected video plays; an address pasted alone into an empty paragraph becomes a video (one `Mod-z` gives the address back); pasted Quill `ql-video` frames and other players of your providers are kept, other frames dropped. Commands: `insertVideo()`, `insertVideoFromUrl()`, `updateVideo()`, `parseVideoUrl()`, `selectedVideo()`, `videoProviders()`. `toMarkdown()` writes a link to the video's page. The kit's `style.css` sizes players at 16:9 and outlines a selected video. Docs: the Videos recipe, with the CSP and a tested PHP sanitizer configuration (`writeon_sanitizer_config()` now returns the base configuration to extend).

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

## 0.1.2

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
- b585967: Add `@writeon/markdown` with `fromMarkdown()` and `toMarkdown()`, DOM-free, built on marked's lexer. Raw HTML in Markdown stays plain text, unsafe links keep only their text, and output text is escaped so it reads back literally. Custom `rules` (parse) and `nodes`/`marks` (serialize) extend it for your own extensions.
- c7fec76: Add opt-in paste extensions. `officePaste()` (from `@writeon/html`) turns Microsoft Word's `mso-list` paragraphs into real nested lists. `markdownPaste()` (from `@writeon/markdown/paste`) formats plain-text Markdown on paste; its parser loads in the background on first focus, so it adds about 0.6 KB to the main bundle. Paste-as-plain-text and pastes that carry HTML are left alone.
- 5fb910c: The project is now called Writeon: packages are `@writeon/*` (were `@mfsv-rte/*`), error messages start with `[writeon]`, and the source export condition is `@writeon/source`.

### Patch Changes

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

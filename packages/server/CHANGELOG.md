# @writeon/server

## 1.1.0

### Patch Changes

- Updated dependencies [415df30]
  - @writeon/core@1.1.0
  - @writeon/html@1.1.0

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
  - @writeon/html@1.0.0

## 1.0.0-rc.0

### Major Changes

- 6ce1b23: Writeon 1.0: from here on, semantic versioning as described on the stability page (https://writeon.kamgapir.uz/guide/stability). How to upgrade from 0.x: https://writeon.kamgapir.uz/guide/upgrade-1
  
  - The `rte-` prefix is now `writeon-` in every CSS class and variable (`.writeon-root`, `--writeon-color-accent`), data attribute (`data-writeon-item`, `data-writeon-upload`), generated id, and in the `class` of an embed in `toHTML()` (`writeon-embed`). HTML stored by 0.x still loads.
  - Removed the deprecated `editor.enable()` (use `editor.extend()`) and `format()` from `@writeon/ui` (use `formatMessage()`).
  - Stored documents need no change.

### Patch Changes

- Updated dependencies [6ce1b23]
  - @writeon/core@1.0.0-rc.0
  - @writeon/html@1.0.0-rc.0

## 0.2.0

### Minor Changes

- 2c8f0d5: `toHTML()`, `toSafeHTML()` and `validate()` take the allowed URL protocols from the `link()` extension you pass (`basic({ link: { protocols } })`), like the editor and `@writeon/markdown` already did. Before, they used the defaults unless you repeated the list in `urls.protocols`, so `validate()` silently removed links the editor allowed (for example `sms:`). `urls.protocols` still overrides.

### Patch Changes

- 6515e73: `validate()` keeps the column widths of a resized table. It treated a list attribute (a table cell's `colwidth`, such as `[120]`) as invalid: strip mode dropped the widths, and strict mode refused the document. Lists of plain values are now copied and checked by the schema like any other attribute.
- Updated dependencies [2c8f0d5]
- Updated dependencies [2c8f0d5]
  - @writeon/core@0.3.0
  - @writeon/html@0.2.0

## 0.1.1

### Patch Changes

- 433c72b: The published `package.json` no longer contains the workspace-only `@writeon/source` export condition, which pointed at `src/` files that are not in the package.
- Updated dependencies [433c72b]
- Updated dependencies [cb188ef]
  - @writeon/core@0.2.0
  - @writeon/html@0.1.1

## 0.1.0

### Minor Changes

- 1a18056: Custom blocks: `@writeon/advanced/embed`.
  
  - `embed({ kinds })`: a block node `{ kind, props }` for content your front end renders (a product list, pickup branches…). Each kind can have typed settings (`string`, `number`, `boolean`, `enum`; required, default, min/max). Rendered as `<div data-embed data-props>[[Label]]</div>`; Markdown `[[kind {json}]]` both ways.
  - Commands `insertEmbed(kind, props)`, `updateEmbed(props)`; helpers `embedKinds()`, `selectedEmbed()`, `embedPropsError()`, `embedDefaults()`.
  - `@writeon/server`: attributes may be flat objects of plain values (no nesting, no `__proto__`), and a node type can define `validateAttrs(attrs)` for checks across attributes; `validate()` removes nodes that fail it.
- d82e213: Add `@writeon/html` with `toHTML()` (DOM-free, safe by construction) and `fromHTML()` (parses in an inert template and keeps only what the schema allows). `@writeon/server`'s `toSafeHTML()` now uses the same renderer. `EditorContent` in React and Vue accepts an optional `html` prop so server-rendered pages show the content before the editor mounts.
- 5fb910c: The project is now called Writeon: packages are `@writeon/*` (were `@mfsv-rte/*`), error messages start with `[writeon]`, and the source export condition is `@writeon/source`.
- f539081: Add `@writeon/server` with `validate()` (strip/strict modes, size/depth/node limits, URL allow-list, prototype-pollution safe) and `toSafeHTML()` (DOM-free, escaped, schema-only output). Core adds `migrateDoc()` for the document format version, `createSchema()` in `@writeon/core/extension`, strict attribute validation for heading levels, list numbers and link URLs, and puts `link` first in `basic()` so links are not split by other marks.

### Patch Changes

- Updated dependencies [45a5dd9]
- Updated dependencies [00f5395]
- Updated dependencies [4df575e]
- Updated dependencies [3a38467]
- Updated dependencies [0849110]
- Updated dependencies [d82e213]
- Updated dependencies [c7fec76]
- Updated dependencies [5fb910c]
- Updated dependencies [f539081]
  - @writeon/core@0.1.0
  - @writeon/html@0.1.0

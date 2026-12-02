# @writeon/kit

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

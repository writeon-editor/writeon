# @writeon/react

## 1.1.0

### Minor Changes

- 9f651e1: Adding videos from the UI. With `video()` in the editor, the default kit (`mountAdvanced()` / `<Advanced>`) shows a Video button and a `/video` command that open a dialog: a link (YouTube, Vimeo or one of your providers; the dialog lists them and refuses any other link) and a title for screen readers. A toolbar above the selected video edits it (an unchanged link keeps the provider, id and start; a new link changes the video) or deletes it, and `Alt-F10` reaches it from the keyboard. The video UI is a separate file loaded only for editors with `video()`, and the `<writeon-editor>` CDN build leaves it out; `video: false` turns it off.
  
  - `@writeon/ui`: `createVideoDialog()`, the dialog's behaviour and accessibility without markup (focus kept inside, `Escape`, errors announced, hints described), and new messages `video`, `videoEdit`, `videoUrl`, `videoUrlHint`, `videoTitle`, `videoTitleHint`, `videoInvalid`, `videoInsert`, `videoSave`, `videoOptions`, `videoDelete` (en, uz, ru).
  - `@writeon/react`, `@writeon/vue`: `useVideoDialog()`.
  - `@writeon/advanced`: `insertVideo()` in an empty first line of a list item, which must stay a paragraph, now puts the video after it instead of failing.

### Patch Changes

- Updated dependencies [415df30]
- Updated dependencies [c63f54a]
- Updated dependencies [0aa2644]
- Updated dependencies [1b4a256]
- Updated dependencies [9f651e1]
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
- Updated dependencies [6ce1b23]
  - @writeon/core@1.0.0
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
  - @writeon/core@0.3.0
  - @writeon/ui@0.2.0

## 0.1.1

### Patch Changes

- 433c72b: The published `package.json` no longer contains the workspace-only `@writeon/source` export condition, which pointed at `src/` files that are not in the package.
- Updated dependencies [433c72b]
- Updated dependencies [cb188ef]
  - @writeon/core@0.2.0
  - @writeon/ui@0.1.1

## 0.1.0

### Minor Changes

- edcee9f: Add React and Vue adapters: `useEditor()`, `useEditorState()` and `<EditorContent>`.
- d82e213: Add `@writeon/html` with `toHTML()` (DOM-free, safe by construction) and `fromHTML()` (parses in an inert template and keeps only what the schema allows). `@writeon/server`'s `toSafeHTML()` now uses the same renderer. `EditorContent` in React and Vue accepts an optional `html` prop so server-rendered pages show the content before the editor mounts.
- 5fb910c: The project is now called Writeon: packages are `@writeon/*` (were `@mfsv-rte/*`), error messages start with `[writeon]`, and the source export condition is `@writeon/source`.
- 2255f7d: Add slash commands and mentions. `createSuggestionMenu({ char, items, label })` (and `useSuggestionMenu()` for React and Vue) opens an inline list after a typed character; focus stays in the editor, which gets `aria-controls`, `aria-activedescendant` and `aria-autocomplete`, while arrows, Enter/Tab and Escape drive the list and a live region announces the count. Items may load asynchronously; stale answers are ignored. `filterSuggestions()` helps with static lists. `advancedSchema()` gains an inline `mention` node and `@writeon/advanced` an `insertMention()` command.
- f3c1854: Add the block type menu: `createMenu()` (WAI-ARIA menu button with `menuitemradio`), `basicBlockTypeItems()`, and `useMenu()` in the React and Vue adapters. New messages: `blockType`, `paragraph` (en, uz, ru).
- f5b7fe9: Add `createBubbleMenu()` (and `useBubbleMenu()` for React and Vue): a toolbar that appears next to selected text. It shows for text selections in a focused, editable editor once the pointer has finished selecting, is reached with Alt-F10 and left with Escape (focus and selection return to the editor), and gives a Floating UI–compatible `reference` for positioning. New `focusin`/`focusout` UI events.
- d60e17e: Add `createImageDialog()` (and `useImageDialog()` for React and Vue): an accessible modal dialog to add an image by address or edit the selected image. Focus moves in and is trapped, Escape closes, focus returns to the editor; alt text is required unless the image is marked decorative (`alt=""`). New messages in en/uz/ru. `applyProps()` now sets `checked` as a property.
- a253b96: Add `@writeon/ui`: headless, accessible toolbar (`createToolbar`, `basicToolbarItems`, `getCustomItemProps`) and link popover (`createLinkPopover`, `Mod-k` shortcut that can be changed or turned off), messages in English (default), Uzbek and Russian, and `applyProps` for use without a framework. React and Vue get `useToolbar` and `useLinkPopover`.
- 9680624: Add accessible tooltips (`createTooltip`, WCAG 1.4.13: hover and focus, Escape, hoverable, not on touch), `mergeElementProps` / React `mergeProps` to combine props on one element, a `title: false` option for the toolbar and link popover, and `useTooltip` in the React and Vue adapters.

### Patch Changes

- fb89d1a: The link form (`createLinkPopover()`, `useLinkPopover()`, the kit's link button) now closes on a press outside the form and its button — the page or another toolbar button — and leaves focus where the press put it. Before, it stayed open until Escape, Apply or Remove. The trigger props now include an `id`.
- 9cfccb2: `useMenu()` and `useLinkPopover()` now pass `openMenu(focus)`, `close({ focus })` and `close({ focusEditor })` options through to the controller, like `@writeon/ui` does.
- Updated dependencies [45a5dd9]
- Updated dependencies [d7ab2ba]
- Updated dependencies [00f5395]
- Updated dependencies [4df575e]
- Updated dependencies [3a38467]
- Updated dependencies [79e2f37]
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
  - @writeon/ui@0.1.0

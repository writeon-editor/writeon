# @writeon/element

## 1.1.0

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
  - @writeon/html@1.1.0
  - @writeon/kit@1.1.0
  - @writeon/ui@1.1.0

## 1.0.0

### Major Changes

- 6ce1b23: Writeon 1.0: from here on, semantic versioning as described on the stability page (https://writeon.kamgapir.uz/guide/stability). How to upgrade from 0.x: https://writeon.kamgapir.uz/guide/upgrade-1
  
  - The `rte-` prefix is now `writeon-` in every CSS class and variable (`.writeon-root`, `--writeon-color-accent`), data attribute (`data-writeon-item`, `data-writeon-upload`), generated id, and in the `class` of an embed in `toHTML()` (`writeon-embed`). HTML stored by 0.x still loads.
  - Removed the deprecated `editor.enable()` (use `editor.extend()`) and `format()` from `@writeon/ui` (use `formatMessage()`).
  - Stored documents need no change.

### Patch Changes

- ee7252d: - `editor.getText()`: the document as plain text, with a blank line between blocks (`blockSeparator` to change it), for example to count words. A line break is `\n` (also in text copied to the clipboard) and a mention is `@` and its label.
  - `<writeon-editor>` warns in the console when it has a `value` attribute, which it does not read: put the value in a `<textarea>` inside it, or set the `value` property.
- Updated dependencies [ee7252d]
- Updated dependencies [4a51703]
- Updated dependencies [6ce1b23]
  - @writeon/core@1.0.0
  - @writeon/advanced@1.0.0
  - @writeon/html@1.0.0
  - @writeon/ui@1.0.0
  - @writeon/kit@1.0.0

## 1.0.0-rc.1

### Patch Changes

- ee7252d: - `editor.getText()`: the document as plain text, with a blank line between blocks (`blockSeparator` to change it), for example to count words. A line break is `\n` (also in text copied to the clipboard) and a mention is `@` and its label.
  - `<writeon-editor>` warns in the console when it has a `value` attribute, which it does not read: put the value in a `<textarea>` inside it, or set the `value` property.
- Updated dependencies [ee7252d]
  - @writeon/core@1.0.0-rc.1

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
  - @writeon/html@1.0.0-rc.0
  - @writeon/ui@1.0.0-rc.0
  - @writeon/kit@1.0.0-rc.0

## 0.2.0

### Minor Changes

- 2c8f0d5: `<writeon-editor>` has the `disabled`, `readOnly` and `required` properties (reflecting the attributes) and `labels`, like a textarea.

### Patch Changes

- Updated dependencies [2c8f0d5]
- Updated dependencies [2c8f0d5]
- Updated dependencies [2c8f0d5]
- Updated dependencies [2c8f0d5]
  - @writeon/advanced@0.2.0
  - @writeon/core@0.3.0
  - @writeon/ui@0.2.0
  - @writeon/kit@0.2.0
  - @writeon/html@0.2.0

## 0.1.0

### Minor Changes

- 1f9f535: New package: `<writeon-editor>`, a form-associated web component. A `<textarea>` inside is the field until the element starts (and if JavaScript does not load), the form submits HTML or JSON, the original value is submitted unchanged until the user edits, and `required`, reset, disabled fieldsets and `<label for>` work like a textarea.

### Patch Changes

- 6c7b199: A CDN build in one file (`dist/cdn/writeon-editor.js`) for pages without a build step. The fallback `<textarea>` now stays in the element, hidden and out of the form, holding the current value: a copy of the page (Turbo's cache, back navigation) starts with the edited text instead of an empty editor.

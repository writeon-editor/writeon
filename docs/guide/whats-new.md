---
description: "The highlights of each Writeon minor and major version, with examples. Every change is on the Releases page."
---

# What’s new

The highlights of each minor and major version, newest first. Every change, fixes included, is on the [Releases](../releases) page.

## 1.0

The first release covered by the [stability promise](./stability): from here on, only a major version breaks the API, and every 1.x reads every document stored since 0.1.0. Coming from 0.x: [Upgrading to 1.0](./upgrade-1).

### One version for all packages

All `@writeon/*` packages are released together, with one version number. Install the same version of each; `@writeon/kit@1.2.0` works with `@writeon/core@1.2.0`.

### One prefix: `writeon-`

Classes, CSS variables, data attributes and ids use `writeon-` (`.writeon-root`, `--writeon-color-accent`). HTML stored by 0.x still loads.

### Plain text of the document

`editor.getText()` returns the text with a blank line between blocks, for example to count words:

```ts
const words = editor.getText().split(/\s+/).filter(Boolean).length
```

### Moving HTML from another editor

`inspectHTML()` reads HTML like `fromHTML()` and lists what the document would not keep: tags, attributes and styles. Run it over stored content before you switch; [Moving existing HTML](../recipes/existing-html) shows the whole way.

```ts
const { doc, dropped } = inspectHTML(row.body, { extensions })
// [{ kind: 'element', name: 'iframe', count: 1, textKept: false }, …]
```

### Justified text

`textAlign()` also justifies: `setTextAlign('justify')`, `Mod-Shift-j`, and `text-align: justify` in pasted or stored HTML.

### Clearer APIs

- `editor.extend()` adds extensions to a running editor (was `enable()`).
- `activeTextAlign(editor)`, `activeFontFamily(editor)`, `activeTextColor(editor)`, `embedKinds(editor)` and `selectedEmbed(editor)` take the editor.
- `HeadingLevel` (`1` to `6`) types heading levels; `formatMessage()` from `@writeon/ui` fills message templates.
- `<writeon-editor>` has `disabled`, `readOnly`, `required` and `labels` like a `<textarea>`, and warns when given a `value` attribute it does not read.
- Allowed link protocols come from `link()` in your extensions, also in `validate()` and `toSafeHTML()`.

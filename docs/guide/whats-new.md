---
description: "The highlights of each Writeon minor and major version, with examples. Every change is on the Releases page."
---

# What’s new

The highlights of each minor and major version, newest first. Every change, fixes included, is on the [Releases](../releases) page.

## 1.1

Everything in 1.1 is additive: no code changes are needed, and documents stored before still load and render as before.

### Font, colour, highlight and alignment menus {#font-colour-highlight-and-alignment-menus}

Add a formatting extension, and the default kit puts its menu in the toolbar, with the values your design allows. Documents store only the ids (`"brand"`, `"serif"`), never CSS.

```ts
import { fontFamily, highlight, textAlign, textColor } from '@writeon/advanced/formatting'

const extensions = [
  ...basic(),
  advancedSchema(),
  fontFamily({ fonts: [{ id: 'serif', label: 'Serif', css: 'Georgia, serif' }] }),
  textColor({ colors: [{ id: 'brand', label: 'Red', value: '#C00414' }] }),
  highlight(), // yellow, green, blue and pink; Mod-Shift-h
  textAlign(), // Mod-Shift-l/e/r/j
]
```

The highlight (background colour) is new: `<mark data-highlight>`, a plain pasted `<mark>` becomes the first colour, and it wraps the other marks, so coloured text inside it keeps its colour. See [Default kit](./kit#font-colour-and-alignment-menus) and [Basic and advanced](./basic-and-advanced#fonts-colours-and-alignment), both with live examples.

### Image sizes

Drag a handle at the corner or side of a selected image to resize it, keeping its proportions; it snaps to 100, 75, 50 and 25% of the natural size, and one undo reverts it. A toolbar above the selected image (`Alt-F10` from the keyboard) and the kit's Image menu offer the same sizes. `resizeImage(0.5)` does it from code. Only `width` and `height` change, so the HTML output stays the same. See [Image sizes](../recipes/image-size).

### Videos

`video()` from the new `@writeon/advanced/video` adds YouTube and Vimeo videos, and your own providers with `defineVideoProvider()`. A document stores the provider and the id, never a player address, so a document cannot frame another site:

```json
{ "type": "video", "attrs": { "provider": "youtube", "id": "aqz-KE-bpKQ", "title": "Big Buck Bunny", "start": null } }
```

A link pasted alone on an empty line becomes a video. The kit adds a Video button, a `/video` command, a dialog and a toolbar for the selected video. [Videos](../recipes/video) has live examples, the CSP and a tested PHP sanitizer configuration.

### Live examples in the docs

Most guide pages now have examples you can try, with their code in a tab next to them: the commands, saving, the kit menus, a headless toolbar, `<writeon-editor>` in a form, `validate()` on a forged request, and more. Each one is the same file that is shown, and it is type-checked.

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

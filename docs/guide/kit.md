---
description: "The ready-made UI: one CSS file, a toolbar and the advanced UI, with theming, dark mode and phone layout."
---

# Default kit

`@writeon/kit` is a ready-made UI on top of the [headless controllers](./headless-ui): one CSS file, a toolbar, and the advanced UI.

**Kit or headless?** Take the kit when you want an editor that works and looks finished now; you change its colours, corners and font with CSS variables ([Theme](#theme)). Take [headless UI](./headless-ui) when the buttons and menus must be your own components, from your design system. The kit uses the same controllers, so you can start with it and replace a part later.

<LiveEditor />

## Use it

::: code-group

<<< @/snippets/kit-react.tsx [React]

<<< @/snippets/KitVue.vue [Vue]

<<< @/snippets/kit-vanilla.ts [Vanilla]

:::

- `.writeon-root` is the frame; `.writeon-content` styles the document (headings, lists, code, tables, task lists, images, mentions) without Tailwind Typography.
- `<Toolbar>` / `mountToolbar()`: undo/redo, text style menu, marks, lists, quote, clear formatting, link, tooltips. Options: `messages`, `blockTypes`, `headingLevels`, `link`, `exclude`, `mobile`.
- `<Advanced>` / `mountAdvanced()` needs `advancedSchema()` in the editor. It turns on the advanced behaviour and adds:
  - image, table, task list and code block buttons to the toolbar;
  - font, text colour, highlight and alignment menus, when their extensions are in the editor (see [below](#font-colour-and-alignment-menus));
  - the image dialog, and with `upload`, uploads from the device, drop and paste;
  - the `/` command menu (`slash`), `@` mentions (`mentions`), and the selection bubble (`bubble`).

Its code is a separate chunk, loaded after mount.

## Font, colour and alignment menus

Add a formatting extension from [`@writeon/advanced/formatting`](./basic-and-advanced#fonts-colours-and-alignment) to the editor, and `<Advanced>` puts its menu in the toolbar. There is nothing else to wire up: the menu reads the fonts and colours from the extension, so the toolbar and the documents always agree.

| Menu | Appears when the editor has | The button shows |
| --- | --- | --- |
| Font | `fontFamily({ fonts })` | the font at the selection, in its accessible name ("Font: Serif") |
| Text color | `textColor({ colors })` | a bar under the letter in the colour at the selection |
| Highlight | `highlight()` | the highlighter icon on the highlight at the selection |
| Text alignment | `textAlign()` | the icon of the alignment at the selection |

::: code-group

<<< @/snippets/kit-formatting.tsx [React]

<<< @/snippets/KitFormatting.vue [Vue]

:::

The same in plain JavaScript, running: select some text and open the menus in the toolbar.

<Demo name="kit-formatting">

<<< @/snippets/demo-kit-formatting.ts

</Demo>

What the user gets:

- **Font, Text color and Highlight** apply to the selected text, or to what is typed next. The first choice, "Default font" / "Default color" / "No highlight", removes it. Each colour has a swatch next to its label. `Mod-Shift-h` highlights in the first colour without the menu, and removes it again.
- **Highlight labels:** `highlight()` without `colors` has yellow, green, blue and pink labelled in English. With a translated kit, pass `colors` with labels in your language, as in the example above.
- **Text alignment** applies to the selected paragraphs and headings: left, center, right or justify. The shortcuts `Mod-Shift-l`, `Mod-Shift-e`, `Mod-Shift-r` and `Mod-Shift-j` do the same without the menu.
- **The checked choice is the current one.** With a mixed selection (two colours), the default choice is checked; choosing a colour colours all of it.
- **Keyboard:** the menus are part of the toolbar's arrow-key navigation. `Enter`, `Space` or `ArrowDown` opens a menu on the checked choice, arrow keys move, a letter jumps to a label, `Enter` applies, `Escape` closes back to the button.
- **Screen readers** hear the menu name and the current choice ("Text color: Red"), and each choice as checked or not. That is why colour labels should be words ("Red", "Brand gray"), not `#C00414`.

To leave the menus out but keep the extensions (for example, colours only set by your own buttons), pass `formatting: false`:

::: code-group

```tsx [React]
<Advanced editor={editor} formatting={false} />
```

```vue [Vue]
<Advanced :editor="editor" :formatting="false" />
```

:::

The menus are styled like the other kit menus. A swatch is a `.writeon-swatch` with its colour in `--writeon-swatch`, set through the DOM, not a `style` attribute, so it works under a Content Security Policy without `'unsafe-inline'`. For a menu of your own, see [Your own toolbar](../recipes/custom-toolbar#a-colour-menu-of-your-own).

## Image sizes

While an image is selected, the toolbar's Image button opens a menu: **Edit image…**, **Original size**, **75%**, **50%** and **25%** of the image's natural size, with the current size checked. Handles at the corners and sides resize it by dragging, keeping its proportions, with the size shown and snapping to those sizes; one undo step reverts it. A toolbar above the selected image offers the same (and Delete image); `Alt-F10` reaches it from the keyboard. Pass `imageResize: false` to leave the handles out, `imageToolbar: false` to leave that toolbar out. See [Image sizes](../recipes/image-size).

## Videos

With `video()` from `@writeon/advanced/video` in the editor, the toolbar gets a **Video** button and the `/` menu a **Video** command. Both open a dialog that adds a video from a YouTube or Vimeo link (or one of [your own providers](../recipes/video#your-own-providers)), with a title for screen readers. A toolbar above the selected video edits or deletes it (`Alt-F10` from the keyboard). The video UI loads only for editors with `video()`; `video: false` leaves it out. See [Videos](../recipes/video#in-the-default-kit), with a live example.

## Theme

Every colour, radius and font is a CSS variable on `.writeon-root`:

```css
.writeon-root {
  --writeon-color-accent: #0d9488;
  --writeon-color-accent-soft: #ccfbf1;
  --writeon-color-accent-text: #115e59;
  --writeon-radius: 4px;
  --writeon-font: "Inter", sans-serif;
}
```

Dark mode follows the system. To choose explicitly, set `data-theme="dark"` or `data-theme="light"` on `.writeon-root` or any ancestor.

A rule on `.writeon-root` sets the colour for both themes. If your accent is too dark on a dark background, give the dark theme its own values too:

```css
.writeon-root[data-theme="dark"],
[data-theme="dark"] .writeon-root {
  --writeon-color-accent: #2dd4bf;
  --writeon-color-accent-soft: rgb(45 212 191 / 0.2);
  --writeon-color-accent-text: #99f6e4;
}
/* When dark mode follows the system (no data-theme anywhere). */
@media (prefers-color-scheme: dark) {
  .writeon-root:not([data-theme], [data-theme] *) {
    --writeon-color-accent: #2dd4bf;
    --writeon-color-accent-soft: rgb(45 212 191 / 0.2);
    --writeon-color-accent-text: #99f6e4;
  }
}
```

The other variables (`--writeon-color-bg`, `-fg`, `-border`, `-muted` and more) are listed at the top of `@writeon/kit/style.css`.

Each kit rule has the specificity of one class, so CSS resets such as Tailwind's preflight do not undo it, and any rule of yours with one class overrides it.

## On phones

On touch screens the toolbar docks above the on-screen keyboard while the editor has focus, and scrolls sideways. The selection bubble is off there, because the system shows its own menu. Turn docking off with `mobile: false`.

## Size

About 3 KB of JavaScript and 3.5 KB of CSS (gzip) for the toolbar and styles; the advanced UI is about 11 KB, including Floating UI, loaded on demand.

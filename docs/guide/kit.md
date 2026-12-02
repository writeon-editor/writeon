---
description: "The ready-made UI: one CSS file, a toolbar and the advanced UI, with theming, dark mode and phone layout."
---

# Default kit

`@writeon/kit` is a ready-made UI on top of the headless controllers: one CSS file, a toolbar, and the advanced UI.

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
  - the image dialog, and with `upload`, uploads from the device, drop and paste;
  - the `/` command menu (`slash`), `@` mentions (`mentions`), and the selection bubble (`bubble`).

Its code is a separate chunk, loaded after mount.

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

Each kit rule has the specificity of one class, so CSS resets such as Tailwind's preflight do not undo it, and any rule of yours with one class overrides it.

## On phones

On touch screens the toolbar docks above the on-screen keyboard while the editor has focus, and scrolls sideways. The selection bubble is off there, because the system shows its own menu. Turn docking off with `mobile: false`.

## Size

About 3 KB of JavaScript and 3.5 KB of CSS (gzip) for the toolbar and styles; the advanced UI is about 11 KB, including Floating UI, loaded on demand.

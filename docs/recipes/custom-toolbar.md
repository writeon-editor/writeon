---
description: "Build your own toolbar on the headless controllers, keeping keyboard support and ARIA."
---

# Your own toolbar

The kit is optional. With `@writeon/ui` you keep the keyboard support and ARIA and write your own markup, for example with Tailwind:

::: code-group

<<< @/snippets/headless-react.tsx [React]

<<< @/snippets/HeadlessToolbar.vue [Vue]

:::

What you get from `getItemProps()`: `type="button"`, `aria-label`, `aria-pressed` for toggles, `aria-keyshortcuts`, `disabled` when the command cannot run here, the roving `tabindex`, and handlers that keep the editor's selection when a button is clicked.

To add something that is not a command button (a link button, a menu trigger) to the arrow-key navigation, use `getCustomItemProps(id, props)`.

For plain JavaScript, see [Headless UI](../guide/headless-ui#plain-javascript).

## A colour menu of your own

`useMenu()` gives a menu button with the same keyboard support and ARIA as the kit's. Build its choices from `textColors(editor)`, so the menu offers exactly the colours the editor accepts:

::: code-group

<<< @/snippets/color-menu-react.tsx [React]

<<< @/snippets/ColorMenu.vue [Vue]

:::

- `isActive` makes each item a choice (`menuitemradio`), and the first active one is checked.
- `useEditorState()` re-renders the button when the colour at the selection changes.
- The same works for fonts (`fontFamilies`, `setFontFamily`, `activeFontFamily`) and alignment (`setTextAlign`, `activeTextAlign`).

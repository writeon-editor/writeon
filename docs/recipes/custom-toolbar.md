---
description: "Build your own toolbar on the headless controllers, keeping keyboard support and ARIA."
---

# Your own toolbar

The kit is optional. With `@mfsv-rte/ui` you keep the keyboard support and ARIA and write your own markup, for example with Tailwind:

<<< @/snippets/headless-react.tsx

What you get from `getItemProps()`: `type="button"`, `aria-label`, `aria-pressed` for toggles, `aria-keyshortcuts`, `disabled` when the command cannot run here, the roving `tabindex`, and handlers that keep the editor's selection when a button is clicked.

To add something that is not a command button (a link button, a menu trigger) to the arrow-key navigation, use `getCustomItemProps(id, props)`.

For plain JavaScript, see [Headless UI](../guide/headless-ui#plain-javascript).

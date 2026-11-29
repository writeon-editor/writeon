---
'@writeon/react': patch
'@writeon/vue': patch
---

`useMenu()` and `useLinkPopover()` now pass `openMenu(focus)`, `close({ focus })` and `close({ focusEditor })` options through to the controller, like `@writeon/ui` does.

---
'@mfsv-rte/react': patch
'@mfsv-rte/vue': patch
---

`useMenu()` and `useLinkPopover()` now pass `openMenu(focus)`, `close({ focus })` and `close({ focusEditor })` options through to the controller, like `@mfsv-rte/ui` does.

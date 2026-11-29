---
'@mfsv-rte/ui': patch
'@mfsv-rte/react': patch
'@mfsv-rte/vue': patch
---

The link form (`createLinkPopover()`, `useLinkPopover()`, the kit's link button) now closes on a press outside the form and its button — the page or another toolbar button — and leaves focus where the press put it. Before, it stayed open until Escape, Apply or Remove. The trigger props now include an `id`.

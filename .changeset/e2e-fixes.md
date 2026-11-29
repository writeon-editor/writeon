---
'@mfsv-rte/kit': patch
'@mfsv-rte/ui': patch
---

Fixes found by the new browser tests:

- Kit content styles now apply when the editor is mounted with `createEditor({ element })` on the `.rte-content` element itself (plain JavaScript). Before, only the React/Vue `<EditorContent>` layout was styled, so `white-space: pre-wrap` was missing and browsers stored typed spaces as non-breaking spaces.
- The toolbar's first Tab stop is the first enabled item in DOM order, custom items included (the kit's text style menu). Before, it skipped custom items while Home moved to them.

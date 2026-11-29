---
"@mfsv-rte/advanced": minor
"@mfsv-rte/markdown": minor
"@mfsv-rte/ui": minor
---

Add tables. `advancedSchema()` gains `table`, `tableRow`, `tableCell` and `tableHeader` (compatible with prosemirror-tables; spans and column widths validated). New `table()` behaviour (cell selection, Tab between cells without trapping focus) and commands: `insertTable` (header row by default), add/delete rows and columns, merge/split cells, `toggleHeaderRow`, `deleteTable`. Markdown reads and writes GitHub tables. `createMenu()` items without `isActive` are actions (`menuitem`), for menus like table commands.

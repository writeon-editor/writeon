---
"@writeon/server": patch
---

`validate()` keeps the column widths of a resized table. It treated a list attribute (a table cell's `colwidth`, such as `[120]`) as invalid: strip mode dropped the widths, and strict mode refused the document. Lists of plain values are now copied and checked by the schema like any other attribute.

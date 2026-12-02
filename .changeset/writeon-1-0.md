---
"@writeon/core": major
"@writeon/advanced": major
"@writeon/html": major
"@writeon/markdown": major
"@writeon/server": major
"@writeon/ui": major
"@writeon/react": major
"@writeon/vue": major
"@writeon/kit": major
"@writeon/element": major
---

Writeon 1.0: from here on, semantic versioning as described on the stability page (https://writeon.kamgapir.uz/guide/stability). How to upgrade from 0.x: https://writeon.kamgapir.uz/guide/upgrade-1

- The `rte-` prefix is now `writeon-` in every CSS class and variable (`.writeon-root`, `--writeon-color-accent`), data attribute (`data-writeon-item`, `data-writeon-upload`), generated id, and in the `class` of an embed in `toHTML()` (`writeon-embed`). HTML stored by 0.x still loads.
- Removed the deprecated `editor.enable()` (use `editor.extend()`) and `format()` from `@writeon/ui` (use `formatMessage()`).
- Stored documents need no change.

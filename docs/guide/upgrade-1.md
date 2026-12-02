---
description: "Upgrade from Writeon 0.x to 1.0: the writeon- CSS prefix, renamed APIs, and why stored documents need nothing."
---

# Upgrading to 1.0

1.0 is the first release covered by the [stability promise](./stability). Coming from 0.x, you change some names in your code and CSS. **Stored documents need nothing:** 1.0 reads every document and every HTML value that 0.x stored.

## The `rte-` prefix is now `writeon-`

Before the project was called Writeon, its CSS used the prefix `rte-`. Every class, CSS variable, data attribute and generated id now uses `writeon-`:

| 0.x | 1.0 |
| --- | --- |
| `.rte-root`, `.rte-content`, `.rte-toolbar`, … | `.writeon-root`, `.writeon-content`, `.writeon-toolbar`, … |
| `--rte-color-accent`, `--rte-radius`, … | `--writeon-color-accent`, `--writeon-radius`, … |
| `data-rte-item`, `data-rte-upload` | `data-writeon-item`, `data-writeon-upload` |
| `--rte-upload-progress` | `--writeon-upload-progress` |
| `class="rte-embed"` in `toHTML()` output | `class="writeon-embed"` |

Find what to change in your project:

```sh
grep -rnE -- "rte-" src/
```

In most projects, replacing `rte-` with `writeon-` in your stylesheets and templates is all there is to it. For custom blocks, select `[data-embed]` instead of the class: the attribute has not changed and is in the HTML of every version.

## Renamed APIs

| 0.x | 1.0 |
| --- | --- |
| `editor.enable(…)` | `editor.extend(…)` |
| `format()` from `@writeon/ui` | `formatMessage()` |
| `textAlignmentAt(editor.pm.state)` | `activeTextAlign(editor)` |
| `activeFontFamily(editor.pm.state)`, `activeTextColor(…)`, `embedKinds(…)`, `selectedEmbed(…)` | the same functions with `editor` |
| `toolbar.state.active` from React `useToolbar()` | `toolbar.active` (also `enabled`, `focusId`) |

TypeScript points at each of these after the update. `enable()` and `format()` warned in the console since 0.3.

## Behaviour to check

- `validate()`, `toHTML()` and `toSafeHTML()` take the allowed link protocols from `link()` in your extensions. If you passed `urls.protocols` only to repeat them, you can remove it.
- `setHeading()`, `toggleHeading()` and `heading({ levels })` take `1` to `6` in the types.
- `@writeon/advanced/embed` is [experimental](./stability#what-it-does-not-cover): its API can change in a minor release; stored blocks keep loading.

## Stored documents

Nothing to do. JSON documents keep `schemaVersion: 1`, and HTML stored by a form with `<writeon-editor>` reads back to the same document (old `rte-embed` classes included). A test checks this against documents made with the published 0.x releases.
